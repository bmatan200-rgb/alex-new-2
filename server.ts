import { activityCsv } from './src/utils/activityCsv';
import { activityRange } from './server/activityRange';
import { createBusinessTreeExporter } from './server/businessExport';
import { isPlatformHost, isPlatformRoot } from './server/platformDomains';
import sharp from 'sharp';
import { normalizeAppointment, cancellationPatch, validateBookingDetails, scheduleSnapshot } from './server/appointmentAudit';
import { DeliveryTracker, DELIVERY_JOBS } from './server/sms/deliveryTracker';
import { createSmsProvider, SmsProviderError, type SmsProvider, type SmsSendResult, type DeliveryStatus } from './server/sms/providers';
import { legacyLogLockKey, mergeDeliveryResult, manualSmsLockKey } from './server/sms/logs';
import { publicBusyAppointment } from './src/utils/calendarBlocks';
import { scheduledRetryAt } from './server/smsDeliveryPolicy';
import { DurableReminderScheduler, schedulePatch, scheduleId, SCHEDULE_COLLECTION, claimScheduledMessage, beginScheduledSend, MAX_MESSAGE_ATTEMPTS, SmsPacer, runBounded } from './server/reminderScheduler';
import { buildPwaManifest, type PwaRole } from './src/utils/pwa';
import { supportApprovalState, clampApprovalHours, validateEmergencyReason, decideSuperAdminAccess, grantExpiry, anonymizedAppointmentPatch, anonymizeAuditSnapshot, isFutureActiveAppointment, retentionCutoffDate, privacyAuditEntry } from './server/privacy';
import { BUSINESS_ADMIN_ICON_IDS, businessAdminIconSvg, isBusinessAdminIconId, isBusinessAdminRasterIcon, getBusinessAdminIconDetails } from './src/utils/businessAdminIcons';
import 'dotenv/config';
import { randomBytes, randomUUID, randomInt, timingSafeEqual } from 'node:crypto';
import { validId, validTime, validDate, phoneDigits, hash, reminderKey, overlaps, israelClock, parseFirebaseServiceAccount, authorizeTenant, publicSettings, claimOnce, copyOnce } from './server/core';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { FieldPath, getFirestore, type DocumentReference } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import firebaseClientConfig from './firebase-applet-config.json';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = Number(process.env.PORT || 3000);

// Firebase Admin must always use the explicit Render service-account secret.
// Never fall back to Application Default Credentials on Render: there is no ADC there,
// and that fallback caused the v12 deploy crash (NO_ADC_FOUND).
let adminSdkReady = false;
let db: ReturnType<typeof getFirestore>;


try {
  const serviceAccount = parseFirebaseServiceAccount(process.env.FIREBASE_SERVICE_ACCOUNT);
  if (serviceAccount.project_id !== firebaseClientConfig.projectId) throw new Error('Service account project does not match browser Firebase project');
  const adminApp = getApps()[0] || initializeApp({
    credential: cert(serviceAccount),
    projectId: serviceAccount.project_id,
  });

  // IMPORTANT: this Firebase project uses a NAMED Firestore database, not `(default)`.
  // The browser app already points at firebase-applet-config.json -> firestoreDatabaseId.
  // Admin SDK must use the exact same database or Firestore returns gRPC 5 NOT_FOUND.
  const firestoreDatabaseId = (process.env.FIRESTORE_DATABASE_ID || firebaseClientConfig.firestoreDatabaseId || '').trim();
  if (!firestoreDatabaseId) {
    throw new Error('Firestore database ID is missing (set FIRESTORE_DATABASE_ID or firestoreDatabaseId in firebase-applet-config.json)');
  }
  if (firestoreDatabaseId !== firebaseClientConfig.firestoreDatabaseId) throw new Error('FIRESTORE_DATABASE_ID must match browser firestoreDatabaseId');
  db = getFirestore(adminApp, firestoreDatabaseId);
  adminSdkReady = true;
  console.log(`[Firebase Admin] ✅ Service Account מחובר לפרויקט ${serviceAccount.project_id}`);
  console.log(`[Firebase Admin] ✅ Firestore database: ${firestoreDatabaseId}`);
} catch (err: any) {
  console.error('[Firebase Admin] ❌ לא ניתן לאתחל FIREBASE_SERVICE_ACCOUNT:', err?.message || err);
  // Authentication, tenant isolation, migrations and reminders all depend on Admin SDK.
  // Failing clearly is safer than starting a half-working server or silently using ADC.
  process.exit(1);
  throw err;
}

// Small compatibility helpers keep the rest of this server readable while using Admin SDK.
const collection = (_db: any, ...segments: string[]) => db.collection(segments.join('/'));
const doc = (base: any, ...segments: string[]): DocumentReference => {
  if (base && typeof base.doc === 'function' && segments.length === 1) return base.doc(segments[0]);
  return db.doc(segments.join('/'));
};
const getDoc = (ref: any) => ref.get();
const getDocs = (ref: any) => ref.get();
const setDoc = (ref: any, data: any, options?: any) => options?.merge ? ref.set(data, { merge: true }) : ref.set(data);
const deleteDoc = (ref: any) => ref.delete();
const runTransaction = (firestore: any, fn: any) => firestore.runTransaction(fn);
type WhereConstraint = { field: string; op: any; value: any };
const where = (field: string, op: any, value: any): WhereConstraint => ({ field, op, value });
const query = (ref: any, ...constraints: WhereConstraint[]) => constraints.reduce((q: any, c) => q.where(c.field, c.op, c.value), ref);

// Firestore free-tier protection -------------------------------------------------
// v17 could burn the daily read quota quickly because the browser polled every
// 10 seconds, the Super Admin loaded every appointment/customer document just to
// count them, and the SMS heartbeat rescanned after its due time every 30 seconds.
// Keep short-lived server caches, aggregate counters and explicit quota backoff so
// a quota event degrades data APIs instead of crashing/restarting the whole service.
const clampMs = (value: string | undefined, fallback: number, min: number, max: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
};
const APPOINTMENTS_CACHE_TTL_MS = clampMs(process.env.APPOINTMENTS_CACHE_TTL_MS, 10 * 60_000, 30_000, 30 * 60_000);
const TENANT_CACHE_TTL_MS = clampMs(process.env.TENANT_CACHE_TTL_MS, 5 * 60_000, 10_000, 30 * 60_000);
const SUPER_ADMIN_CACHE_TTL_MS = clampMs(process.env.SUPER_ADMIN_CACHE_TTL_MS, 2 * 60_000, 10_000, 10 * 60_000);
const FIRESTORE_QUOTA_BACKOFF_MS = clampMs(process.env.FIRESTORE_QUOTA_BACKOFF_MS, 15 * 60_000, 60_000, 6 * 60 * 60_000);

function isFirestoreQuotaError(err: any): boolean {
  const code = err?.code;
  const message = String(err?.message || err || '');
  return code === 8 || code === '8' || code === 'resource-exhausted' || /RESOURCE_EXHAUSTED|quota limit exceeded|free daily read units/i.test(message);
}
function isRetryableFirestoreError(err: any): boolean {
  const code = Number(err?.code);
  return isFirestoreQuotaError(err) || [4, 10, 13, 14].includes(code) || /DEADLINE_EXCEEDED|ABORTED|INTERNAL|UNAVAILABLE/i.test(String(err?.message || ''));
}

let firestoreQuotaBackoffUntil = 0;
function noteFirestoreQuota(err: any, source: string) {
  if (!isFirestoreQuotaError(err)) return false;
  firestoreQuotaBackoffUntil = Math.max(firestoreQuotaBackoffUntil, Date.now() + FIRESTORE_QUOTA_BACKOFF_MS);
  console.warn(`[Firestore] ⚠️ quota exhausted during ${source}; backing off until ${new Date(firestoreQuotaBackoffUntil).toISOString()}`);
  return true;
}
function firestoreQuotaBackoffActive() {
  return Date.now() < firestoreQuotaBackoffUntil;
}
function quotaBackoffError(source: string) {
  const err: any = new Error(`Firestore quota backoff is active for ${source} until ${new Date(firestoreQuotaBackoffUntil).toISOString()}`);
  err.code = 8;
  err.localQuotaBackoff = true;
  return err;
}

type CachedAppointments = { expiresAt: number; rows: any[] };
const appointmentListCache = new Map<string, CachedAppointments>();
const tenantProfileCache = new Map<string, { expiresAt: number; data: any }>();
const domainTenantCache = new Map<string, { expiresAt: number; tenantId: string }>();
let superAdminTenantsCache: { expiresAt: number; tenants: any[] } | null = null;
const tenantAdminIconCache = new Map<string, { iconId: string; expiresAt: number }>();

function invalidateTenantCaches(tenantId: string) {
  appointmentListCache.delete(`${tenantId}:admin`);
  appointmentListCache.delete(`${tenantId}:public`);
  tenantProfileCache.delete(tenantId);
  tenantAdminIconCache.delete(tenantId);
  superAdminTenantsCache = null;
}
function invalidateAppointmentsCache(tenantId: string) {
  appointmentListCache.delete(`${tenantId}:admin`);
  appointmentListCache.delete(`${tenantId}:public`);
  superAdminTenantsCache = null;
}

async function cachedAppointmentRows(tenantId: string, adminView: boolean): Promise<any[]> {
  const key = `${tenantId}:${adminView ? 'admin' : 'public'}`;
  const cached = appointmentListCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.rows;
  // Once Google has told us the daily quota is exhausted, do not hammer the
  // same database on every browser poll. Serve the last known snapshot when we
  // have one; otherwise fail locally with 503 until the backoff expires.
  if (firestoreQuotaBackoffActive()) {
    if (cached) return cached.rows;
    throw quotaBackoffError(`appointments ${tenantId}`);
  }
  let ref: any = getTenantAppointmentsRef(tenantId);
  // Public availability only needs current/future slots. Avoid rereading historical
  // appointments for every visitor. Admins still receive the complete history.
  if (!adminView) ref = ref.where('appointment_date', '>=', israelClock().dateIso);
  const snap = await getDocs(ref);
  const rows = snap.docs.map((d: any) => normalizeAppointment({ ...d.data(), id: d.id }));
  appointmentListCache.set(key, { expiresAt: Date.now() + APPOINTMENTS_CACHE_TTL_MS, rows });
  return rows;
}

const normalizePhone = phoneDigits;

// Security: JSON body parser with size limit to prevent Denial of Service attacks
// Tenant cover images are sent as compressed data URLs from Super Admin.
// Keep this above the client-side cover cap; Firestore still receives a much smaller (<400KB) image.
app.use(express.json({ limit: '2mb' }));

// Basic Security Headers Middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// ----------------------------------------------------
// Multi-Tenant Domain & Query Resolver Middleware
// ----------------------------------------------------
declare global {
  namespace Express {
    interface Request {
      tenantId?: string;
    }
  }
}

// Helper Firestore Path Getters for Multi-Tenant Data
export function getTenantAppointmentsRef(tenantId: string) {
  return collection(db, 'tenants', tenantId, 'appointments');
}

export function getTenantAppointmentDoc(tenantId: string, appointmentId: string) {
  return doc(db, 'tenants', tenantId, 'appointments', appointmentId);
}

export function getTenantSettingsDoc(tenantId: string, docId = 'config') {
  return doc(db, 'tenants', tenantId, 'settings', docId);
}

export function getTenantDoc(tenantId: string) {
  return doc(db, 'tenants', tenantId);
}

async function resolveTenantDomain(req: Request, res: Response, next: NextFunction) {
  try {
    const selectors = [req.body?.tenantId, req.query.tenant, req.headers['x-tenant-id']].filter(v => v !== undefined && v !== '');
    if (selectors.some(v => !validId(v)) || new Set(selectors).size > 1) return res.status(400).json({success:false,error:'Invalid or conflicting tenant selectors'});
    if (selectors.length) req.tenantId = String(selectors[0]);
    else {
      const hostname = req.hostname.toLowerCase();
      const cachedDomain = domainTenantCache.get(hostname);
      if (cachedDomain && cachedDomain.expiresAt > Date.now()) req.tenantId = cachedDomain.tenantId;
      else if (firestoreQuotaBackoffActive() && cachedDomain) req.tenantId = cachedDomain.tenantId;
      else {
        if (firestoreQuotaBackoffActive()) throw quotaBackoffError(`domain ${hostname}`);
        const mapped = await getDoc(doc(db, 'domains', hostname));
        const resolvedTenantId = mapped.exists ? String(mapped.data()?.tenantId || '') : PRIMARY_TENANT_ID;
        req.tenantId = resolvedTenantId;
        if (validId(resolvedTenantId)) domainTenantCache.set(hostname, { expiresAt: Date.now() + 10 * 60_000, tenantId: resolvedTenantId });
      }
    }
    if (!validId(req.tenantId)) return res.status(400).json({success:false,error:'Invalid tenant ID'});
    next();
  } catch (err) { next(err); }
}

app.use('/api', (req,res,next)=>req.path==='/health'?next():resolveTenantDomain(req,res,next));
app.get('/manifest.json', async (req, res) => {
  const role: PwaRole = req.query.app === undefined ? 'customer'
    : req.query.app === 'admin' ? 'admin' : 'super-admin';
  if (req.query.app !== undefined && req.query.app !== 'admin' && req.query.app !== 'super-admin') {
    return res.status(400).json({ error: 'Invalid application' });
  }
  res.setHeader('Cache-Control', 'no-store');
  res.type('application/manifest+json');
  // Platform management has no tenant dependency or tenant-specific install identity.
  if (role === 'super-admin') return res.json(buildPwaManifest(role, '', ''));
  let tenantId = typeof req.query.tenant === 'string' && validId(req.query.tenant)
    ? req.query.tenant
    : PRIMARY_TENANT_ID;
  if (!req.query.tenant) {
    const cachedDomain = domainTenantCache.get(req.hostname.toLowerCase());
    if (cachedDomain && validId(cachedDomain.tenantId)) tenantId = cachedDomain.tenantId;
    else {
      try {
        const mapped = await getDoc(doc(db, 'domains', req.hostname.toLowerCase()));
        const domainTenantId = mapped.exists ? String(mapped.data()?.tenantId || '') : '';
        if (validId(domainTenantId)) {
          tenantId = domainTenantId;
          domainTenantCache.set(req.hostname.toLowerCase(), { expiresAt: Date.now() + 10 * 60_000, tenantId });
        }
      } catch {}
    }
  }
  let tenantName = 'הזמנת תורים לעסק';
  let adminIcon = '';
  let appShortName='';
  let cleanTenantAddress=false;
  try {
    const tenant = await activeTenant(tenantId);
    if (typeof tenant?.name === 'string' && tenant.name.trim()) tenantName = tenant.name.trim();
    adminIcon = isBusinessAdminIconId(tenant?.adminIcon) ? tenant.adminIcon : '';
    appShortName=String(tenant?.appShortName||'');
    const host=req.hostname.toLowerCase();
    cleanTenantAddress=(isPlatformHost(host)&&!isPlatformRoot(host)) || Boolean(tenant?.customDomain && String(tenant.customDomain).toLowerCase()===host);
  } catch {
    // Keep the manifest available when tenant data is temporarily unavailable.
  }
  res.json(buildPwaManifest(role, tenantId, tenantName, adminIcon, appShortName, cleanTenantAddress));
});
app.get('/tenant-admin-icons/:iconId.svg', (req, res) => {
  const businessName = typeof req.query.name === 'string' ? req.query.name : '';
  let rasterDataUri = '';
  if (isBusinessAdminRasterIcon(req.params.iconId)) {
    const symbolId = getBusinessAdminIconDetails(req.params.iconId)?.symbol.id;
    if (symbolId) {
      try {
        const artwork = fs.readFileSync(path.join(process.cwd(), 'public', 'business-icon-artwork', `${symbolId}.webp`));
        rasterDataUri = `data:image/webp;base64,${artwork.toString('base64')}`;
      } catch {
        return res.status(404).type('text/plain').send('Icon artwork not found');
      }
    }
  }
  const svg = businessAdminIconSvg(req.params.iconId, businessName, rasterDataUri);
  if (!svg) return res.status(404).type('text/plain').send('Icon not found');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.type('image/svg+xml').send(svg);
});
const rasterIconCache=new Map<string,Buffer>();
const rasterIconWork=new Map<string,Promise<Buffer>>();
app.get('/tenant-admin-icons/:iconId.png',async(req,res)=>{
 try {
  const iconId=req.params.iconId,size=Number(req.query.size||192);
  const name=typeof req.query.name==='string'?req.query.name.trim().slice(0,100):'';
  if(!isBusinessAdminIconId(iconId)||![192,512].includes(size)) return res.status(400).send('Invalid icon');
  const key=iconId+':'+size+':'+name;
  let png=rasterIconCache.get(key);
  if(!png){
   let work=rasterIconWork.get(key);
   if(!work){
    if(rasterIconWork.size>=8) return res.status(503).send('Try again shortly');
    work=(async()=>{
     let rasterDataUri='';
     if(isBusinessAdminRasterIcon(iconId)){
      const symbolId=getBusinessAdminIconDetails(iconId)!.symbol.id;
      rasterDataUri='data:image/webp;base64,'+fs.readFileSync(path.join(process.cwd(),'public','business-icon-artwork',symbolId+'.webp')).toString('base64');
     }
     const svg=businessAdminIconSvg(iconId,name,rasterDataUri)!;
     const bytes=await sharp(Buffer.from(svg)).resize(size,size).png().toBuffer();
     if(rasterIconCache.size>=128) rasterIconCache.delete(rasterIconCache.keys().next().value!);
     rasterIconCache.set(key,bytes);return bytes;
    })().finally(()=>rasterIconWork.delete(key));
    rasterIconWork.set(key,work);
   }
   png=await work;
  }
  res.setHeader('Cache-Control','public, max-age=31536000, immutable');res.type('image/png').send(png);
 }catch(err){res.status(500).send('Icon could not be rendered');}
});
app.param(['tenantId','id'], (req,res,next,value)=>{
  if(!validId(value)) return res.status(400).json({success:false,error:'Invalid document ID'});
  next();
});



// ----------------------------------------------------
// Secure Admin Data Endpoints
// ----------------------------------------------------
// Shared appointment endpoints are customer operations unless admin intent is
// explicit. The header selects a flow; decodeAdmin/authorizeTenant grant access.
async function optionalAdmin(req: Request) {
  if (req.headers['x-operation-context'] !== 'admin') return null;
  const admin = await decodeAdmin(req);
  if (!admin) throw new Error('נדרשת הרשאת מנהל');
  return admin;
}
async function activeTenant(tenantId: string) {
  const cached = tenantProfileCache.get(tenantId);
  if (cached && cached.expiresAt > Date.now()) {
    if (!['active','trial'].includes(cached.data?.status)) throw Object.assign(new Error('העסק אינו פעיל או לא נמצא'),{status:423});
    return cached.data;
  }
  if (firestoreQuotaBackoffActive()) {
    if (cached) {
      if (!['active','trial'].includes(cached.data?.status)) throw Object.assign(new Error('העסק אינו פעיל או לא נמצא'),{status:423});
      return cached.data;
    }
    throw quotaBackoffError(`tenant ${tenantId}`);
  }
  const snap = await getDoc(getTenantDoc(tenantId));
  if (!snap.exists || !['active','trial'].includes(snap.data()?.status)) throw Object.assign(new Error('העסק אינו פעיל או לא נמצא'),{status:423});
  const data = snap.data();
  tenantProfileCache.set(tenantId, { expiresAt: Date.now() + TENANT_CACHE_TTL_MS, data });
  return data;
}
async function cancelBooking(req: Request, res: Response) {
  try {
    const tenantId = req.tenantId!;
    const {appointmentId, accessToken} = req.body;
    if (!validId(appointmentId)) return res.status(400).json({success:false,error:'Invalid appointment ID'});
    const admin = (req as any).adminPayload || await optionalAdmin(req);
    const allowed = admin ? await adminCanManageTenant(req, admin, tenantId) : false;
    const customer=await verifiedCustomer(req);
    await activeTenant(tenantId);
    await db.runTransaction(async tx => {
      const ref=getTenantAppointmentDoc(tenantId,appointmentId);
      const [snap,tenant]=await tx.getAll(ref,getTenantDoc(tenantId));
      if(!snap.exists) throw new Error('התור לא נמצא');
      const data=normalizeAppointment(snap.data()!);
      if((data.calendarGeneration||'initial')!==(tenant.data()?.calendarGeneration||'initial')) throw new Error('התור הועבר לארכיון');
      if(!allowed && !(customer && phoneDigits(data.customer_phone)===customer.phone) && !(typeof accessToken==='string' && data.accessTokenHash && hash(accessToken)===data.accessTokenHash)) throw new Error('נדרש קישור הביטול המקורי או הרשאת מנהלת');
      if (data.status === 'cancelled') return;
      if (data.status === 'rescheduled') throw new Error('זהו תיעוד של תור שהועבר; יש לבטל את התור העדכני');
      const patch=cancellationPatch(data,allowed?'admin':'client',req.body.cancellationReason);
      tx.update(ref,patch);
      tx.update(getTenantDoc(tenantId),{calendarRevision:Number(tenant.data()?.calendarRevision||0)+1});
      tx.create(ref.collection('audit').doc(),{type:'cancelled',at:patch.updatedAt,by:patch.cancelledBy,reason:patch.cancellationReason,before:scheduleSnapshot(data)});
      tx.set(doc(db,'tenants',tenantId,'booking_days',data.appointment_date),{updatedAt:new Date().toISOString()});
    });
    invalidateTenantCaches(tenantId);
    res.json({success:true});
  } catch(err:any) {
    const quotaExceeded = noteFirestoreQuota(err, 'cancel appointment');
    res.status(quotaExceeded ? 503 : 403).json({success:false,error:quotaExceeded?'Firestore quota temporarily exhausted':err.message});
  }
}
app.post('/api/appointments/cancel',cancelBooking);
app.post('/api/admin/appointments/delete',requireAdmin,cancelBooking);
app.post('/api/appointments/list',async(req,res)=>{
  try {
    const tenantId=req.tenantId!;
    const tenant=await activeTenant(tenantId);
    const admin=await optionalAdmin(req);
    const canRead=admin ? await adminCanManageTenant(req, admin, tenantId) : false;
    const capabilities=req.body?.capabilities || {};
    const customer=await verifiedCustomer(req);
    const legacyRows:any[]=[];
    if(customer) for(let i=0;i<customer.legacyIds.length;i+=100){const docs=await db.getAll(...customer.legacyIds.slice(i,i+100).filter(validId).map(id=>getTenantAppointmentDoc(tenantId,id)));legacyRows.push(...docs.filter(d=>d.exists).map(d=>normalizeAppointment({...d.data(),id:d.id})));}
    const customerRows=customer ? (await getTenantAppointmentsRef(tenantId).where('customer_phone_normalized','==',customer.phone).get()).docs.map(d=>normalizeAppointment({...d.data(),id:d.id})) : [];

    const rawRows=[...new Map([...(await cachedAppointmentRows(tenantId, canRead)),...customerRows,...legacyRows].map(row=>[row.id,row])).values()];
    const rows=rawRows.map(row=>({...row,...((row.calendarGeneration||'initial')!==(tenant?.calendarGeneration||'initial')?{archivedAt:tenant?.calendarResetAt || 'archived'}:{})}));
    const hashes=new Set(Object.values(capabilities).filter((v):v is string=>typeof v==='string' && v.length===64).map(v=>hash(v)));
    const appointments=rows.filter((row:any)=>canRead || (!row.archivedAt && row.status==='active')).map((row:any)=>{
      const {id,accessTokenHash,...data}=row;
      if(canRead || (customer && phoneDigits(data.customer_phone)===customer.phone) || (accessTokenHash && hashes.has(accessTokenHash))) return {...data,id};
      return publicBusyAppointment(id, data);
    });
    res.json({success:true,appointments});
  }catch(err:any){
    const quotaExceeded = noteFirestoreQuota(err, 'appointments list');
    res.status(quotaExceeded ? 503 : 403).json({success:false,error:quotaExceeded?'Firestore quota temporarily exhausted':err.message});
  }
});
app.post('/api/appointments/book',async(req,res)=>{
  const bookingStartedAt=Date.now();
  const recordBookingTiming=()=>{
    const durationMs=Date.now()-bookingStartedAt;
    res.setHeader('Server-Timing',`booking;dur=${durationMs}`);
    if(durationMs>=800) console.warn(`[Performance] slow booking tenant=${req.tenantId || 'unknown'} duration=${durationMs}ms`);
  };
  try {
    if(isDispatchRateLimited('book:'+req.ip)) {recordBookingTiming();return res.status(429).json({success:false,error:'יש להמתין לפני קביעת תור נוסף'});}
    const tenantId=req.tenantId!;
    const admin=await optionalAdmin(req);
    const canManage=admin ? await adminCanManageTenant(req, admin, tenantId) : false;
    const a=req.body?.appointment || {};
    const block=canManage && a.customer_phone==='חסימת יומן';
    if(!block) validateBookingDetails(a);
    if(!validDate(a.appointment_date) || !validTime(a.start_time) || !validTime(a.end_time) || a.start_time>=a.end_time || typeof a.customer_name!=='string' || !a.customer_name.trim() || a.customer_name.length>100 || (!canManage && !phoneDigits(a.customer_phone))) {recordBookingTiming();return res.status(400).json({success:false,error:'פרטי תור לא תקינים'});}
    const accessToken=randomBytes(32).toString('hex');
    const id=validId(req.body.requestId) ? req.body.requestId : randomUUID();
    const ref=getTenantAppointmentDoc(tenantId,id);
    const tenantRef=getTenantDoc(tenantId);
    const configRef=getTenantSettingsDoc(tenantId);
    const guard=doc(db,'tenants',tenantId,'booking_days',a.appointment_date);
    const customerRef=phoneDigits(a.customer_phone)?doc(db,'tenants',tenantId,'customers','cust_'+phoneDigits(a.customer_phone)):null;
    await db.runTransaction(async tx=>{
      // Independent document reads are batched into one Firestore round trip.
      // The booking-day guard and same-day overlap query remain in the same
      // transaction, so the double-booking protection is unchanged.
      const refs:any[]=[tenantRef,configRef,guard,ref,...(customerRef?[customerRef]:[])];
      const snapshots:any[]=await (tx as any).getAll(...refs);
      const tenant=snapshots[0], config=snapshots[1], existing=snapshots[3];
      const customer=customerRef?snapshots[4]:null;
      if(!tenant.exists || !['active','trial'].includes(tenant.data()?.status)) throw new Error('העסק אינו פעיל');
      if(existing.exists) throw new Error('בקשה זו כבר נשמרה; יש לרענן את היומן');
      let service:any;
      service=config.data()?.services?.find((x:any)=>String(x.id)===String(a.service_id));
      if(!block && !(service?.name || String(a.service_name||'').trim())) throw new Error('חובה לבחור טיפול מפורט');
      if(!canManage){
        service=config.data()?.services?.find((x:any)=>String(x.id)===String(a.service_id));
        if(!service) throw new Error('השירות אינו זמין');
        const minutes=(t:string)=>Number(t.slice(0,2))*60+Number(t.slice(3));
        if(minutes(a.end_time)-minutes(a.start_time)!==Number(service.duration_minutes)) throw new Error('משך תור לא תקין');
        const clock=israelClock();
        if(a.appointment_date<clock.dateIso || (a.appointment_date===clock.dateIso && a.start_time<=clock.timeStr)) throw new Error('לא ניתן לקבוע תור בעבר');
        const day=new Date(a.appointment_date+'T12:00:00Z').getUTCDay();
        const sch=config.data()?.scheduleSettings || {};
        const open=day===5?sch.fridayOpen:sch.businessOpen, close=day===5?sch.fridayClose:sch.businessClose;
        if(day===6 || !validTime(open) || !validTime(close) || a.start_time<open || a.end_time>close) throw new Error('השעה מחוץ לשעות הפעילות');
      }
      const sameDay=await tx.get(getTenantAppointmentsRef(tenantId).where('appointment_date','==',a.appointment_date));
      if(sameDay.docs.some((d:any)=>(d.data().calendarGeneration||'initial')===(tenant.data()?.calendarGeneration||'initial') && overlaps(d.data(),a))) throw new Error('השעה הזו כבר נתפסה, נא לבחור שעה אחרת');
      const now=new Date().toISOString();
      const saved={customer_name:a.customer_name.trim(),customer_phone:String(a.customer_phone||''),customer_phone_normalized:phoneDigits(a.customer_phone),recordType:block?'calendar_block':'appointment',service_id:a.service_id ?? 0,service_name:service?.name || String(a.service_name||''),price:service?.price ?? Number(a.price||0),appointment_date:a.appointment_date,start_time:a.start_time,end_time:a.end_time,status:'active',notes:String(a.notes||'').slice(0,2000),created_at:now,createdAt:now,updatedAt:now,tenantId,accessTokenHash:hash(accessToken)};
      tx.create(ref,{...saved,calendarGeneration:tenant.data()?.calendarGeneration||'initial'});
      tx.update(tenantRef,{calendarRevision:Number(tenant.data()?.calendarRevision||0)+1});
      tx.create(ref.collection('audit').doc(),{type:'created',at:saved.createdAt,by:canManage?'admin':'client',after:scheduleSnapshot(saved)});
      if(customerRef && !customer?.exists) tx.create(customerRef,{full_name:saved.customer_name,phone:saved.customer_phone,notes:'',created_at:saved.created_at,last_login_at:saved.created_at});
      tx.set(guard,{updatedAt:new Date().toISOString()});
    });
    invalidateTenantCaches(tenantId);
    recordBookingTiming();
    res.json({success:true,id,accessToken});
  }catch(err:any){
    recordBookingTiming();
    const quotaExceeded = noteFirestoreQuota(err, 'book appointment');
    res.status(quotaExceeded ? 503 : 409).json({success:false,error:quotaExceeded?'Firestore quota temporarily exhausted':err.message});
  }
});

// Customer recovery proves possession of the phone; knowing a number alone grants no access.
async function verifiedCustomer(req: Request): Promise<{phone:string;legacyIds:string[]}|null> {
  const token=req.body?.customerAccess;
  if (typeof token!=='string' || !/^[a-f0-9]{64}$/.test(token)) return null;
  const snap=await doc(db,'tenants',req.tenantId!,'customer_access',hash(token)).get();
  if(!snap.exists) return null;
  const data=snap.data()!;
  const valid=data.persistent===true || (typeof data.expiresAt==='number' && data.expiresAt>Date.now());
  return valid && typeof data.phone==='string' ? {phone:data.phone,legacyIds:data.legacyIds || []} : null;
}
app.post('/api/customer/access/check',async(req,res)=>{
 try {const customer=await verifiedCustomer(req);res.json({success:true,verified:!!customer && customer.phone===phoneDigits(req.body.phone)});}
 catch {res.status(503).json({success:false,error:'לא ניתן לאמת כניסה כעת'});}
});
app.post('/api/customer/recovery/start',async(req,res)=>{
  try {
    const phone=phoneDigits(req.body.phone),tenantId=req.tenantId!;
    if (!phone) return res.status(400).json({success:false,error:'מספר טלפון לא תקין'});
    await activeTenant(tenantId);
    const ref=doc(db,'tenants',tenantId,'customer_recovery',hash(phone));
    const code=String(randomInt(100000,1000000)),challenge=randomUUID();
    await db.runTransaction(async tx=>{
      const old=await tx.get(ref);
      if(old.exists && Date.now()-old.data()!.sentAt<60_000) throw new Error('יש להמתין דקה לפני בקשת קוד נוסף');
      tx.set(ref,{phone,challenge,codeHash:hash(challenge+code),sentAt:Date.now(),expiresAt:Date.now()+5*60_000,attempts:0,used:false});
    });
    if(isDispatchRateLimited('recover:'+req.ip)) throw new Error('בקשות רבות מדי, נסו שוב מאוחר יותר');
    if(process.env.SMS_SENDING_ENABLED==='false') throw new Error('שליחת SMS מושבתת כעת');
    const result=await sendSmsViaProvider(phone,`קוד לאחזור התורים שלך: ${code}. הקוד תקף ל-5 דקות. אין למסור אותו לאחרים.`,tenantId);
    if(!result.success) throw new Error('לא ניתן לשלוח קוד כרגע');
    res.json({success:true,challenge});
  } catch(err:any){res.status(400).json({success:false,error:err.message});}
});
app.post('/api/customer/recovery/verify',async(req,res)=>{
  try {
    const tenantId=req.tenantId!,phone=phoneDigits(req.body.phone),code=String(req.body.code||''),challenge=req.body.challenge;
    if(!phone || !/^\d{6}$/.test(code) || !validId(challenge)) throw new Error('קוד לא תקין');
    await activeTenant(tenantId);
    const ref=doc(db,'tenants',tenantId,'customer_recovery',hash(phone));
    const token=randomBytes(32).toString('hex');
    const valid=await db.runTransaction(async tx=>{
      const snap=await tx.get(ref),d=snap.data();
      if(!d || d.used || d.expiresAt<Date.now() || d.attempts>=5 || d.challenge!==challenge) return false;
      if(hash(challenge+code)!==d.codeHash){tx.update(ref,{attempts:d.attempts+1});return false;}
      tx.update(ref,{used:true});
      tx.create(doc(db,'tenants',tenantId,'customer_access',hash(token)),{phone,persistent:true,createdAt:new Date().toISOString()});
      return true;
    });
    if(!valid) throw new Error('הקוד שגוי או פג תוקף');
    // Preserve historical rows untouched; retain verified references for legacy phone formats.
    const rows=await getTenantAppointmentsRef(tenantId).get();
    const own=rows.docs.filter(d=>phoneDigits(d.data().customer_phone)===phone);
    await doc(db,'tenants',tenantId,'customer_access',hash(token)).update({legacyIds:own.filter(d=>!d.data().customer_phone_normalized).map(d=>d.id)});
    invalidateTenantCaches(tenantId);
    res.json({success:true,customerAccess:token,customerName:own[0]?.data().customer_name || ''});
  } catch(err:any){res.status(403).json({success:false,error:err.message});}
});

app.post('/api/admin/appointments/update',requireAdmin,async(req,res)=>{
  try {
    const tenantId=req.tenantId!,id=req.body.appointmentId,a=req.body.appointment||{};
    if(!validId(id)) throw new Error('מזהה תור לא תקין');
    const newId=randomUUID(),newRef=getTenantAppointmentDoc(tenantId,newId);
    let moved=false;
    await db.runTransaction(async tx=>{
      const tenantRef=getTenantDoc(tenantId),ref=getTenantAppointmentDoc(tenantId,id);
      const [tenant,snap]=await tx.getAll(tenantRef,ref);
      if(!snap.exists) throw new Error('התור לא נמצא');
      const before=normalizeAppointment(snap.data()),generation=tenant.data()?.calendarGeneration || 'initial';
      if(before.status!=='active' || (before.calendarGeneration||'initial')!==generation) throw new Error('ניתן לערוך רק תור פעיל ביומן הנוכחי');
      const after={...before,...Object.fromEntries(['customer_name','customer_phone','service_id','service_name','appointment_date','start_time','end_time','notes','price'].filter(k=>a[k]!==undefined).map(k=>[k,a[k]]))};
      if(before.recordType!=='calendar_block' && before.customer_phone!=='חסימת יומן') validateBookingDetails(after);
      if(!validDate(after.appointment_date)||!validTime(after.start_time)||!validTime(after.end_time)||after.start_time>=after.end_time) throw new Error('תאריך או שעה לא תקינים');
      const sameDay=await tx.get(getTenantAppointmentsRef(tenantId).where('appointment_date','==',after.appointment_date));
      if(sameDay.docs.some(d=>d.id!==id && (d.data().calendarGeneration||'initial')===generation && overlaps(d.data(),after))) throw new Error('השעה הזו כבר נתפסה');
      const now=new Date().toISOString();
      if (after.notes!==undefined && (typeof after.notes!=='string' || after.notes.length>2000)) throw new Error('הערות לא תקינות');
      if (after.price!==undefined && (!Number.isFinite(after.price) || after.price<0)) throw new Error('מחיר לא תקין');
      if (typeof after.service_name!=='string' || !after.service_name.trim()) throw new Error('חובה להזין טיפול מפורט');
      after.customer_phone_normalized=phoneDigits(after.customer_phone);after.updatedAt=now;
      moved=before.appointment_date!==after.appointment_date||before.start_time!==after.start_time||before.end_time!==after.end_time;
      const event={type:moved?'rescheduled':'edited',at:now,by:'admin',uid:(req as any).adminPayload.uid,before:scheduleSnapshot(before),after:scheduleSnapshot(after)};
      if(moved){
        tx.update(ref,{status:'rescheduled',updatedAt:now,rescheduledTo:newId});
        tx.create(newRef,{...after,status:'active',calendarGeneration:generation,rescheduledFrom:id,capabilitySourceId:before.capabilitySourceId||id,createdAt:now,created_at:now,originalCreatedAt:before.originalCreatedAt||before.createdAt,accessTokenHash:before.accessTokenHash||null});
        tx.create(newRef.collection('audit').doc(),event);
      }else{tx.update(ref,after);}
      tx.create(ref.collection('audit').doc(),event);
      tx.set(doc(db,'tenants',tenantId,'booking_days',before.appointment_date),{updatedAt:now});
      tx.set(doc(db,'tenants',tenantId,'booking_days',after.appointment_date),{updatedAt:now});
      tx.update(tenantRef,{calendarRevision:Number(tenant.data()?.calendarRevision||0)+1});
    });
    invalidateTenantCaches(tenantId);res.json({success:true,id:moved?newId:id});
  }catch(err:any){res.status(400).json({success:false,error:err.message});}
});
app.post('/api/admin/appointments/audit',requireAdmin,async(req,res)=>{
  try{
    if(!validId(req.body.appointmentId)) throw new Error('מזהה לא תקין');
    const snap=await getTenantAppointmentDoc(req.tenantId!,req.body.appointmentId).collection('audit').orderBy('at').get();
    res.json({success:true,events:snap.docs.map(d=>({id:d.id,...d.data()}))});
  }catch(err:any){res.status(400).json({success:false,error:err.message});}
});
async function recentPasswordAuth(req: Request) {
  const raw=String(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
  const token=await getAuth().verifyIdToken(raw,true);
  if(token.firebase?.sign_in_provider!=='password'||Date.now()/1000-token.auth_time>120) throw new Error('יש לאמת מחדש את סיסמת המנהל לפני האיפוס');
}
async function exportCalendar(req:Request,res:Response) {
  try {
    const forReset=req.path==='/api/super-admin/calendar/export';
    if(forReset) await recentPasswordAuth(req);
    const tenantId=forReset?String(req.body?.tenantId||'').trim():req.tenantId!;
    if(!validId(tenantId)) throw new Error('יש לבחור עסק תקין');
    if(forReset) await assertSuperAdminPrivacyAccess(req, tenantId);
    const tenant=await getTenantDoc(tenantId).get();
    if(!tenant.exists) throw new Error('העסק לא נמצא');
    const revision=Number(tenant.data()?.calendarRevision||0);
    const rows=await getTenantAppointmentsRef(tenantId).get();
    const appointments:any[]=new Array(rows.docs.length);
    await runBounded(rows.docs.map((d,index)=>({d,index})),20,async({d,index})=>{
      const audit=await d.ref.collection('audit').orderBy('at').get();
      const {accessTokenHash,...data}=normalizeAppointment({...d.data(),id:d.id});
      appointments[index]={...data,audit:audit.docs.map(e=>({id:e.id,...e.data()}))};
    });
    const resetRecords=await collection(db,'tenants',tenantId,'calendar_resets').get();
    const latest=await getTenantDoc(tenantId).get();
    if(Number(latest.data()?.calendarRevision||0)!==revision) throw new Error('היומן השתנה במהלך הייצוא; יש לנסות שוב');
    const exportId=randomUUID(),backup={schemaVersion:43,tenantId,exportedAt:new Date().toISOString(),calendarGeneration:tenant.data()?.calendarGeneration||'initial',appointments,resetHistory:resetRecords.docs.map(d=>({id:d.id,...d.data()}))};
    if(!forReset) return res.json({success:true,backup});
    const digest=hash(JSON.stringify(backup));
    await doc(db,'tenants',tenantId,'calendar_exports',exportId).create({revision,digest,uid:(req as any).adminPayload.uid,createdAt:Date.now(),used:false,count:appointments.length});
    await writePrivacyAudit(privacyAuditEntry({type:'calendar_export',tenantId,actorUid:(req as any).adminPayload.uid,actorRole:'super_admin',mode:(req as any).privacyAccess?.mode,meta:{count:appointments.length}}));
    res.json({success:true,exportId,digest,backup});
  }catch(err:any){res.status(err?.code==='PRIVACY_ACCESS_REQUIRED'?403:400).json({success:false,code:err?.code,error:err.message});}
}
app.post('/api/admin/calendar/export',requireAdmin,exportCalendar);
app.post('/api/super-admin/calendar/export',requireSuperAdmin,exportCalendar);
async function exportTenantActivity(req:Request,res:Response) {
  try {
    const tenantId=req.tenantId!;
    const {start,end,period}=activityRange(req.body);
    const tenant=await getTenantDoc(tenantId).get();
    if(!tenant.exists) throw new Error('העסק לא נמצא');
    const rows=await getTenantAppointmentsRef(tenantId).where('appointment_date','>=',start).where('appointment_date','<',end).get();
    const appointments:any[]=new Array(rows.docs.length);
    await runBounded(rows.docs.map((d:any,index:number)=>({d,index})),20,async({d,index}:any)=>{
      const audit=await d.ref.collection('audit').orderBy('at').get();
      const {accessTokenHash,...data}=normalizeAppointment({...d.data(),id:d.id});
      const tenantData=tenant.data()||{};
      appointments[index]={...data,...((data.calendarGeneration||'initial')!==(tenantData.calendarGeneration||'initial')?{archivedAt:tenantData.calendarResetAt||'archived'}:{}),audit:audit.docs.map((e:any)=>({id:e.id,...e.data()}))};
    });
    res.json({success:true,tenant:{id:tenantId,name:tenant.data()?.name||tenantId},period,start,end,appointments});
  }catch(err:any){
    const quotaExceeded=noteFirestoreQuota(err,'super admin activity export');
    res.status(quotaExceeded?503:400).json({success:false,error:quotaExceeded?'מכסת מסד הנתונים מלאה זמנית':'לא ניתן לייצא את דוח הפעילות'});
  }
}
app.post('/api/admin/tenant-activity/export',requireAdmin,exportTenantActivity);
app.post('/api/super-admin/tenant-activity/export',requireSuperAdmin,requireAdmin,exportTenantActivity);

// Owners can download a complete working copy of their own business data.
app.post('/api/admin/business-export',requireAdmin,async(req,res)=>{
  try {
    const tenantId=req.tenantId!,{start,end,period}=activityRange(req.body);
    const tenantRef=getTenantDoc(tenantId),[tenant,config,customersSnap,appointmentsSnap,logsSnap]=await Promise.all([
      tenantRef.get(),getTenantSettingsDoc(tenantId).get(),collection(db,'tenants',tenantId,'customers').get(),
      getTenantAppointmentsRef(tenantId).where('appointment_date','>=',start).where('appointment_date','<',end).get(),
      collection(db,'tenants',tenantId,'sms_logs').where('appointmentDate','>=',start).where('appointmentDate','<',end).get(),
    ]);
    if(!tenant.exists)throw new Error('העסק לא נמצא');
    const appointments:any[]=new Array(appointmentsSnap.docs.length);
    await runBounded(appointmentsSnap.docs.map((d:any,index:number)=>({d,index})),20,async({d,index}:any)=>{
      const audit=await d.ref.collection('audit').orderBy('at').get();
      const {accessTokenHash,...data}=normalizeAppointment({...d.data(),id:d.id});
      appointments[index]={...data,audit:audit.docs.map((e:any)=>({id:e.id,...e.data()}))};
    });
    const publicTenant:any={};
    for(const key of ['id','name','appShortName','tagline','ownerName','phone','email','city','address','primaryColor','secondaryColor','plan','status','customDomain'])if(tenant.data()?.[key]!==undefined)publicTenant[key]=tenant.data()[key];
    const settings=safeExport({config:config.data()||{},smsSettings:(await getTenantSettingsDoc(tenantId,'sms_reminders').get()).data()||{}});
    res.setHeader('Cache-Control','no-store');
    res.json({success:true,period,start,end,tenant:publicTenant,settings,customers:customersSnap.docs.map((d:any)=>({id:d.id,...d.data()})),appointments,smsLogs:logsSnap.docs.map((d:any)=>({id:d.id,...d.data()}))});
  }catch(err:any){res.status(400).json({success:false,error:err?.message||'לא ניתן להכין את קובץ העסק'});}
});

function csvValue(value:any){let text=String(value??'');if(/^[\s]*[=+@-]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';}
// V58 privacy: exporting every business's customers in one file was removed.
// Customer lists belong to each business owner; the operator has no routine
// need for a cross-tenant customer dump.
app.get('/api/super-admin/customers/export.csv',requireSuperAdmin,async(_req,res)=>{
  return res.status(410).json({success:false,code:'PRIVACY_EXPORT_REMOVED',error:'ייצוא לקוחות מכל העסקים הוסר מטעמי פרטיות. כל בעל עסק יכול לייצא את לקוחותיו מהלוח שלו.'});
});

// V52: bounded parallel traversal and batched document reads for full exports.
function safeExport(value:any):any {
  return JSON.parse(JSON.stringify(value,(key,v)=>/password|secret|token|apiKey|credential|recoveryCode|codeHash/i.test(key)?undefined:v));
}
async function legacyBusinessRows(tenantId:string,read:(operation:()=>Promise<any>)=>Promise<any>=operation=>operation()) {
  const names=['appointments','customers','reminder_locks','sms_logs','whatsapp_logs','settings'];
  const results:any[][]=new Array(names.length);
  await runBounded(names.map((name,index)=>({name,index})),6,async({name,index})=>{
    // Only the primary business can own untagged legacy records. Other
    // businesses must not scan unrelated legacy customers and appointments.
    const ref=collection(db,name);
    const rows=await read(()=>(tenantId===PRIMARY_TENANT_ID?ref:ref.where('tenantId','==',tenantId)).get());
    results[index]=rows.docs.filter(d=>{
      const data=d.data(),matches=data?.tenantId===tenantId || (tenantId===PRIMARY_TENANT_ID && !data?.tenantId && (['appointments','customers','reminder_locks','settings','whatsapp_logs'].includes(name) || d.id.startsWith('sms_alex_beauty_')));
      return matches;
    });
  });
  return results.flat();
}
app.post('/api/super-admin/tenants/:tenantId/export',requireSuperAdmin,async(req,res)=>{
  try {
    const tenantId=req.params.tenantId;
    await assertSuperAdminPrivacyAccess(req, tenantId);
    const ref=getTenantDoc(tenantId),tenant=await ref.get();
    if(!tenant.exists)return res.status(404).json({success:false,error:'העסק לא נמצא'});
    if(tenant.data()?.status==='deleting'||tenant.data()?.dataCleanupPending)throw new Error('מחיקה או ניקוי כבר החלו; יש להשלים את הפעולה לפני ייצוא חדש');
    const exporter=createBusinessTreeExporter(db),related:any={};
    const relatedNames=[SCHEDULE_COLLECTION,DELIVERY_JOBS,'domains','sms_logs','reminder_locks','super_admin_data_wipe_exports','adminUsers','tenantAdminIcons'];
    const [tree]=await Promise.all([
      exporter.tree(ref,tenant),
      runBounded(relatedNames,6,async name=>{
        const rows=await exporter.read(()=>collection(db,name).where('tenantId','==',tenantId).get());
        const docs:any[]=new Array(rows.docs.length);
        await runBounded(rows.docs.map((d,index)=>({d,index})),6,async({d,index})=>{docs[index]={id:d.id,...await exporter.tree(d.ref,d)};});
        related[name]=docs;
      }),
      (async()=>{
        const rows=await legacyBusinessRows(tenantId,exporter.read),docs:any[]=new Array(rows.length);
        await runBounded(rows.map((d,index)=>({d,index})),6,async({d,index})=>{docs[index]={path:d.ref.path,...await exporter.tree(d.ref,d)};});
        related.legacy=docs;
      })(),
    ]);
    const appointments=(tree.collections.appointments||[]).map((a:any)=>({...a.data,id:a.id,archivedAt:(a.data.calendarGeneration||'initial')!==(tree.data.calendarGeneration||'initial')?'archived':null,audit:(a.collections.audit||[]).map((e:any)=>({...e.data,id:e.id}))}));
    const backup=safeExport({activityCsv:activityCsv(tree.data.name||tenantId,appointments),schemaVersion:51,tenantId,exportedAt:new Date().toISOString(),tenant:tree,related});
    // Small receipt only; the backup itself is downloaded, never stored internally.
    const exportId=randomUUID();
    await ref.collection('lifecycle_exports').doc(exportId).create({uid:(req as any).adminPayload.uid,createdAt:Date.now(),tenantId,stateUpdatedAt:tenant.data()?.updatedAt||null,calendarRevision:Number(tenant.data()?.calendarRevision||0),purpose:req.body?.purpose==='cleanup'?'cleanup':'backup'});
    await writePrivacyAudit(privacyAuditEntry({type:'tenant_export',tenantId,actorUid:(req as any).adminPayload.uid,actorRole:'super_admin',mode:(req as any).privacyAccess?.mode,meta:{purpose:req.body?.purpose==='cleanup'?'cleanup':'backup'}}));
    res.setHeader('Cache-Control','no-store');res.json({success:true,backup,exportId});
  }catch(err:any){res.status(err?.code==='PRIVACY_ACCESS_REQUIRED'?403:400).json({success:false,code:err?.code,error:err.message});}
});
app.post('/api/super-admin/tenants/:tenantId/status',requireSuperAdmin,async(req,res)=>{
  try {
    await recentPasswordAuth(req);
    const tenantId=req.params.tenantId,suspended=req.body?.suspended;
    if(typeof suspended!=='boolean')throw new Error('יש לבחור השבתה או הפעלה');
    if(suspended && req.body?.confirmation!==tenantId)throw new Error('יש להקליד את מזהה העסק לאישור ההשבתה');
    await db.runTransaction(async tx=>{
      const ref=getTenantDoc(tenantId),snap=await tx.get(ref),data=snap.data();
      if(!snap.exists||['deleted','deleting'].includes(data?.status))throw new Error('לא ניתן לשנות עסק שנמחק');
      if(data?.dataCleanupPending)throw new Error('יש להשלים את ניקוי היומן והלקוחות לפני שינוי מצב העסק');
      if(suspended && data?.status==='suspended')return;
      if(!suspended && data?.status!=='suspended')return;
      const refs=(['today','1day'] as const).map(t=>doc(db,SCHEDULE_COLLECTION,scheduleId(tenantId,t)));
      const schedules=await Promise.all(refs.map(r=>tx.get(r)));
      refs.forEach((r,i)=>{const patch=schedulePatch(tenantId,i===0?'today':'1day',schedules[i].data()?.settings||{},!suspended,schedules[i].data(),Date.now());if(patch)tx.set(r,patch,{merge:true});});
      tx.update(ref,{status:suspended?'suspended':data?.statusBeforeSuspension==='trial'?'trial':'active',...(suspended?{statusBeforeSuspension:data?.status,suspendedAt:Date.now()}:{}),updatedAt:new Date().toISOString()});
    });
    invalidateTenantCaches(tenantId);res.json({success:true});
  }catch(err:any){res.status(400).json({success:false,error:err.message});}
});

// Clear business activity only; profile, services, settings and owner account
// remain intact. Suspension + a downloaded snapshot precede the first delete.
app.post('/api/super-admin/tenants/:tenantId/activity/clear',requireSuperAdmin,async(req,res)=>{
  const tenantId=req.params.tenantId,ref=getTenantDoc(tenantId),token=randomUUID();
  let started=false;
  try{
    await recentPasswordAuth(req);
    await assertSuperAdminPrivacyAccess(req, tenantId);
    if(req.body?.confirmation!==tenantId||req.body?.downloadConfirmed!==true)throw new Error('נדרש לשמור גיבוי ולהקליד את מזהה העסק לאישור');
    await db.runTransaction(async tx=>{
      const current=await tx.get(ref),data=current.data();
      if(!current.exists||data?.status!=='suspended')throw new Error('יש להשבית את העסק ולהוריד גיבוי לפני הניקוי');
      if(data.dataCleanupPending){
        if(data.dataCleanupRequestedBy!==(req as any).adminPayload.uid)throw new Error('הניקוי שייך למנהל אחר');
        if(Number(data.dataCleanupLeaseUntil||0)>Date.now())throw new Error('פעולת הניקוי כבר מתבצעת; יש להמתין');
      }else{
        const exportId=String(req.body?.exportId||'');
        if(!validId(exportId))throw new Error('יש להוריד גיבוי לפני הניקוי');
        const exported=await tx.get(ref.collection('lifecycle_exports').doc(exportId)),backup=exported.data();
        if(!exported.exists||backup?.purpose!=='cleanup'||backup.uid!==(req as any).adminPayload.uid||backup.stateUpdatedAt!==(data.updatedAt||null)||backup.calendarRevision!==Number(data.calendarRevision||0)||!Number.isFinite(backup.createdAt)||backup.createdAt<Number(data.suspendedAt||0)||backup.createdAt<Date.now()-24*60*60_000)throw new Error('הגיבוי חסר או אינו עדכני; יש להוריד גיבוי חדש');
      }
      tx.update(ref,{dataCleanupPending:true,dataCleanupRequestedBy:(req as any).adminPayload.uid,dataCleanupToken:token,dataCleanupLeaseUntil:Date.now()+10*60_000});
    });
    started=true;invalidateTenantCaches(tenantId);
    const [locks,jobs]=await Promise.all([ref.collection('reminder_locks').get(),collection(db,DELIVERY_JOBS).where('tenantId','==',tenantId).get()]);
    const inFlight=locks.docs.some(d=>{const v=d.data();return (['prepared','sending'].includes(v.status)&&Number(v.leaseUntil)>Date.now())||(v.status==='in_progress'&&Date.parse(v.claimedAt)>Date.now()-120_000);})||jobs.docs.some(d=>d.data().token&&Number(d.data().nextCheckAt)>Date.now());
    if(inFlight)throw new Error('יש הודעת SMS בתהליך שליחה או בדיקת מסירה. יש להמתין שתי דקות ולנסות שוב');
    const activityCollections=['appointments','customers','sms_logs','whatsapp_logs','reminder_locks','booking_days','customer_access','customer_recovery','calendar_resets','calendar_exports','lifecycle_exports','support_grants'];
    await runBounded(activityCollections,3,async name=>{await db.recursiveDelete(ref.collection(name));});
    for(const name of [DELIVERY_JOBS,'sms_logs','reminder_locks','super_admin_data_wipe_exports']){
      const rows=await collection(db,name).where('tenantId','==',tenantId).get();
      await runBounded(rows.docs,3,async d=>{await db.recursiveDelete(d.ref);});
    }
    // Preserve legacy configuration documents and migration receipts; removed
    // source rows cannot be imported again on a later server restart.
    const legacy=(await legacyBusinessRows(tenantId)).filter(d=>d.ref.path.split('/')[0]!=='settings');
    await runBounded(legacy,3,async d=>{await db.recursiveDelete(d.ref);});
    // Verify the exact tenant and legacy appointment/customer sources that the
    // business export reads. Never report a successful cleanup while rows remain.
    const readCleanupRemainders=async()=>{
      const [appointments,customers,legacyRows]=await Promise.all([
        ref.collection('appointments').get(),
        ref.collection('customers').get(),
        legacyBusinessRows(tenantId),
      ]);
      return [
        ...appointments.docs,
        ...customers.docs,
        ...legacyRows.filter(d=>['appointments','customers'].includes(d.ref.path.split('/')[0])),
      ];
    };
    for(let pass=0;pass<3;pass++){
      const remaining=await readCleanupRemainders();
      if(!remaining.length)break;
      await runBounded(remaining,3,async d=>{await db.recursiveDelete(d.ref);});
    }
    const remaining=await readCleanupRemainders();
    if(remaining.length)throw new Error(`הניקוי לא הושלם: נותרו ${remaining.length} רשומות תורים או לקוחות; העסק יישאר מושבת`);
    const schedules=await collection(db,SCHEDULE_COLLECTION).where('tenantId','==',tenantId).get();
    await runBounded(schedules.docs,3,async d=>{await d.ref.update({enabled:false,nextRunAt:null,processingToken:null,revision:randomUUID(),attempts:0,lastRun:null,lastAttention:null,attention:false,lastCompletedRunDate:null});});
    await db.runTransaction(async tx=>{
      const current=await tx.get(ref);
      if(current.data()?.dataCleanupToken!==token)throw new Error('פעולת הניקוי הוחלפה; יש לרענן');
      tx.update(ref,{dataCleanupPending:false,dataCleanupToken:null,dataCleanupLeaseUntil:0,lastDataCleanupAt:new Date().toISOString(),calendarGeneration:randomUUID(),calendarResetAt:null,calendarRevision:Number(current.data()?.calendarRevision||0)+1,totalAppointments:0,totalCustomers:0,totalRevenue:0,updatedAt:new Date().toISOString()});
    });
    recentSmsLogs=recentSmsLogs.filter((entry:any)=>entry.tenantId!==tenantId);
    await writePrivacyAudit(privacyAuditEntry({type:'activity_clear',tenantId,actorUid:(req as any).adminPayload.uid,actorRole:'super_admin',mode:(req as any).privacyAccess?.mode}));
    invalidateTenantCaches(tenantId);res.json({success:true,status:'suspended'});
  }catch(err:any){
    if(started)await db.runTransaction(async tx=>{const current=await tx.get(ref);if(current.data()?.dataCleanupToken===token)tx.update(ref,{dataCleanupLeaseUntil:0});}).catch(()=>{});
    invalidateTenantCaches(tenantId);res.status(400).json({success:false,cleanupPending:started,error:err.message||'הניקוי נקטע; ניתן להשלים אותו בלחיצה נוספת'});
  }
});

app.post('/api/admin/settings/services', requireAdmin, async (req, res) => {
  try {
    const { services } = req.body;
    if (!Array.isArray(services) || services.length>200 || services.some((x:any)=>!x || typeof x.name!=='string' || !x.name.trim() || !Number.isFinite(x.price) || x.price<0 || !Number.isInteger(x.duration_minutes) || x.duration_minutes<5 || x.duration_minutes>720)) {
      return res.status(400).json({ success: false, error: 'Invalid services format' });
    }
    // שם המסמך ('services_config') ושם השדה ('services') חייבים להתאים
    // בדיוק למה שהלקוח קורא ב-subscribeServices, אחרת השמירה "תצליח"
    // אבל הנתונים לעולם לא ייקלטו באפליקציה.
    await setDoc(
      getTenantSettingsDoc(String(req.body?.tenantId || req.tenantId || 'alex_beauty'), 'config'),
      { services, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/admin/settings/schedule', requireAdmin, async (req, res) => {
  try {
    const { schedule } = req.body;
    if (!schedule || typeof schedule !== 'object' || !validTime(schedule.businessOpen) || !validTime(schedule.businessClose) || schedule.businessOpen>=schedule.businessClose || !Number.isInteger(schedule.durationMinutes) || schedule.durationMinutes<5 || schedule.durationMinutes>720) {
      return res.status(400).json({ success: false, error: 'Invalid schedule format' });
    }
    // הלקוח (subscribeScheduleSettings) קורא את השדות ישירות מהמסמך
    // 'schedule_settings', לא מתוך אובייקט מקונן.
    await setDoc(
      getTenantSettingsDoc(String(req.body?.tenantId || req.tenantId || 'alex_beauty'), 'config'),
      {
        scheduleSettings: {
        businessOpen: schedule.businessOpen,
        businessClose: schedule.businessClose,
        fridayOpen: schedule.fridayOpen || '09:20',
        fridayClose: schedule.fridayClose || '15:00',
        durationMinutes: Number(schedule.durationMinutes) || 90,
        },
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------
// One-time legacy data migration (old global collections -> primary tenant)
// ----------------------------------------------------
app.post('/api/admin/migrate-legacy-alex', requireSuperAdmin, async (req, res, next) => {
  try {
    await assertSuperAdminPrivacyAccess(req, PRIMARY_TENANT_ID);
    await ensurePrimaryTenant();
    await writePrivacyAudit(privacyAuditEntry({type:'legacy_migration',tenantId:PRIMARY_TENANT_ID,actorUid:(req as any).adminPayload.uid,actorRole:'super_admin',mode:(req as any).privacyAccess?.mode}));
    res.json({success:true,message:'Migration completed; source data preserved'});
  } catch(err:any){ if(err?.code==='PRIVACY_ACCESS_REQUIRED')return res.status(403).json({success:false,code:err.code,error:err.message}); next(err); }
});

// ----------------------------------------------------
// Customer Directory Endpoints
// ----------------------------------------------------

/**
 * שמירה או עדכון של לקוח באוסף customers ב-Firestore.
 * מתבצע בעת כניסת לקוח, הרשמה או קביעת תור.
 */
app.post('/api/customers/upsert', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { full_name, phone, notes } = req.body;
    const tenantId = String(req.body?.tenantId || req.tenantId || 'alex_beauty');
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || cleanPhone.length < 7) {
      return res.status(400).json({ success: false, error: 'מספר טלפון לא תקין' });
    }

    const trimmedName = (full_name || '').trim();
    const docId = `cust_${cleanPhone}`;
    const nowIso = new Date().toISOString();
    const customerRef = doc(db, 'tenants', tenantId, 'customers', docId);

    const snap = await getDoc(customerRef);
    if (snap.exists) {
      const existing = snap.data();
      await setDoc(
        customerRef,
        {
          full_name: trimmedName || existing.full_name || 'לקוח/ה',
          phone: phone?.trim() || existing.phone,
          last_login_at: nowIso,
          ...(notes !== undefined ? { notes } : {}),
        },
        { merge: true }
      );
    } else {
      await setDoc(customerRef, {
        full_name: trimmedName || 'לקוח/ה',
        phone: phone?.trim() || cleanPhone,
        created_at: nowIso,
        last_login_at: nowIso,
        notes: notes || '',
      });
    }

    superAdminTenantsCache = null;
    return res.json({ success: true });
  } catch (err: any) {
    console.error('[Customers Upsert] Error:', err);
    const quotaExceeded = noteFirestoreQuota(err, 'customer upsert');
    return res.status(quotaExceeded ? 503 : 500).json({ success: false, error: quotaExceeded ? 'Firestore quota temporarily exhausted' : err.message });
  }
});

/**
 * קבלת רשימת הלקוחות עבור לוח הבקרה של המנהלת (מוגן בהרשאת מנהלת בלבד).
 * סורק גם תורים קיימים כדי לחשב כמות תורים ותאריך תור אחרון לכל לקוח.
 */
app.get('/api/admin/customers', requireAdmin, async (req: Request, res: Response) => {
  try {
    const tenantId = String(req.query?.tenant || req.tenantId || 'alex_beauty');
    const [custsSnap, appointmentRows] = await Promise.all([
      getDocs(collection(db, 'tenants', tenantId, 'customers')),
      cachedAppointmentRows(tenantId, true),
    ]);

    // מיפוי תורים לפי מספר טלפון נקי
    const appointmentsByPhone: Record<
      string,
      { count: number; lastDate: string; name: string }
    > = {};

    appointmentRows.forEach((data: any) => {
      const phone = normalizePhone(data.customer_phone);
      if (!phone || phone.length < 7) return;

      // דילוג על חסימות יזומות של המנהלת
      if (
        data.customer_phone === 'חסימת יומן' ||
        data.customer_phone === 'שריון יזום' ||
        (data.customer_name && data.customer_name.includes('🔒'))
      ) {
        return;
      }

      if (!appointmentsByPhone[phone]) {
        appointmentsByPhone[phone] = {
          count: 0,
          lastDate: data.appointment_date || '',
          name: data.customer_name || '',
        };
      }

      if (data.status !== 'cancelled') {
        appointmentsByPhone[phone].count += 1;
      }

      if (data.appointment_date && data.appointment_date > appointmentsByPhone[phone].lastDate) {
        appointmentsByPhone[phone].lastDate = data.appointment_date;
      }
    });

    const customersMap = new Map<string, any>();

    // הוספת הלקוחות הקיימים מאוסף customers
    custsSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const clean = normalizePhone(data.phone) || docSnap.id.replace('cust_', '');
      const apptInfo = appointmentsByPhone[clean];

      customersMap.set(clean, {
        id: docSnap.id,
        full_name: data.full_name || apptInfo?.name || 'לקוח/ה',
        phone: data.phone || clean,
        created_at: data.created_at || new Date().toISOString(),
        last_login_at: data.last_login_at || data.created_at || new Date().toISOString(),
        notes: data.notes || '',
        totalAppointments: apptInfo ? apptInfo.count : 0,
        lastAppointmentDate: apptInfo ? apptInfo.lastDate : '',
      });
    });

    // Customer deletion is independent of appointments; reads never recreate records.
    const customersList = Array.from(customersMap.values()).sort((a, b) =>
      (b.last_login_at || b.created_at || '').localeCompare(a.last_login_at || a.created_at || '')
    );

    return res.json({ success: true, customers: customersList });
  } catch (err: any) {
    console.error('[Admin Customers API] Error:', err);
    const quotaExceeded = noteFirestoreQuota(err, 'admin customers');
    return res.status(quotaExceeded ? 503 : 500).json({ success: false, error: quotaExceeded ? 'Firestore quota temporarily exhausted' : err.message });
  }
});

/**
 * V58 privacy: erase a customer everywhere their identifying details live —
 * customer card, appointments (future ones are cancelled), appointment audit
 * snapshots, SMS logs, delivery jobs, reminder locks and access tokens.
 * Business history (service/date/price/status) stays, without identity.
 * Available to the business owner directly; Super Admin needs a support grant
 * (enforced by requireAdmin).
 */
async function anonymizeAppointmentDocs(docs: any[], nowIso: string, cancelFuture: boolean) {
  const clock = israelClock();
  let futureCancelled = 0;
  await runBounded(docs, 10, async (d: any) => {
    const data = d.data() || {};
    const future = cancelFuture && isFutureActiveAppointment(data, clock);
    if (future) futureCancelled++;
    await d.ref.update({
      ...anonymizedAppointmentPatch(nowIso),
      ...(future ? { status: 'cancelled', cancelledAt: nowIso, cancelledBy: 'admin', cancellationReason: 'מחיקת פרטי לקוח' } : {}),
    });
    const audit = await d.ref.collection('audit').get();
    await runBounded(audit.docs, 10, async (event: any) => {
      const e = event.data() || {};
      await event.ref.update({
        ...(e.before ? { before: anonymizeAuditSnapshot(e.before) } : {}),
        ...(e.after ? { after: anonymizeAuditSnapshot(e.after) } : {}),
        ...(e.reason ? { reason: '' } : {}),
      });
    });
  });
  return futureCancelled;
}

async function eraseCustomer(req: Request, res: Response) {
  try {
    const tenantId = req.tenantId!;
    const id = String(req.params.id || '');
    if (!validId(id)) return res.status(400).json({ success: false, error: 'מזהה לקוח לא תקין' });
    const customerRef = doc(db, 'tenants', tenantId, 'customers', id);
    const customerSnap = await customerRef.get();
    const phone = phoneDigits(customerSnap.data()?.phone) || phoneDigits(id.replace(/^cust_/, '')) || phoneDigits(req.body?.phone);
    if (!customerSnap.exists && !phone) return res.status(404).json({ success: false, error: 'הלקוח לא נמצא' });
    const nowIso = new Date().toISOString();
    const admin = (req as any).adminPayload;

    const [appointmentsSnap, customersSnap, smsLogsSnap, accessSnap, locksSnap, jobsSnap] = await Promise.all([
      getTenantAppointmentsRef(tenantId).get(),
      collection(db, 'tenants', tenantId, 'customers').get(),
      collection(db, 'tenants', tenantId, 'sms_logs').get(),
      phone ? collection(db, 'tenants', tenantId, 'customer_access').where('phone', '==', phone).get() : Promise.resolve({ docs: [] as any[] }),
      collection(db, 'tenants', tenantId, 'reminder_locks').get(),
      collection(db, DELIVERY_JOBS).where('tenantId', '==', tenantId).get(),
    ]);
    const matchesPhone = (value: unknown) => !!phone && phoneDigits(value) === phone;
    const appointmentDocs = appointmentsSnap.docs.filter((d: any) => matchesPhone(d.data()?.customer_phone) || (phone && d.data()?.customer_phone_normalized === phone));
    const futureCancelled = await anonymizeAppointmentDocs(appointmentDocs, nowIso, true);

    // Legacy top-level rows (primary tenant / tagged rows) can still surface
    // in exports, so erase the same identity there too.
    let legacyAnonymized = 0;
    if (phone) {
      const [legacyAppointments, legacyCustomers] = await Promise.all([collection(db, 'appointments').get(), collection(db, 'customers').get()]);
      const owned = (d: any) => d.data()?.tenantId === tenantId || (tenantId === PRIMARY_TENANT_ID && !d.data()?.tenantId);
      const legacyDocs = legacyAppointments.docs.filter((d: any) => owned(d) && matchesPhone(d.data()?.customer_phone));
      legacyAnonymized = legacyDocs.length;
      await anonymizeAppointmentDocs(legacyDocs, nowIso, true);
      await runBounded(legacyCustomers.docs.filter((d: any) => owned(d) && matchesPhone(d.data()?.phone)), 10, async (d: any) => { await d.ref.delete(); });
    }

    await runBounded(customersSnap.docs.filter((d: any) => d.id === id || matchesPhone(d.data()?.phone)), 10, async (d: any) => { await d.ref.delete(); });
    if (customerSnap.exists) await customerRef.delete().catch(() => {});
    await runBounded(smsLogsSnap.docs.filter((d: any) => matchesPhone(d.data()?.recipientPhone)), 10, async (d: any) => { await d.ref.delete(); });
    await runBounded(accessSnap.docs, 10, async (d: any) => { await d.ref.delete(); });
    if (phone) await doc(db, 'tenants', tenantId, 'customer_recovery', hash(phone)).delete().catch(() => {});
    await runBounded(locksSnap.docs.filter((d: any) => phone && d.id.includes(phone)), 10, async (d: any) => { await d.ref.delete(); });
    await runBounded(jobsSnap.docs.filter((d: any) => matchesPhone(d.data()?.expectedPhone)), 10, async (d: any) => { await d.ref.delete(); });

    await writePrivacyAudit(privacyAuditEntry({
      type: 'customer_erased', tenantId, actorUid: admin.uid, actorRole: admin.role,
      mode: (req as any).privacyAccess?.mode || null,
      meta: { appointments: appointmentDocs.length + legacyAnonymized, futureCancelled },
    }));
    invalidateTenantCaches(tenantId);
    return res.json({ success: true, anonymizedAppointments: appointmentDocs.length + legacyAnonymized, futureCancelled });
  } catch (err: any) {
    const quotaExceeded = noteFirestoreQuota(err, 'customer erase');
    return res.status(quotaExceeded ? 503 : 500).json({ success: false, error: quotaExceeded ? 'Firestore quota temporarily exhausted' : err.message });
  }
}
app.post('/api/admin/customers/:id/erase', requireAdmin, eraseCustomer);
app.delete('/api/admin/customers/:id', requireAdmin, eraseCustomer);

// Owner-driven retention: anonymize appointments older than the chosen period.
app.post('/api/admin/privacy/retention-anonymize', requireAdmin, async (req: Request, res: Response) => {
  try {
    if (req.body?.confirm !== true) return res.status(400).json({ success: false, error: 'נדרש אישור מפורש לאנונימיזציית תורים ישנים' });
    const tenantId = req.tenantId!;
    const months = [6, 12, 24, 36, 60].includes(Number(req.body?.months)) ? Number(req.body.months) : 24;
    const cutoff = retentionCutoffDate(months, israelClock().dateIso);
    const snap = await getTenantAppointmentsRef(tenantId).where('appointment_date', '<', cutoff).get();
    const docs = snap.docs.filter((d: any) => !d.data()?.anonymizedAt && d.data()?.recordType !== 'calendar_block');
    await anonymizeAppointmentDocs(docs, new Date().toISOString(), false);
    const admin = (req as any).adminPayload;
    await writePrivacyAudit(privacyAuditEntry({
      type: 'retention_anonymize', tenantId, actorUid: admin.uid, actorRole: admin.role,
      mode: (req as any).privacyAccess?.mode || null, meta: { months, cutoff, appointments: docs.length },
    }));
    invalidateTenantCaches(tenantId);
    return res.json({ success: true, cutoff, anonymizedAppointments: docs.length });
  } catch (err: any) { return res.status(400).json({ success: false, error: err?.message || 'האנונימיזציה נכשלה' }); }
});

// ----------------------------------------------------------------------
// Secure Admin Authentication & Password Hashing Subsystem (Server-Side)
// ----------------------------------------------------------------------

// Customer registration is intentionally separate from the admin-only customer
// directory upsert API. The customer confirms terms in the UI and the server
// stores a small consent record on the tenant-scoped customer document.
async function registerCustomer(req: Request, res: Response) {
  const name = String(req.body?.full_name ?? req.body?.name ?? '').trim();
  const phone = phoneDigits(req.body?.phone);
  const signature = String(req.body?.signatureDataUrl || '');
  const acceptedTerms = req.body?.acceptedTerms === true;
  if (!name || name.length > 100 || !phone || !acceptedTerms || signature.length > 250_000 || (signature && !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(signature))) {
    return res.status(400).json({ success: false, error: 'פרטי הרשמה או אישור תקנון אינם תקינים' });
  }
  try {
    const tenantId = req.tenantId!;
    await activeTenant(tenantId);
    const ref = doc(db, 'tenants', tenantId, 'customers', `cust_${phone}`);
    const now = new Date().toISOString();
    const existing = await getDoc(ref);
    const current = existing.data() || {};
    await setDoc(ref, {
      full_name: name,
      phone: String(req.body.phone).trim(),
      ...(current.created_at ? {} : { created_at: now }),
      last_login_at: now,
      termsConsent: { accepted: true, version: '2026-10-12-v1', acceptedAt: now },
      ...(signature ? { signatureDataUrl: signature } : {}),
    }, { merge: true });
    return res.json({ success: true });
  } catch (err: any) {
    const quotaExceeded = noteFirestoreQuota(err, 'customer registration');
    return res.status(quotaExceeded ? 503 : 500).json({ success: false, error: quotaExceeded ? 'Firestore quota temporarily exhausted' : (err?.message || 'לא ניתן לשמור הרשמה כעת') });
  }
}
app.post('/api/customer/register', registerCustomer);

// Verify Firebase identity, current server-side roles, revocation and tenant ownership.
type AdminRole = 'super_admin' | 'business_admin';

type AdminPayload = {
  uid: string;
  email?: string;
  role: AdminRole;
  tenantId?: string;
};

// V23 security invariant: there is exactly ONE Super Admin account.
// Do not trust a stale/custom Firebase claim by itself. Even if another user somehow
// carries role=super_admin, the server will never grant global access unless the
// authenticated Firebase email is the canonical account below.
const PRIMARY_SUPER_ADMIN_EMAIL = 'bmatan200@gmail.com';
const APP_VERSION = '58.0.0';

function getSuperAdminEmails() {
  return [PRIMARY_SUPER_ADMIN_EMAIL];
}

async function decodeAdmin(req: Request): Promise<AdminPayload | null> {
  if (!adminSdkReady) return null;
  const token = (req.headers['authorization'] as string | undefined)?.replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const decoded: any = await getAuth().verifyIdToken(token, true);
  const currentUser = await getAuth().getUser(decoded.uid);
  if (currentUser.disabled) return null;

  const claims = currentUser.customClaims || {};
  const email = String(currentUser.email || decoded.email || '').trim().toLowerCase();

  // Hard server-side allowlist: only bmatan200@gmail.com can ever be Super Admin.
  if (email === PRIMARY_SUPER_ADMIN_EMAIL) {
    if (claims.role !== 'super_admin' || claims.tenantId) {
      const { tenantId: _legacyTenantId, ...restClaims } = claims as any;
      await getAuth().setCustomUserClaims(decoded.uid, { ...restClaims, role: 'super_admin' });
    }
    return { uid: decoded.uid, email: currentUser.email || decoded.email, role: 'super_admin' };
  }

  // Every other account is tenant-scoped only. A stale super_admin claim never grants
  // access. If the account has a valid business binding, normalize it back to
  // business_admin so Alex/Avi/any future owner can still sign in normally.
  const binding = await getDoc(doc(db, 'adminUsers', decoded.uid));
  const bindingData = binding.exists ? (binding.data() || {}) : {};
  const tenantId = validId(bindingData?.tenantId)
    ? String(bindingData.tenantId)
    : (validId(claims.tenantId) ? String(claims.tenantId) : '');

  if (bindingData?.disabled === true || !tenantId || (bindingData.role && bindingData.role !== 'business_admin')) return null;

  const tenant = await getDoc(getTenantDoc(tenantId));
  if (!tenant.exists || !['active', 'trial'].includes(tenant.data()?.status) || tenant.data()?.ownerAuthUid !== decoded.uid) return null;

  if (claims.role !== 'business_admin' || claims.tenantId !== tenantId) {
    const { role: _legacyRole, tenantId: _legacyTenantId, ...restClaims } = claims as any;
    await getAuth().setCustomUserClaims(decoded.uid, { ...restClaims, role: 'business_admin', tenantId });
  }

  return { uid: decoded.uid, email: currentUser.email || decoded.email, role: 'business_admin', tenantId };
}

async function requireIdentity(req: Request, res: Response, next: NextFunction) {
  try {
    const admin = await decodeAdmin(req);
    if (!admin) return res.status(403).json({ success: false, error: 'לחשבון אין הרשאת ניהול' });
    (req as any).adminPayload = admin;
    return next();
  } catch (err: any) {
    console.warn('[Auth] token verification failed:', err?.message);
    return res.status(401).json({ success: false, error: 'ההתחברות פגה, יש להתחבר מחדש' });
  }
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const admin = await decodeAdmin(req);
    if (!admin) return res.status(403).json({ success: false, error: 'לחשבון אין הרשאת ניהול' });

    req.tenantId = authorizeTenant(admin,[req.body?.tenantId,req.query.tenant,req.headers['x-tenant-id']],req.tenantId || 'alex_beauty');
    const tenant=await getTenantDoc(req.tenantId).get();
    if(!tenant.exists || !['active','trial'].includes(tenant.data()?.status))return res.status(403).json({success:false,error:'העסק מושבת או לא נמצא'});
    (req as any).adminPayload = admin;
    // V58 privacy: Super Admin reaches tenant customer data only with an
    // owner-approved support grant or an emergency grant (see privacy.ts).
    if (admin.role === 'super_admin' && !PRIVACY_EXEMPT_ADMIN_PATHS.has(req.path)) {
      try { await assertSuperAdminPrivacyAccess(req, req.tenantId); }
      catch (privacyErr: any) { return res.status(403).json({ success: false, code: 'PRIVACY_ACCESS_REQUIRED', error: privacyErr.message }); }
    }
    return next();
  } catch (err: any) {
    console.warn('[Auth] token verification failed:', err?.message);
    return res.status(401).json({ success: false, error: 'ההתחברות פגה, יש להתחבר מחדש' });
  }
}

async function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const admin = await decodeAdmin(req);
    if (!admin || admin.role !== 'super_admin') {
      return res.status(403).json({ success: false, error: 'נדרשת הרשאת Super Admin' });
    }
    (req as any).adminPayload = admin;
    return next();
  } catch {
    return res.status(401).json({ success: false, error: 'ההתחברות פגה, יש להתחבר מחדש' });
  }
}


// ----------------------------------------------------
// Privacy hardening (V58): Super Admin access to tenant customer data
// ----------------------------------------------------
// The business owner controls their customers' names/phones. The operator
// sees aggregates only; entering a business's customer data needs an active
// owner-granted support approval or an emergency access with a written
// reason. Both create a short-lived grant and a privacy audit entry.
const PRIVACY_EXEMPT_ADMIN_PATHS = new Set([
  '/api/admin/settings/services',
  '/api/admin/settings/schedule',
  '/api/admin/support-access',
  '/api/sms/settings',
  '/api/whatsapp/settings',
  '/api/whatsapp/sync-settings',
  '/api/whatsapp/diagnose',
  '/api/whatsapp/sync-appointments',
]);

async function writePrivacyAudit(entry: ReturnType<typeof privacyAuditEntry>) {
  await doc(db, 'privacy_audit', randomUUID()).set(entry);
}

async function verifySuperAdminGrant(req: Request, tenantId: string) {
  const admin = (req as any).adminPayload;
  const grantId = String(req.headers['x-support-grant'] || req.body?.supportGrantId || '');
  if (!admin || admin.role !== 'super_admin' || !validId(grantId)) {
    return decideSuperAdminAccess({ grant: null, approval: null, uid: admin?.uid || '', tenantId });
  }
  const [grantSnap, tenantSnap] = await Promise.all([
    doc(db, 'tenants', tenantId, 'support_grants', grantId).get(),
    getTenantDoc(tenantId).get(),
  ]);
  return decideSuperAdminAccess({
    grant: grantSnap.exists ? grantSnap.data() : null,
    approval: tenantSnap.data()?.supportAccess,
    uid: admin.uid,
    tenantId,
  });
}

async function assertSuperAdminPrivacyAccess(req: Request, tenantId: string) {
  const decision = await verifySuperAdminGrant(req, tenantId);
  if (!decision.allowed) {
    throw Object.assign(new Error(decision.error || 'נדרש אישור גישת תמיכה מבעל העסק או גישת חירום עם סיבה'), { status: 403, code: 'PRIVACY_ACCESS_REQUIRED' });
  }
  (req as any).privacyAccess = { mode: decision.mode, grantId: String(req.headers['x-support-grant'] || req.body?.supportGrantId || '') };
  return decision;
}

/** True when an admin may see/manage this tenant's customer data. */
async function adminCanManageTenant(req: Request, admin: any, tenantId: string) {
  if (!admin || authorizeTenant(admin, [tenantId], tenantId) !== tenantId) return false;
  if (admin.role !== 'super_admin') return true;
  (req as any).adminPayload = admin;
  return (await verifySuperAdminGrant(req, tenantId)).allowed;
}

function publicSupportAccess(tenantData: any) {
  const state = supportApprovalState(tenantData?.supportAccess);
  return { supportAccessActive: state.active, supportAccessExpiresAt: state.expiresAt };
}

async function privacyAuditForTenant(tenantId: string, limit = 50) {
  const snap = await collection(db, 'privacy_audit').where('tenantId', '==', tenantId).get();
  return snap.docs.map((d: any) => ({ id: d.id, ...d.data() }))
    .sort((a: any, b: any) => String(b.at).localeCompare(String(a.at)))
    .slice(0, limit);
}

// Owner grants/revokes temporary support access; Super Admin cannot self-approve.
app.post('/api/admin/support-access', requireAdmin, async (req: Request, res: Response) => {
  try {
    const admin = (req as any).adminPayload;
    if (admin.role !== 'business_admin') return res.status(403).json({ success: false, error: 'רק בעל העסק יכול לאשר גישת תמיכה' });
    const tenantId = req.tenantId!;
    const action = req.body?.action;
    const now = new Date();
    if (action === 'approve') {
      const hours = clampApprovalHours(req.body?.hours);
      const expiresAt = new Date(now.getTime() + hours * 60 * 60_000).toISOString();
      await getTenantDoc(tenantId).update({ supportAccess: { approvedByUid: admin.uid, approvedAt: now.toISOString(), expiresAt, revokedAt: null } });
      await writePrivacyAudit(privacyAuditEntry({ type: 'support_approved', tenantId, actorUid: admin.uid, actorRole: 'business_admin', meta: { hours, expiresAt } }));
      invalidateTenantCaches(tenantId);
      return res.json({ success: true, supportAccess: { active: true, approvedAt: now.toISOString(), expiresAt } });
    }
    if (action === 'revoke') {
      const tenant = await getTenantDoc(tenantId).get();
      const current = tenant.data()?.supportAccess || {};
      await getTenantDoc(tenantId).update({ supportAccess: { ...current, revokedAt: now.toISOString() } });
      await writePrivacyAudit(privacyAuditEntry({ type: 'support_revoked', tenantId, actorUid: admin.uid, actorRole: 'business_admin' }));
      invalidateTenantCaches(tenantId);
      return res.json({ success: true, supportAccess: { active: false, approvedAt: current.approvedAt || null, expiresAt: null } });
    }
    return res.status(400).json({ success: false, error: 'פעולה לא תקינה' });
  } catch (err: any) { return res.status(400).json({ success: false, error: err?.message || 'הפעולה נכשלה' }); }
});

app.get('/api/admin/support-access', requireAdmin, async (req: Request, res: Response) => {
  try {
    const tenantId = req.tenantId!;
    const tenant = await getTenantDoc(tenantId).get();
    const state = supportApprovalState(tenant.data()?.supportAccess);
    const audit = await privacyAuditForTenant(tenantId);
    return res.json({ success: true, supportAccess: state, audit });
  } catch (err: any) { return res.status(400).json({ success: false, error: err?.message || 'לא ניתן לטעון את מצב גישת התמיכה' }); }
});

// Super Admin enters a business's customer data: owner approval or emergency.
app.post('/api/super-admin/tenants/:tenantId/support-access/enter', requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const tenantId = req.params.tenantId;
    const admin = (req as any).adminPayload;
    const mode = req.body?.mode === 'emergency' ? 'emergency' : 'approval';
    const tenant = await getTenantDoc(tenantId).get();
    if (!tenant.exists) return res.status(404).json({ success: false, error: 'העסק לא נמצא' });
    const approval = tenant.data()?.supportAccess;
    let reason = '';
    if (mode === 'emergency') reason = validateEmergencyReason(req.body?.reason);
    else if (!supportApprovalState(approval).active) {
      return res.status(403).json({ success: false, code: 'PRIVACY_ACCESS_REQUIRED', error: 'אין אישור גישת תמיכה פעיל מבעל העסק. אפשר לבקש אישור או להיכנס בגישת חירום עם סיבה.' });
    }
    const grantId = randomUUID();
    const expiresAt = grantExpiry(mode, approval);
    await doc(db, 'tenants', tenantId, 'support_grants', grantId).set({
      uid: admin.uid, tenantId, mode, reason, createdAt: new Date().toISOString(), expiresAt,
    });
    await writePrivacyAudit(privacyAuditEntry({ type: 'super_admin_access', tenantId, actorUid: admin.uid, actorRole: 'super_admin', mode, reason, meta: { expiresAt } }));
    return res.json({ success: true, grantId, mode, expiresAt });
  } catch (err: any) { return res.status(400).json({ success: false, error: err?.message || 'כניסת התמיכה נכשלה' }); }
});

app.get('/api/super-admin/privacy-audit', requireSuperAdmin, async (_req: Request, res: Response) => {
  try {
    const snap = await collection(db, 'privacy_audit').get();
    const audit = snap.docs.map((d: any) => ({ id: d.id, ...d.data() }))
      .sort((a: any, b: any) => String(b.at).localeCompare(String(a.at)))
      .slice(0, 100);
    return res.json({ success: true, audit });
  } catch (err: any) { return res.status(400).json({ success: false, error: err?.message || 'לא ניתן לטעון את יומן הביקורת' }); }
});

// Secure machine authentication for cron-job.org / external wake-up calls.
function safeSecretEquals(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function requireCronSecret(req: Request, res: Response, next: NextFunction) {
  const expected = String(process.env.CRON_SECRET || '').trim();
  if (expected.length < 24) {
    return res.status(503).json({ success: false, error: 'CRON_SECRET is not configured. Set a random secret of at least 24 characters in Render.' });
  }
  const authHeader = String(req.headers.authorization || '');
  const bearer = authHeader.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() || '';
  const headerSecret = String(req.headers['x-cron-secret'] || '').trim();
  const querySecret = typeof req.query.key === 'string' ? req.query.key.trim() : '';
  const provided = headerSecret || bearer || querySecret;
  if (!provided || !safeSecretEquals(provided, expected)) {
    return res.status(401).json({ success: false, error: 'Invalid cron secret' });
  }
  return next();
}

app.get('/api/auth/me', requireIdentity, (req: Request, res: Response) => {
  const admin = (req as any).adminPayload as AdminPayload;
  res.json({ success: true, user: admin });
});

// ----------------------------------------------------
// 💬 SMS & AUTOMATED REMINDERS ENGINE (Rebuilt & Hardened)
// ----------------------------------------------------

interface SmsLogEntry {
  id: string;
  recipientName: string;
  recipientPhone: string;
  messageText: string;
  channel: 'sms';
  status: DeliveryStatus;
  provider?: string;
  providerMessageId?: string;
  providerStatus?: string;
  reminderLockKey?: string;
  deliveryCheckedAt?: string;
  reminderType: 'morning_today' | 'evening_1day' | 'manual_single' | 'test';
  appointmentDate?: string;
  startTime?: string;
  sentAt: string;
  errorMessage?: string;
}

interface ServerAppointment {
  id: string | number;
  customer_name: string;
  customer_phone: string;
  service_name: string;
  appointment_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  status: string;
  created_at?: string;
}

let recentSmsLogs: SmsLogEntry[] = [];

const DEFAULT_SMS_SETTINGS = {
  enabled: true,
  autoSendEnabled: true,
  notifyCustomerToday: true,
  morningReminderTime: '08:00', // 08:00 AM (Asia/Jerusalem)
  notifyCustomer1DayBefore: true,
  eveningReminderTime: '20:00', // 20:00 PM (Asia/Jerusalem)
  morningTemplate: `היי {customer_name} 🌸\nתזכורת לתור שלך להיום ({appointment_date}) בשעה {start_time} לטיפול {service_name} ✨\nלבירור או שינוי: {phone}\nנתראה! 💖`,
  eveningTemplate: `היי {customer_name} 🌸\nתזכורת לתור שלך למחר ({appointment_date}) בשעה {start_time} לטיפול {service_name} ✨\nלשינוי או בירור: {phone}\nמחכים לראותך! 💖`,
  bookingConfirmationTemplate: `היי {customer_name} 🌸\nהתור שלך נקבע בהצלחה לטיפול {service_name}! ✨\nתאריך: {appointment_date} בשעה {start_time}\nלבירורים: {phone}\nנתראה! 💖`,
  customerTodayTemplate: `היי {customer_name} 🌸\nתזכורת לתור שלך להיום ({appointment_date}) בשעה {start_time} לטיפול {service_name} ✨\nלבירור או שינוי: {phone}\nנתראה! 💖`,
  customer1DayTemplate: `היי {customer_name} 🌸\nתזכורת לתור שלך למחר ({appointment_date}) בשעה {start_time} לטיפול {service_name} ✨\nלשינוי או בירור: {phone}\nמחכים לראותך! 💖`,


  provider: 'telnyx',
};



// Rate limiter for outgoing SMS
const dispatchRateLimits: Record<string, number[]> = {};
function isDispatchRateLimited(ip: string): boolean {
  const now = Date.now();
  if(Object.keys(dispatchRateLimits).length>10000) {for(const key of Object.keys(dispatchRateLimits)) if(!dispatchRateLimits[key].some(t=>now-t<60000)) delete dispatchRateLimits[key];}
  const timestamps = dispatchRateLimits[ip] || [];
  const recent = timestamps.filter((t) => now - t < 60000);
  if (recent.length >= 30) return true;
  recent.push(now);
  dispatchRateLimits[ip] = recent;
  return false;
}

// Phone number normalization
function formatIsraeliPhoneToE164(phone: string): string {
  if (!phone) return '';
  let cleaned = String(phone).replace(/\D/g, '');
  if (cleaned.startsWith('00972')) {
    cleaned = '972' + cleaned.slice(5);
  } else if (cleaned.startsWith('9720')) {
    cleaned = '972' + cleaned.slice(4);
  } else if (cleaned.startsWith('0')) {
    cleaned = '972' + cleaned.slice(1);
  } else if (!cleaned.startsWith('972') && (cleaned.length === 9 || cleaned.length === 8)) {
    cleaned = '972' + cleaned;
  }
  return '+' + cleaned;
}

function cleanPhoneDigits(phone: string): string {
  return formatIsraeliPhoneToE164(phone).replace(/\D/g, '');
}

// Accurate Israel Time helper
function getIsraelDateString(daysOffset = 0): string {
  const date = new Date(israelClock().dateIso + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()+daysOffset);
  return date.toISOString().slice(0,10);
}
const getIsraelTime = israelClock;

// The product uses one central SMS provider for all tenants by default.
// Per-tenant private_settings may override credentials; setting
// ALLOW_SHARED_SMS_PROVIDER=false explicitly disables the shared fallback for
// non-primary businesses.
function sharedSmsProviderAllowed(tenantId: string): boolean {
  return tenantId === PRIMARY_TENANT_ID || process.env.ALLOW_SHARED_SMS_PROVIDER !== 'false';
}

// ----------------------------------------------------------------------
// Telnyx SMS Dispatch Gateway
// ----------------------------------------------------------------------
// Provider credentials are server-only. Tenant overrides live under private_settings/sms_provider.

const smsPacer = new SmsPacer(clampMs(process.env.SMS_SEND_INTERVAL_MS, 50, 50, 60_000));
const smsConcurrency = Math.floor(clampMs(process.env.SMS_SEND_CONCURRENCY, 20, 1, 20));
const smsProviderCache = new Map<string, { expiresAt: number; value: any }>();
async function getSmsProvider(tenantId: string, originalProvider?: string): Promise<SmsProvider> {
  let cached = smsProviderCache.get(tenantId);
  if (!cached || cached.expiresAt < Date.now()) {
    const snapshot = await getDoc(doc(db,'tenants',tenantId,'private_settings','sms_provider'));
    cached = {expiresAt:Date.now()+60_000,value:snapshot.data() || {}};
    if (smsProviderCache.size > 1000) smsProviderCache.clear();
    smsProviderCache.set(tenantId,cached);
  }
  const id = originalProvider || String(cached.value.provider || process.env.SMS_PROVIDER || 'telnyx');
  return createSmsProvider(id,cached.value,sharedSmsProviderAllowed(tenantId));
}
async function sendSmsViaProvider(to: string, message: string, tenantId: string, deadline = Infinity, begin?: () => Promise<boolean>): Promise<SmsSendResult> {
  if (process.env.SMS_SENDING_ENABLED === 'false') return {success:false,deferred:true,error:'שליחת SMS מושבתת זמנית'};
  const digits = phoneDigits(to);
  if (!digits) return {success:false,error:'מספר טלפון לא תקין'};
  const provider = await getSmsProvider(tenantId);
  const launched = await smsPacer.launch(async () => {
    if (Date.now() < smsPacer.cooldownUntil) return {result:{success:false,deferred:true,error:'הספק הגביל את הקצב. השליחה מושהית זמנית'}};
    if (Date.now() >= deadline) return {result:{success:false,deferred:true,error:'תקציב זמן הסבב הסתיים; התזכורת תמשיך בסבב הבא'}};
    if (process.env.SMS_SENDING_ENABLED === 'false') return {result:{success:false,deferred:true,error:'שליחת SMS מושבתת זמנית'}};
    if (begin && !await begin()) return {result:{success:false,lostClaim:true,error:'התזכורת השתנתה לפני השליחה'}};
    // Return a wrapped promise so pacing serializes starts, not provider response latency.
    return {response:provider.send('+'+digits,message)};
  });
  if (launched.result) return launched.result;
  const result = await launched.response!;
  if (result.retryAfterMs && result.rateLimited) smsPacer.pause(result.retryAfterMs);
  if (result.success) console.log(`[SMS Gateway] התקבל אצל ${provider.id}; delivery=${result.data?.status}; messageId=${result.data?.id}`);
  else console.warn(`[SMS Gateway] ${provider.id}: ${result.error}`);
  return result;
}

// Generic Message Formatter
function formatMessageTemplate(template: string, appt: any, brand: any = PRIMARY_TENANT_PROFILE): string {
  const [y, m, d] = (appt.appointment_date || '').split('-');
  const israeliDate = y && m && d ? `${d}/${m}/${y}` : (appt.appointment_date || '');
  return (template || '')
    .replace(/{customer_name}/g, appt.customer_name || '')
    .replace(/{service_name}/g, appt.service_name || "לק ג'ל")
    .replace(/{start_time}/g, appt.start_time || '')
    .replace(/{end_time}/g, appt.end_time || '')
    .replace(/{appointment_date}/g, israeliDate)
    .replace(/{customer_phone}/g, appt.customer_phone || '')
    .replace(/{salon_name}/g, brand?.name || 'העסק')
    .replace(/{phone}/g, brand?.phone || '')
    .replace(/{owner_name}/g, brand?.ownerName || brand?.name || '');
}

// Fetch Confirmed Appointments from Firestore
async function fetchAppointmentsForDate(targetDate: string, tenantId = 'alex_beauty'): Promise<ServerAppointment[]> {
  const tenant=await getTenantDoc(tenantId).get();
  const snap = await getTenantAppointmentsRef(tenantId).where('appointment_date','==',targetDate).get();
  return snap.docs.map((d:any)=>normalizeAppointment({...d.data(),id:d.id})).filter((a:any)=>a.status==='active' && (a.calendarGeneration||'initial')===(tenant.data()?.calendarGeneration||'initial') && phoneDigits(a.customer_phone)).sort((a:any,b:any)=>a.start_time.localeCompare(b.start_time));
}

// Lock Helpers (Deduplication across server restarts & multiple instances)
async function tryClaimReminderLock(key: string, tenantId = 'alex_beauty', legacyKeys: string[] = []): Promise<boolean> {
  const ref = doc(db,'tenants',tenantId,'reminder_locks',key);
  return claimOnce(db,ref,legacyKeys.flatMap(k => [doc(db,'tenants',tenantId,'reminder_locks',k), ...(tenantId===PRIMARY_TENANT_ID ? [doc(db,'reminder_locks',k)] : [])]));
}
async function markReminderLockSuccess(key: string, tenantId = 'alex_beauty', result?: any): Promise<void> {
  const ref=doc(db,'tenants',tenantId,'reminder_locks',key);
  const data=result?.data;
  await db.runTransaction(async tx=>{
    tx.set(ref,{status:'sent',sentAt:new Date().toISOString(),providerMessageId:data?.id || null,provider:data?.provider || null,
      deliveryStatus:data?.status || 'unknown',deliveryAttention:data?.status === 'failed',deliveryAttentionReason:data?.status === 'failed' ? data.errorMessage || 'כישלון מסירה אצל הספק' : null},{merge:true});
    if(data?.id) tx.set(deliveryTracker.jobRef(tenantId,key,data.id),deliveryTracker.acceptedJob(tenantId,key,data));
  });
}
async function retainReminderFailure(key:string,tenantId:string,result:any, scheduledAttempts = 0) {
  // An uncertain provider result is never automatically retried: SMS APIs are not a transaction with Firestore.
  const retryAt = scheduledRetryAt(result,scheduledAttempts,MAX_MESSAGE_ATTEMPTS,Date.now()) || null;
  const retry = retryAt !== null;
  await setDoc(doc(db,'tenants',tenantId,'reminder_locks',key),{status:result.uncertain?'unknown':retry?'retry_pending':'failed', retryAt,
    error:result.error || 'Unknown failure',updatedAt:new Date().toISOString()},{merge:true});
  return retryAt;
}

async function recordLogEntry(entry: SmsLogEntry, tenantId: string) {
  try {
    const sanitizedEntry = {
      tenantId,
      id: entry.id || randomUUID(),
      recipientName: entry.recipientName || '',
      recipientPhone: entry.recipientPhone || '',
      messageText: entry.messageText || '',
      channel: entry.channel || 'sms',
      status: entry.status || 'unknown',
      provider: entry.provider || null,
      providerMessageId: entry.providerMessageId || null,
      providerStatus: entry.providerStatus || null,
      reminderLockKey: entry.reminderLockKey || null,
      deliveryCheckedAt: entry.deliveryCheckedAt || null,
      deliveryAttention:entry.status === 'failed' || (entry.status === 'unknown' && !entry.providerMessageId),
      deliveryAttentionReason:entry.status === 'failed' ? entry.errorMessage || 'שליחה נכשלה; נדרש טיפול' : (entry.status === 'unknown' && !entry.providerMessageId ? 'לא התקבלה תוצאה ודאית ואין מזהה ספק; בדוק לפני שליחה חוזרת' : null),
      reminderType: entry.reminderType || 'manual_single',
      appointmentDate: entry.appointmentDate || null,
      startTime: entry.startTime || null,
      sentAt: entry.sentAt || new Date().toISOString(),
      errorMessage: entry.errorMessage ? String(entry.errorMessage) : null,
    };

    recentSmsLogs.unshift(sanitizedEntry as SmsLogEntry);
    if (recentSmsLogs.length > 100) recentSmsLogs.pop();

    if (db) {
      try {
        await setDoc(doc(db, 'tenants', tenantId, 'sms_logs', sanitizedEntry.id), sanitizedEntry, { merge: true });
        if(entry.providerMessageId && entry.reminderLockKey) await deliveryTracker.attachLog(tenantId,entry.reminderLockKey,entry.providerMessageId,sanitizedEntry.id);
      } catch (innerErr: any) {
        console.warn('[SMS Logs] setDoc catch block warning:', innerErr?.message);
      }
    }
  } catch (err: any) {
    console.warn('[SMS Logs] ⚠️ Safe error recording log entry:', err?.message);
  }
}

async function getTenantSmsSettings(tenantId: string, tx?: any): Promise<any> {
  const ref=getTenantSettingsDoc(tenantId,'sms_reminders');
  const snap = tx ? await tx.get(ref) : await getDoc(ref);
  return {...DEFAULT_SMS_SETTINGS, ...publicSettings(snap.exists ? snap.data() : {}), ...(snap.exists ? {} : {enabled:false,autoSendEnabled:false})};
}

async function getTenantBrand(tenantId: string): Promise<any> {
  const snap=await getDoc(getTenantDoc(tenantId));
  if(!snap.exists) throw new Error('Tenant not found');
  return {...snap.data(),id:snap.id};
}

// ----------------------------------------------------------------------
// Core Automated Batch Dispatcher
// ----------------------------------------------------------------------
function israelLocalStamp(iso?: string): string {
  if (!iso) return '';
  const d = new Date(typeof (iso as any)?.toDate === 'function' ? (iso as any).toDate() : iso);
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second:'2-digit', hourCycle: 'h23'
  }).formatToParts(d).reduce((a: any, p) => { a[p.type] = p.value; return a; }, {});
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}
function previousIsoDate(dateIso: string): string {
  const [y,m,d] = dateIso.split('-').map(Number);
  const x = new Date(Date.UTC(y, m - 1, d - 1));
  return x.toISOString().slice(0, 10);
}

async function sendRemindersForDate(targetDate: string, reminderType: 'today' | '1day', tenantId = PRIMARY_TENANT_ID, tenantSettings?: any, options: { scheduled?: boolean; deadline?: number; guard?: {ref:any;revision:string;token:string} } = {}) {
  if (process.env.SMS_SENDING_ENABLED === 'false') return { success: true, sentCount: 0, skipped: true, reason: 'sending_disabled' };
  const smsSettings = tenantSettings || await getTenantSmsSettings(tenantId);
  const brand = await getTenantBrand(tenantId);
  if (!['active','trial'].includes(brand?.status) || smsSettings.enabled===false || smsSettings.autoSendEnabled===false) return {success:true,sentCount:0,skipped:true};
  const isMorning = reminderType === 'today';
  const typeLabel = isMorning ? 'תזכורת בוקר (יום התור)' : 'תזכורת ערב (יום לפני התור)';
  const currentIsraelTime = new Date().toLocaleTimeString('he-IL', { timeZone: 'Asia/Jerusalem' });

  console.log(`\n======================================================`);
  console.log(`[SMS Scheduler] 🚀 מתחיל ריצת ${typeLabel}`);
  console.log(`[SMS Scheduler] תאריך יעד: ${targetDate} | שעה בישראל: ${currentIsraelTime}`);
  console.log(`======================================================`);

  if (isMorning && smsSettings?.notifyCustomerToday === false) {
    console.log('[SMS Scheduler] ⏸️ תזכורת בוקר מבוטלת בהגדרות');
    return { success: true, count: 0, sentCount: 0, skipped: true };
  }

  if (!isMorning && smsSettings?.notifyCustomer1DayBefore === false) {
    console.log('[SMS Scheduler] ⏸️ תזכורת ערב מבוטלת בהגדרות');
    return { success: true, count: 0, sentCount: 0, skipped: true };
  }

  try {
    let appointments = await fetchAppointmentsForDate(targetDate, tenantId);
    // Do not instantly send a scheduled reminder to an appointment that was created AFTER
    // that day's configured reminder time. This fixes the 'created after 20:00 => immediate SMS' bug.
    const cutoffDate = isMorning ? targetDate : previousIsoDate(targetDate);
    const cutoffTime = isMorning ? String(smsSettings.morningReminderTime || '08:00') : String(smsSettings.eveningReminderTime || '20:00');
    const cutoffStamp = `${cutoffDate} ${cutoffTime}:00`;
    appointments = appointments.filter((a) => (!a.created_at || (israelLocalStamp(a.created_at) && israelLocalStamp(a.created_at) <= cutoffStamp)) && (!isMorning || targetDate > getIsraelTime().dateIso || (targetDate === getIsraelTime().dateIso && a.start_time > getIsraelTime().timeStr)));
    console.log(`[SMS Scheduler] נמצאו ${appointments.length} תורים מתאימים לתאריך ${targetDate}`);

    if (appointments.length === 0) {
      return { success: true, count: 0, sentCount: 0, message: 'אין תורים מתוכננים' };
    }

    // Group appointments by customer phone to prevent spamming
    const customerGroups: Record<string, typeof appointments> = {};
    for (const appt of appointments) {
      const phoneKey = cleanPhoneDigits(appt.customer_phone || '');
      if (!phoneKey) continue;
      if (!customerGroups[phoneKey]) customerGroups[phoneKey] = [];
      customerGroups[phoneKey].push(appt);
    }

    const previousLogs=await collection(db,'tenants',tenantId,'sms_logs').where('appointmentDate','==',targetDate).get();
    const acceptedPhones=new Set(previousLogs.docs.filter((d:any)=>['sent','queued'].includes(d.data().status) && d.data().reminderType===(isMorning?'morning_today':'evening_1day')).map((d:any)=>phoneDigits(d.data().recipientPhone)));
    let successCount = 0;
    let failedCount = 0;
    let pendingCount = 0;
    let attention = false;
    let retryAt = Infinity;
    const results: any[] = [];

    await runBounded(Object.entries(customerGroups), options.scheduled ? smsConcurrency : 1, async ([phoneKey, appts]) => {
      if (options.scheduled && Date.now() >= (options.deadline || Infinity)) { pendingCount++; return; }
      if(acceptedPhones.has(phoneKey)) return;
      // Recheck current records before dispatch so a cancellation or reschedule
      // while a batch is draining cannot send the stale appointment text.
      const currentTenant=await getTenantDoc(tenantId).get();
      if(!currentTenant.exists||!['active','trial'].includes(currentTenant.data()?.status))return;
      const currentGeneration=currentTenant.data()?.calendarGeneration||'initial';
      const fresh = options.scheduled ? (await db.getAll(...appts.map(a => getTenantAppointmentDoc(tenantId, String(a.id)))))
        .filter(s => s.exists).map(s => ({ ...s.data(), id: s.id } as ServerAppointment))
        .filter(a => normalizeAppointment(a).status === 'active' && ((a as any).calendarGeneration||'initial')===currentGeneration && a.appointment_date === targetDate && cleanPhoneDigits(a.customer_phone) === phoneKey
          && (!isMorning || a.start_time > getIsraelTime().timeStr)) : appts;
      if (!fresh.length) return;
      const firstAppt = fresh[0];
      const lockKey = reminderKey(reminderType,phoneKey,targetDate);
      const legacyKeys = appts.map(a=>`${isMorning?'morning':'evening'}_${a.id}_${targetDate}`);

      const lockRef = doc(db,'tenants',tenantId,'reminder_locks',lockKey);
      const claim = options.scheduled ? await claimScheduledMessage(db, lockRef,
        legacyKeys.flatMap(k => [doc(db,'tenants',tenantId,'reminder_locks',k), ...(tenantId===PRIMARY_TENANT_ID ? [doc(db,'reminder_locks',k)] : [])])) : null;
      if (claim?.decision === 'wait') { pendingCount++; retryAt = Math.min(retryAt, claim.retryAt || Date.now() + 120_000); return; }
      if (claim?.decision === 'attention') { attention = true; return; }
      const claimed = options.scheduled ? claim?.decision === 'claim' : await tryClaimReminderLock(lockKey, tenantId, legacyKeys);
      if (!claimed) {
        console.log(`[SMS Scheduler] ⏭️ דילוג על תזכורת שכבר נשלחה: tenant=${tenantId} date=${targetDate} type=${reminderType}`);
        return;
      }

      let messageText = '';
      if (fresh.length === 1) {
        const rawTemplate = isMorning
          ? (smsSettings?.morningTemplate || smsSettings?.customerTodayTemplate || DEFAULT_SMS_SETTINGS.morningTemplate)
          : (smsSettings?.eveningTemplate || smsSettings?.customer1DayTemplate || DEFAULT_SMS_SETTINGS.eveningTemplate);
        messageText = formatMessageTemplate(rawTemplate, firstAppt, brand);
      } else {
        const [y, m, d] = targetDate.split('-');
        const israeliDate = `${d}/${m}/${y}`;
        const appointmentsList = fresh.map((a) => `✨ בשעה ${a.start_time} - ${a.service_name}`).join('\n');
        messageText = isMorning
          ? `היי ${firstAppt.customer_name} 🌸\nתזכורת לתורים שלך להיום (${israeliDate}):\n${appointmentsList}\nלבירור: ${brand?.phone || ''}\nנתראה! 💖`
          : `היי ${firstAppt.customer_name} 🌸\nתזכורת לתורים שלך למחר (${israeliDate}):\n${appointmentsList}\nלבירור: ${brand?.phone || ''}\nמחכים לראותך! 💖`;
      }

      const res = await sendSmsViaProvider(firstAppt.customer_phone, messageText, tenantId, options.deadline,
        options.scheduled ? () => beginScheduledSend(db,lockRef,claim!.token!,Date.now(),options.guard) : undefined);
      if (options.scheduled && (res.deferred || res.lostClaim)) {
        await db.runTransaction(async tx => {
          const current = await tx.get(lockRef);
          if (current.data()?.token === claim!.token && current.data()?.status === 'prepared') tx.update(lockRef,{status:'retry_pending',retryAt:Date.now()+1000});
        });
        pendingCount++; retryAt = Math.min(retryAt, Math.max(Date.now()+1000, smsPacer.cooldownUntil)); return;
      }
      // Persist the provider result before the optional UI log. If this write
      // fails, the durable 'sending' state blocks an unsafe automatic resend.
      if (res.success) await markReminderLockSuccess(lockKey, tenantId, res);
      else {
        const nextRetry = await retainReminderFailure(lockKey, tenantId, res, options.scheduled ? (claim!.attempts || 0) + 1 : 0);
        if (nextRetry) { pendingCount++; retryAt = Math.min(retryAt,nextRetry); }
        else attention = true;
      }

      const logEntry: SmsLogEntry = {
        id: `sms_${tenantId}_${Date.now()}_${firstAppt.id}`,
        recipientName: firstAppt.customer_name,
        recipientPhone: firstAppt.customer_phone,
        messageText,
        channel: 'sms',
        status: res.data?.status || (res.uncertain ? 'unknown' : 'failed'),
        provider: res.data?.provider, providerMessageId: res.data?.id, providerStatus: res.data?.providerStatus, reminderLockKey: lockKey,
        reminderType: isMorning ? 'morning_today' : 'evening_1day',
        appointmentDate: targetDate,
        startTime: firstAppt.start_time,
        sentAt: new Date().toISOString(),
        errorMessage: res.error || res.data?.errorMessage || undefined,
      };
      await recordLogEntry(logEntry, tenantId);

      if (res.success) {
        if (res.data?.status === 'failed') attention = true;
        successCount += 1;
        results.push({ customer: firstAppt.customer_name, phone: firstAppt.customer_phone, success: true });
      } else {
        failedCount += 1;
        results.push({ customer: firstAppt.customer_name, phone: firstAppt.customer_phone, success: false, error: res.error });
      }
    });

    console.log(`[SMS Scheduler] סיכום ריצה: ${successCount} התקבלו אצל הספק (לא אישור מסירה) | ${failedCount} בקשות נכשלו`);
    return {
      success: failedCount === 0 && !attention,
      count: appointments.length,
      sentCount: successCount,
      failedCount,
      pending: pendingCount > 0,
      retryAt: Number.isFinite(retryAt) ? retryAt : undefined,
      attention,
      results,
      message: `התקבלו אצל ספק ה־SMS ${successCount} תזכורות; טרם אומתה מסירה`,
    };
  } catch (error: any) {
    const quotaExceeded = noteFirestoreQuota(error, `SMS reminder ${tenantId}/${reminderType}/${targetDate}`);
    console.error(`[SMS Scheduler] ❌ שגיאה כללית:`, error);
    return { success: false, quotaExceeded, retryable: isRetryableFirestoreError(error), error: error?.message };
  }
}

// ----------------------------------------------------------------------
// Durable per-tenant schedules; idle ticks query only due records.
const SMS_SCHEDULER_INTERVAL_MS = clampMs(process.env.SMS_SCHEDULER_INTERVAL_MS, 60_000, 60_000, 30 * 60_000);
let isDispatchingDueReminders = false;
let smsEngineInitialized = false;
const reminderScheduler = new DurableReminderScheduler(db, getTenantSmsSettings,
  (date,type,tenantId,settings,deadline,guard) => sendRemindersForDate(date,type,tenantId,settings,{scheduled:true,deadline,guard}));

const deliveryTracker = new DeliveryTracker(db,getSmsProvider);
async function checkPendingSmsDeliveries() {
  if(Date.now()<firestoreQuotaBackoffUntil) return {checked:0,skipped:true};
  try {
    const result=await deliveryTracker.run();
    if(result.checked) console.log(`[SMS Delivery] checked=${result.checked}; lookupErrors=${result.failures || 0}; no SMS sent by delivery checks`);
    return result;
  } catch(error:any) {
    noteFirestoreQuota(error,'SMS delivery checks');
    console.error('[SMS Delivery]',error?.message || 'Delivery worker failed');
    return {checked:0,error:'Delivery checks paused; send locks preserved'};
  }
}

async function checkAndDispatchDueReminders(): Promise<any> {
  if (process.env.SMS_SENDING_ENABLED === 'false') return {success:true,skipped:true,reason:'sending_disabled'};
  if (isDispatchingDueReminders) return {success:true,skipped:true,reason:'dispatch_in_progress'};
  if (Date.now() < firestoreQuotaBackoffUntil) return {success:false,skipped:true,reason:'firestore_quota_backoff',retryAfter:new Date(firestoreQuotaBackoffUntil).toISOString()};
  isDispatchingDueReminders = true;
  try {
    const result = await reminderScheduler.run({limit:20,budgetMs:45_000});
    if (result.results.some(x=>x.quotaExceeded)) noteFirestoreQuota({code:8,message:'Firestore quota exceeded'},'SMS scheduler');
    return result;
  } catch (err:any) {
    const quotaExceeded = noteFirestoreQuota(err,'SMS scheduler');
    console.error('[SMS Scheduler]',err?.message || err);
    return {success:false,quotaExceeded,error:err?.message,checkedAt:new Date().toISOString()};
  } finally { isDispatchingDueReminders = false; }
}

async function initSmsEngine() {
  if (smsEngineInitialized) return;
  smsEngineInitialized = true;
  let followUp: ReturnType<typeof setTimeout> | undefined;
  const tick = async () => {
    const result = await checkAndDispatchDueReminders();
    await checkPendingSmsDeliveries();
    if (result.pending && !followUp) {
      followUp = setTimeout(()=>{followUp=undefined;void tick();},1000);
      followUp.unref?.();
    }
  };
  console.log(`[SMS Engine] durable scheduler active; interval=${SMS_SCHEDULER_INTERVAL_MS}ms`);
  const initial = setTimeout(()=>void tick(),15_000); initial.unref?.();
  const interval = setInterval(()=>void tick(),SMS_SCHEDULER_INTERVAL_MS); interval.unref?.();
}

// ----------------------------------------------------
// 📡 REST API ENDPOINTS
// ----------------------------------------------------

// Authenticated manual trigger for Super Admin users.
app.all(['/api/sms/check-due', '/api/reminders/heartbeat'], requireSuperAdmin, async (_req: Request, res: Response) => {
  try {
    const result = await checkAndDispatchDueReminders();
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});

// Operational status without phone numbers, message bodies, or credentials.
app.get('/api/super-admin/sms-scheduler', requireSuperAdmin, async (_req,res,next)=>{
  try {
    const [control,attention,deliveryAttention]=await Promise.all([
      db.doc('sms_scheduler_control/discovery').get(),
      db.collection(SCHEDULE_COLLECTION).where('attention','==',true).limit(50).get(),
      db.collection(DELIVERY_JOBS).where('attention','==',true).limit(50).get()
    ]);
    res.json({success:true,discovery:control.data() || null,deliveryAttention:deliveryAttention.docs.map(d=>{const j=d.data();return {tenantId:j.tenantId,provider:j.provider,status:j.delivery?.status,reason:j.attentionReason,lastCheckedAt:j.lastCheckedAt};}),attention:attention.docs.map(d=>{
      const s=d.data();return {tenantId:s.tenantId,type:s.type,nextRunAt:s.nextRunAt,lastRun:s.lastRun,lastAttention:s.lastAttention || null};
    })});
  }catch(err){next(err);}
});

// Secure machine-to-machine heartbeat for cron-job.org. One Cron serves ALL tenants.
app.all('/api/cron/heartbeat', requireCronSecret, async (_req: Request, res: Response) => {
  try {
    const result = await checkAndDispatchDueReminders();
    const delivery=await checkPendingSmsDeliveries();
    return res.status(200).json({ success: result?.success !== false, cron: true, scheduler: result, delivery, checkedAt: new Date().toISOString() });
  } catch (err: any) {
    console.error('[Cron] heartbeat failed:', err?.message || err);
    return res.status(500).json({ success: false, cron: true, error: err?.message || 'Cron heartbeat failed' });
  }
});

// 1. Get SMS settings
app.get(['/api/sms/settings', '/api/whatsapp/settings'],requireAdmin,async(req,res,next)=>{
  try { res.json({success:true,settings:await getTenantSmsSettings(req.tenantId!)}); } catch(err){next(err);}
});

app.get('/api/whatsapp/diagnose',requireAdmin,async(req,res,next)=>{
  try {
    const tenantId=req.tenantId!, config=(await getDoc(doc(db,'tenants',tenantId,'private_settings','sms_provider'))).data() || {};
    const shared=sharedSmsProviderAllowed(tenantId);
    const from=config.telnyxFromNumber || config.telnyxFrom || (shared ? process.env.TELNYX_FROM_NUMBER || process.env.TELNYX_FROM : '') || '';
    const hasCredentials=!!(config.telnyxApiKey || (shared && process.env.TELNYX_API_KEY));
    const hasProfile=!!(config.telnyxProfileId || (shared && process.env.TELNYX_PROFILE_ID));
    res.json({success:true,tenantId,telnyx:{hasCredentials:hasCredentials && hasProfile && !!from,fromNumber:from,errorSummary:hasCredentials && hasProfile && from?'':'חסרות הגדרות ספק בשרת'},settings:await getTenantSmsSettings(tenantId)});
  }catch(err){next(err);}
});

// 2. Save SMS settings & reschedule immediately
app.post(['/api/sms/settings', '/api/whatsapp/sync-settings'], requireAdmin, async (req,res,next)=>{
  try {
    const raw=req.body?.settings;
    if(!raw || typeof raw!=='object' || Array.isArray(raw)) return res.status(400).json({success:false,error:'Expected settings'});
    const tenantId=req.tenantId!;
    const current=await getTenantSmsSettings(tenantId);
    const settings={...current,...publicSettings(raw),provider:'telnyx'};
    for(const k of ['morningReminderTime','eveningReminderTime']) if(!validTime(settings[k])) return res.status(400).json({success:false,error:'Invalid reminder time'});
    for(const k of ['enabled','autoSendEnabled','notifyCustomerToday','notifyCustomer1DayBefore']) if(typeof settings[k]!=='boolean') return res.status(400).json({success:false,error:'Invalid reminder flag'});
    const morning=raw.morningTemplate || raw.customerTodayTemplate || current.morningTemplate;
    const evening=raw.eveningTemplate || raw.customer1DayTemplate || current.eveningTemplate;
    Object.assign(settings,{morningTemplate:morning,customerTodayTemplate:morning,eveningTemplate:evening,customer1DayTemplate:evening});
    const providerFields=['telnyxApiKey','telnyxFromNumber','telnyxFrom','telnyxProfileId'];
    const provider=Object.fromEntries(providerFields.filter(k=>typeof raw[k]==='string' && raw[k].trim()).map(k=>[k,raw[k].trim()]));
    for(const k of providerFields) delete settings[k];
    if(Object.keys(provider).length && (req as any).adminPayload.role!=='super_admin') return res.status(403).json({success:false,error:'Only Super Admin may configure SMS credentials'});
    await db.runTransaction(async tx=>{
      const tenant=await tx.get(getTenantDoc(tenantId));
      const refs=(['today','1day'] as const).map(type=>doc(db,SCHEDULE_COLLECTION,scheduleId(tenantId,type)));
      const snapshots=await Promise.all(refs.map(ref=>tx.get(ref)));
      tx.set(getTenantSettingsDoc(tenantId,'sms_reminders'),settings);
      if(Object.keys(provider).length) tx.set(doc(db,'tenants',tenantId,'private_settings','sms_provider'),provider,{merge:true});
      refs.forEach((ref,index)=>{
        const patch=schedulePatch(tenantId,index===0?'today':'1day',settings,['active','trial'].includes(tenant.data()?.status),snapshots[index].data(),Date.now());
        if(patch) tx.set(ref,patch,{merge:true});
      });
    });
    smsProviderCache.delete(tenantId);
    res.json({success:true,settings});
  }catch(err){next(err);}
});

// 3. Batch Send Trigger (Today or Tomorrow)
app.post(['/api/sms/send-batch', '/api/whatsapp/trigger-morning', '/api/whatsapp/test-today-morning'], requireAdmin, async (req: Request, res: Response) => {
  if (process.env.SMS_SENDING_ENABLED === 'false') return res.status(503).json({success:false,error:'שליחת SMS מושבתת זמנית לצורך תחזוקה'});
  const reqType = req.body?.type || (req.path.includes('morning') || req.path.includes('today') ? 'today' : '1day');
  const { dateIso, tomorrowIso } = getIsraelTime();
  const targetDate = reqType === 'today' ? dateIso : tomorrowIso;

  if(!['today','1day'].includes(reqType)) return res.status(400).json({success:false,error:'Invalid reminder type'});
  try {return res.json(await sendRemindersForDate(targetDate, reqType, req.tenantId!));}catch(err:any){return res.status(500).json({success:false,error:'Reminder dispatch failed'});}
});

app.post(['/api/whatsapp/trigger-evening', '/api/whatsapp/test-1day-evening'], requireAdmin, async (req: Request, res: Response) => {
  if (process.env.SMS_SENDING_ENABLED === 'false') return res.status(503).json({success:false,error:'שליחת SMS מושבתת זמנית לצורך תחזוקה'});
  const { tomorrowIso } = getIsraelTime();
  try {return res.json(await sendRemindersForDate(tomorrowIso,'1day',req.tenantId!));}catch(err:any){return res.status(500).json({success:false,error:'Reminder dispatch failed'});}
});

// 4. Send Single SMS
app.post(['/api/sms/send-single', '/api/whatsapp/send'], requireAdmin, async (req: Request, res: Response) => {
  if (process.env.SMS_SENDING_ENABLED === 'false') return res.status(503).json({success:false,error:'שליחת SMS מושבתת זמנית לצורך תחזוקה'});
  try {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isDispatchRateLimited(clientIp)) {
      return res.status(429).json({ success: false, error: 'קצב הבקשות מהיר מדי. נא להמתין רגע.' });
    }

    const { phone, message, customerName, reminderType } = req.body;
    if (!phoneDigits(phone) || typeof message !== 'string' || !message.trim() || message.length>1600) {
      return res.status(400).json({ success: false, error: 'Phone and message are required' });
    }

    const tenantId = req.tenantId!;
    const currentTenant=await activeTenant(tenantId);
    const type=req.body.reminderType;
    const appointmentId=req.body.appointmentId || req.body.appointment?.id;
    const manualOperation = !type || ['manual','manual_single','test'].includes(type);
    if (manualOperation && req.body.requestId !== undefined && !validId(req.body.requestId)) return res.status(400).json({success:false,error:'מזהה שליחה לא תקין'});
    let lockKey = manualSmsLockKey(phone,message,getIsraelDateString(),manualOperation ? req.body.requestId : undefined);
    let legacyKeys:string[]=[];
    if(['booking','2hours'].includes(type) && validId(String(appointmentId||''))) lockKey=type+'_'+hash(JSON.stringify([String(appointmentId),phoneDigits(phone)]));
    if(['today','1day'].includes(type)) {
      if(!validId(String(appointmentId || ''))) return res.status(400).json({success:false,error:'Appointment ID required'});
      const appt=await getDoc(getTenantAppointmentDoc(tenantId,String(appointmentId)));
      if(!appt.exists || normalizeAppointment(appt.data()||{}).status!=='active' || (appt.data()?.calendarGeneration||'initial')!==((await activeTenant(tenantId))?.calendarGeneration||'initial') || phoneDigits(appt.data()?.customer_phone)!==phoneDigits(phone)) return res.status(400).json({success:false,error:'Appointment/recipient mismatch'});
      lockKey=reminderKey(type,phone,appt.data()?.appointment_date);
      const peers=await getTenantAppointmentsRef(tenantId).where('appointment_date','==',appt.data()?.appointment_date).get();
      legacyKeys=peers.docs.filter((d:any)=>phoneDigits(d.data().customer_phone)===phoneDigits(phone)).map((d:any)=>`${type==='today'?'morning':'evening'}_${d.id}_${appt.data()?.appointment_date}`);
    }
    if(!await tryClaimReminderLock(lockKey,tenantId,legacyKeys)) return res.status(409).json({success:false,error:'הודעה זו כבר נשלחה או ממתינה לבדיקת תוצאה'});
    const resSend = await sendSmsViaProvider(phone, message, tenantId);
    if(resSend.success) await markReminderLockSuccess(lockKey,tenantId,resSend);
    else await retainReminderFailure(lockKey,tenantId,resSend);

    const logEntry: SmsLogEntry = {
      id: randomUUID(),
      recipientName: customerName || 'לקוח/ה',
      recipientPhone: phone,
      messageText: message,
      channel: 'sms',
      status: resSend.data?.status || (resSend.uncertain ? 'unknown' : 'failed'),
      provider: resSend.data?.provider, providerMessageId: resSend.data?.id, providerStatus: resSend.data?.providerStatus, reminderLockKey: lockKey,
      reminderType: reminderType || 'manual_single',
      sentAt: new Date().toISOString(),
      errorMessage: resSend.error || resSend.data?.errorMessage || null,
    };
    await recordLogEntry(logEntry, tenantId);

    if (!resSend.success) {
      return res.status(400).json(resSend);
    }

    return res.json(resSend);
  } catch (err: any) {
    console.error('[SMS Endpoint] ❌ שגיאה בשליחת SMS בודד:', err?.message);
    return res.status(500).json({ success: false, error: err?.message || 'שגיאה פנימית בשליחת SMS' });
  }
});

// 5. Test SMS to Admin
app.post('/api/sms/test', requireAdmin, async (req: Request, res: Response) => {
  if (process.env.SMS_SENDING_ENABLED === 'false') return res.status(503).json({success:false,error:'שליחת SMS מושבתת זמנית לצורך תחזוקה'});
  try {
    if(isDispatchRateLimited((req as any).adminPayload.uid)) return res.status(429).json({success:false,error:'Rate limit'});
    const { phone, message } = req.body;
    if (!phoneDigits(phone) || typeof message !== 'string' || !message.trim() || message.length>1600) {
      return res.status(400).json({ success: false, error: 'נא להזין טלפון והודעה' });
    }

    const tenantId = req.tenantId!;
    const currentTenant=await activeTenant(tenantId);
    const type=req.body.reminderType;
    const appointmentId=req.body.appointmentId || req.body.appointment?.id;
    const manualOperation = !type || ['manual','manual_single','test'].includes(type);
    if (manualOperation && req.body.requestId !== undefined && !validId(req.body.requestId)) return res.status(400).json({success:false,error:'מזהה שליחה לא תקין'});
    let lockKey = manualSmsLockKey(phone,message,getIsraelDateString(),manualOperation ? req.body.requestId : undefined);
    let legacyKeys:string[]=[];
    if(['booking','2hours'].includes(type) && validId(String(appointmentId||''))) lockKey=type+'_'+hash(JSON.stringify([String(appointmentId),phoneDigits(phone)]));
    if(['today','1day'].includes(type)) {
      if(!validId(String(appointmentId || ''))) return res.status(400).json({success:false,error:'Appointment ID required'});
      const appt=await getDoc(getTenantAppointmentDoc(tenantId,String(appointmentId)));
      if(!appt.exists || normalizeAppointment(appt.data()||{}).status!=='active' || (appt.data()?.calendarGeneration||'initial')!==((await activeTenant(tenantId))?.calendarGeneration||'initial') || phoneDigits(appt.data()?.customer_phone)!==phoneDigits(phone)) return res.status(400).json({success:false,error:'Appointment/recipient mismatch'});
      lockKey=reminderKey(type,phone,appt.data()?.appointment_date);
      const peers=await getTenantAppointmentsRef(tenantId).where('appointment_date','==',appt.data()?.appointment_date).get();
      legacyKeys=peers.docs.filter((d:any)=>phoneDigits(d.data().customer_phone)===phoneDigits(phone)).map((d:any)=>`${type==='today'?'morning':'evening'}_${d.id}_${appt.data()?.appointment_date}`);
    }
    if(!await tryClaimReminderLock(lockKey,tenantId,legacyKeys)) return res.status(409).json({success:false,error:'הודעה זו כבר נשלחה או ממתינה לבדיקת תוצאה'});
    const resSend = await sendSmsViaProvider(phone, message, tenantId);
    if(resSend.success) await markReminderLockSuccess(lockKey,tenantId,resSend);
    else await retainReminderFailure(lockKey,tenantId,resSend);

    const logEntry: SmsLogEntry = {
      id: randomUUID(),
      recipientName: 'בדיקת מנהלת',
      recipientPhone: phone,
      messageText: message,
      channel: 'sms',
      status: resSend.data?.status || (resSend.uncertain ? 'unknown' : 'failed'),
      provider: resSend.data?.provider, providerMessageId: resSend.data?.id, providerStatus: resSend.data?.providerStatus, reminderLockKey: lockKey,
      reminderType: 'test',
      sentAt: new Date().toISOString(),
      errorMessage: resSend.error || resSend.data?.errorMessage || null,
    };
    await recordLogEntry(logEntry, tenantId);

    if (!resSend.success) {
      return res.status(400).json(resSend);
    }

    return res.json(resSend);
  } catch (err: any) {
    console.error('[SMS Endpoint] ❌ שגיאה בשליחת SMS בדיקה:', err?.message);
    return res.status(500).json({ success: false, error: err?.message || 'שגיאה פנימית בשליחת SMS בדיקה' });
  }
});

// 6. Get Recent Logs
app.get('/api/sms/logs', requireAdmin, async (req,res,next)=>{
  try {const snap=await collection(db,'tenants',req.tenantId!,'sms_logs').orderBy('sentAt','desc').limit(100).get(); res.json({success:true,logs:snap.docs.map((d:any)=>d.data())});}catch(err){next(err);}
});

// Manual checks share durable delivery state with the bounded background worker.
const deliveryChecksInFlight = new Set<string>();
app.post('/api/sms/logs/:logId/check-delivery', requireAdmin, async (req,res) => {
  const tenantId=req.tenantId!;
  const logId=String(req.params.logId);
  if (!validId(logId)) return res.status(400).json({success:false,error:'מזהה רישום לא תקין'});
  const requestKey=tenantId+':'+logId;
  if (deliveryChecksInFlight.has(requestKey)) return res.status(429).json({success:false,error:'בדיקה של הודעה זו כבר מתבצעת'});
  if (isDispatchRateLimited('delivery:'+(req as any).adminPayload.uid)) return res.status(429).json({success:false,error:'נא להמתין לפני בדיקה נוספת'});
  deliveryChecksInFlight.add(requestKey);
  try {
    const ref=doc(db,'tenants',tenantId,'sms_logs',logId);
    const snapshot=await getDoc(ref);
    if (!snapshot.exists) return res.status(404).json({success:false,error:'ההודעה לא נמצאה ביומן העסק'});
    const log=snapshot.data()!;
    if (log.deliveryCheckedAt && Date.now()-Date.parse(log.deliveryCheckedAt)<10_000) return res.json({success:true,log:{...log,id:logId},cached:true});
    let messageId=log.providerMessageId;
    let providerId=log.provider;
    const key=legacyLogLockKey(log);
    if (!messageId && key) {
      const lock=await getDoc(doc(db,'tenants',tenantId,'reminder_locks',key));
      messageId=lock.data()?.providerMessageId;
      providerId=lock.data()?.provider || providerId;
    }
    if (!messageId) return res.status(409).json({success:false,error:'לא נשמר מזהה ספק להודעה זו ולא ניתן לשחזרו. אין אישור מסירה; בדיקה זו לא שלחה הודעה חדשה'});
    providerId=providerId || 'telnyx'; // All pre-V41 messages were Telnyx.
    const provider=await getSmsProvider(tenantId,providerId);
    const delivery=await provider.lookup(messageId,log.recipientPhone);
    const update={...delivery,provider:providerId,providerMessageId:messageId,deliveryCheckedAt:new Date().toISOString()};
    const saved=key ? await deliveryTracker.recordResult(tenantId,key,messageId,providerId,delivery,logId) : await db.runTransaction(async tx=>{
      const latest=await tx.get(ref);
      if(!latest.exists) throw new Error('Log removed during check');
      const merged=mergeDeliveryResult(latest.data(),update);
      tx.update(ref,merged);return {...latest.data(),...merged,id:logId};
    });
    return res.json({success:true,log:saved});
  } catch (error) {
    const known=error instanceof SmsProviderError;
    return res.status(known?error.statusCode:500).json({success:false,error:known?error.message:'בדיקת המסירה לא הושלמה. הסטטוס הקודם נשמר; לא נשלחה הודעה חדשה'});
  } finally { deliveryChecksInFlight.delete(requestKey); }
});

// 7. Multi-Tenant List


const PRIMARY_TENANT_ID = 'alex_beauty';
const PRIMARY_TENANT_PROFILE = {
  id: PRIMARY_TENANT_ID,
  tenantSlug: PRIMARY_TENANT_ID,
  name: 'Alex טיפוח ויופי',
  tagline: 'מניקור מקצועי ולק ג׳ל',
  ownerName: 'אלכסנדרה ביטון',
  phone: '054-6307114',
  email: 'alex@beauty.co.il',
  address: 'הנרי קנדל 12',
  city: 'באר שבע',
  primaryColor: '#9333ea',
  secondaryColor: '#c4b5fd',
  status: 'active',
  plan: 'pro',
  createdAt: '2024-01-15',
  isPrimary: true,
};

const PRIMARY_MIGRATION_MARKER_ID = 'alex_primary_tenant_v18';
async function ensurePrimaryTenant(options: { force?: boolean } = {}): Promise<{ skipped: boolean; migrated: boolean }> {
  const markerRef = doc(db, 'system_migrations', PRIMARY_MIGRATION_MARKER_ID);
  const [markerBefore, primaryBefore] = await Promise.all([
    getDoc(markerRef),
    getDoc(getTenantDoc(PRIMARY_TENANT_ID)),
  ]);

  if (!options.force && markerBefore.exists && markerBefore.data()?.status === 'completed' && primaryBefore.exists) {
    return { skipped: true, migrated: false };
  }

  if (markerBefore.data()?.permanentlyDeleted) return { skipped: true, migrated: false };

  // Per-document migration receipts survive cancellation/deletion and interrupted runs.
  const previousImport = !!primaryBefore.data()?.migratedAt;
  const migrate = async (sourceCollection:string,targetCollection:string,transform=(x:any)=>x) => {
    const snap=await collection(db,sourceCollection).get();
    for(const item of snap.docs) {
      const target=doc(db,'tenants',PRIMARY_TENANT_ID,targetCollection,item.id);
      const receipt=doc(db,'migration_receipts',hash(sourceCollection+'/'+item.id));
      if(sourceCollection==='appointments' && previousImport && process.env.IMPORT_MISSING_LEGACY_APPOINTMENTS!=='true' && !(await getDoc(target)).exists) {
        console.warn('[Migration] Missing previously imported appointment retained only in legacy source:',item.id);
        continue;
      }
      await copyOnce(db,item.data(),target,receipt,transform);
    }
  };

  try { await getTenantDoc(PRIMARY_TENANT_ID).create(PRIMARY_TENANT_PROFILE); }
  catch(err:any){ if(err.code!==6 && err.code!=='already-exists') throw err; }

  const configRef=getTenantSettingsDoc(PRIMARY_TENANT_ID);
  const [services,schedule]=await Promise.all([getDoc(doc(db,'settings','services_config')),getDoc(doc(db,'settings','schedule_settings'))]);
  await db.runTransaction(async tx=>{
    const snap=await tx.get(configRef);
    const current=snap.data() || {};
    const patch:any={};
    if(!('services' in current)) patch.services=services.data()?.services || [{id:1,name:"לק ג׳ל",duration_minutes:90,price:150,category:'nails'}];
    if(!('scheduleSettings' in current)) patch.scheduleSettings=schedule.data() || {businessOpen:'09:20',businessClose:'20:30',fridayOpen:'09:20',fridayClose:'15:00',durationMinutes:90};
    if(Object.keys(patch).length) tx.set(configRef,patch,{merge:true});
  });

  await migrate('appointments','appointments',x=>({...x,tenantId:PRIMARY_TENANT_ID}));
  await migrate('customers','customers',x=>({...x,tenantId:PRIMARY_TENANT_ID}));
  await migrate('reminder_locks','reminder_locks');

  const legacyLogs=await collection(db,'sms_logs').get();
  for(const item of legacyLogs.docs) {
    const explicit=item.data().tenantId;
    const inferred=item.id.startsWith('sms_alex_beauty_')?PRIMARY_TENANT_ID:null;
    const targetTenant=validId(explicit)?explicit:inferred;
    if(!targetTenant) continue;
    await copyOnce(db,{...item.data(),tenantId:targetTenant},doc(db,'tenants',targetTenant,'sms_logs',item.id),doc(db,'migration_receipts',hash('sms_logs/'+item.id)));
  }

  const legacySms=await getDoc(doc(db,'settings','sms_reminders'));
  const oldSms=legacySms.exists ? legacySms : await getDoc(doc(db,'settings','reminders'));
  if(oldSms.exists) await copyOnce(db,oldSms.data(),getTenantSettingsDoc(PRIMARY_TENANT_ID,'sms_reminders'),doc(db,'migration_receipts','alex_sms_settings'),publicSettings);

  // Move provider secrets out of readable documents; clean old config copies atomically.
  const tenants=await collection(db,'tenants').get();
  for(const tenant of tenants.docs) {
    const smsRef=getTenantSettingsDoc(tenant.id,'sms_reminders'), cfgRef=getTenantSettingsDoc(tenant.id);
    const privateRef=doc(db,'tenants',tenant.id,'private_settings','sms_provider');
    await db.runTransaction(async tx=>{
      const [sms,cfg,priv]=await Promise.all([tx.get(smsRef),tx.get(cfgRef),tx.get(privateRef)]);
      const source={...(tenant.id===PRIMARY_TENANT_ID?oldSms.data():{}),...cfg.data(),...sms.data()};
      const secret=Object.fromEntries(['telnyxApiKey','telnyxFromNumber','telnyxFrom','telnyxProfileId'].filter(k=>source[k] && !priv.data()?.[k]).map(k=>[k,source[k]]));
      if(Object.keys(secret).length) tx.set(privateRef,secret,{merge:true});
      if(sms.exists) {const clean=publicSettings(sms.data()); for(const k of ['telnyxFromNumber','telnyxFrom','telnyxProfileId']) delete clean[k]; tx.set(smsRef,clean);}
      if(cfg.exists) {const clean=publicSettings(cfg.data()); if(clean.smsSettings) clean.smsSettings=publicSettings(clean.smsSettings); for(const k of ['telnyxFromNumber','telnyxFrom','telnyxProfileId']) delete clean[k]; tx.set(cfgRef,clean);}
    });
  }

  const now = new Date().toISOString();
  await Promise.all([
    setDoc(getTenantDoc(PRIMARY_TENANT_ID), { migratedAt: primaryBefore.data()?.migratedAt || now, migrationVersion: 18, updatedAt: now }, { merge: true }),
    setDoc(markerRef, { status: 'completed', version: 18, tenantId: PRIMARY_TENANT_ID, completedAt: now }, { merge: true }),
  ]);
  invalidateTenantCaches(PRIMARY_TENANT_ID);
  return { skipped: false, migrated: true };
}

app.get('/api/tenants', requireSuperAdmin, async (_req: Request, res: Response) => {
  try {
    if (superAdminTenantsCache && superAdminTenantsCache.expiresAt > Date.now()) {
      return res.json({ success: true, tenants: superAdminTenantsCache.tenants, cached: true });
    }
    if (firestoreQuotaBackoffActive()) {
      if (superAdminTenantsCache) {
        return res.json({ success: true, tenants: superAdminTenantsCache.tenants, cached: true, stale: true, warning: 'Firestore quota temporarily exhausted' });
      }
      throw quotaBackoffError('Super Admin tenant list');
    }
    const snap = await getDocs(collection(db, 'tenants'));
    const baseTenants = snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as any))
      .filter((t: any) => t.status !== 'deleted');
    const assignedIcons = await Promise.all(baseTenants.map((tenant: any) => tenant.status==='deleting'?Promise.resolve(tenant.adminIcon||''):ensureTenantAdminIcon(tenant.id)));
    baseTenants.forEach((tenant: any, index: number) => { tenant.adminIcon = assignedIcons[index]; });

    // Aggregation count avoids downloading every appointment/customer document.
    // Firestore bills aggregation by index work (minimum one read) instead of one
    // full document read per record, which is crucial on the free tier.
    const tenants = await Promise.all(baseTenants.map(async (tenant: any) => {
      try {
        const [appointmentsAgg, customersAgg] = await Promise.all([
          getTenantAppointmentsRef(tenant.id).count().get(),
          collection(db, 'tenants', tenant.id, 'customers').count().get(),
        ]);
        const { supportAccess: _supportAccess, ...tenantPublic } = tenant;
        return {
          ...tenantPublic,
          ...publicSupportAccess(tenant),
          totalAppointments: Number(appointmentsAgg.data().count || 0),
          totalCustomers: Number(customersAgg.data().count || 0),
          totalRevenue: Number(tenant.totalRevenue || 0),
        };
      } catch (countErr: any) {
        if (isFirestoreQuotaError(countErr)) throw countErr;
        console.warn(`[Tenants API] count warning for ${tenant.id}:`, countErr?.message || countErr);
        const { supportAccess: _supportAccess, ...tenantPublic } = tenant;
        return { ...tenantPublic, ...publicSupportAccess(tenant), totalRevenue: Number(tenant.totalRevenue || 0) };
      }
    }));
    superAdminTenantsCache = { expiresAt: Date.now() + SUPER_ADMIN_CACHE_TTL_MS, tenants };
    return res.json({ success: true, tenants });
  } catch (err: any) {
    const quotaExceeded = noteFirestoreQuota(err, 'Super Admin tenant list');
    console.error('[Tenants API] Failed:', err);
    if (quotaExceeded && superAdminTenantsCache) {
      return res.json({ success: true, tenants: superAdminTenantsCache.tenants, cached: true, stale: true, warning: 'Firestore quota temporarily exhausted' });
    }
    return res.status(quotaExceeded ? 503 : 500).json({ success: false, error: quotaExceeded ? 'Firestore quota temporarily exhausted; try again after reset' : (err?.message || 'Failed to load tenants') });
  }
});

// 8. Current Tenant Profile & Branding Endpoint (/api/tenant/current)
app.get('/api/tenant/current', async(req,res,next)=>{
  try {
    const tenantId=req.tenantId!;
    const profile=await activeTenant(tenantId);
    const config=await getDoc(getTenantSettingsDoc(tenantId));
    const tenant={
      id:tenantId,
      name:String(profile.name||''),
      appShortName:String(profile.appShortName||''),
      tagline:String(profile.tagline||''),
      ownerName:String(profile.ownerName||profile.name||''),
      phone:String(profile.phone||''),
      address:String(profile.address||''),
      city:String(profile.city||''),
      primaryColor:String(profile.primaryColor||'#9333ea'),
      secondaryColor:String(profile.secondaryColor||'#c4b5fd'),
      adminIcon:isBusinessAdminIconId(profile.adminIcon)?profile.adminIcon:null,
      coverImage:typeof profile.coverImage==='string'?profile.coverImage:'',
      status:profile.status,
      plan:profile.plan,
      customDomain:String(profile.customDomain||''),
      createdAt:profile.createdAt,
    };
    const rawConfig=config.data()||{};
    const services=Array.isArray(rawConfig.services)?rawConfig.services.map((service:any)=>({
      id:service.id,name:service.name,duration_minutes:service.duration_minutes,price:service.price,
      ...(service.category!==undefined?{category:service.category}:{}),
      ...(service.description!==undefined?{description:service.description}:{}),
    })):[];
    const rawSchedule=rawConfig.scheduleSettings||{};
    const scheduleSettings={businessOpen:rawSchedule.businessOpen||'',businessClose:rawSchedule.businessClose||'',fridayOpen:rawSchedule.fridayOpen||'',fridayClose:rawSchedule.fridayClose||'',durationMinutes:Number(rawSchedule.durationMinutes)||60};
    res.setHeader('Cache-Control','no-store');
    res.json({success:true,tenantId,tenant,config:{services,scheduleSettings}});
  }catch(err){next(err);}
});

function normalizedDomain(value:unknown) {
  const domain=String(value || '').trim().toLowerCase();
  if(domain && !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) throw new Error('Invalid custom domain');
  return domain;
}
async function saveTenant(tenantId:string,profile:any,config:any,create:boolean) {
  if(!validId(tenantId)) throw new Error('Invalid tenant ID');
  const domain=normalizedDomain(profile.customDomain);
  await db.runTransaction(async tx=>{
    const ref=getTenantDoc(tenantId), existing=await tx.get(ref);
    if(create && existing.exists) throw new Error('Tenant ID already exists');
    if(!create && !existing.exists) throw new Error('Tenant not found');
    if(existing.data()?.dataCleanupPending)throw new Error('יש להשלים את הניקוי לפני עריכת העסק');
    if(existing.data()?.status==='deleted') throw new Error('Deleted tenant ID cannot be reused');
    const previousAdminIcon = existing.data()?.adminIcon;
    const explicitlyNoIcon = profile.adminIcon === null;
    const requestedAdminIcon = isBusinessAdminIconId(profile.adminIcon) ? profile.adminIcon
      : (!explicitlyNoIcon && !create && isBusinessAdminIconId(previousAdminIcon) ? previousAdminIcon : '');
    const allocationStart = parseInt(hash(tenantId).slice(0, 8), 16) % BUSINESS_ADMIN_ICON_IDS.length;
    const candidates = explicitlyNoIcon ? [] : requestedAdminIcon
      ? [requestedAdminIcon]
      : [...BUSINESS_ADMIN_ICON_IDS.slice(allocationStart), ...BUSINESS_ADMIN_ICON_IDS.slice(0, allocationStart)];
    let selectedAdminIcon: string | null = explicitlyNoIcon ? null : '';
    for (const iconId of candidates) {
      const assignment = await tx.get(doc(db, 'tenantAdminIcons', iconId));
      if (assignment.exists && assignment.data()?.tenantId !== tenantId) {
        if (requestedAdminIcon) throw new Error('BUSINESS_ADMIN_ICON_TAKEN');
        continue;
      }
      selectedAdminIcon = iconId;
      break;
    }
    if (!explicitlyNoIcon && !selectedAdminIcon) throw new Error('BUSINESS_ADMIN_ICONS_EXHAUSTED');
    profile.adminIcon=selectedAdminIcon;
    const selectedIconRef = selectedAdminIcon ? doc(db, 'tenantAdminIcons', selectedAdminIcon) : null;
    const previousIconRef = isBusinessAdminIconId(previousAdminIcon) && previousAdminIcon !== selectedAdminIcon
      ? doc(db, 'tenantAdminIcons', previousAdminIcon) : null;
    const previousAssignment = previousIconRef ? await tx.get(previousIconRef) : null;
    const oldDomain=existing.data()?.customDomain;
    const mapping=domain?await tx.get(doc(db,'domains',domain)):null;
    const oldMapping=oldDomain && oldDomain!==domain?await tx.get(doc(db,'domains',oldDomain)):null;
    if(mapping?.exists && mapping.data()?.tenantId!==tenantId) throw new Error('Domain belongs to another tenant');
    const smsConfig=await tx.get(getTenantSettingsDoc(tenantId,'sms_reminders'));
    const scheduleRefs=(['today','1day'] as const).map(type=>doc(db,SCHEDULE_COLLECTION,scheduleId(tenantId,type)));
    const scheduleSnapshots=await Promise.all(scheduleRefs.map(r=>tx.get(r)));
    const smsSettings={...DEFAULT_SMS_SETTINGS,...publicSettings(smsConfig.data() || {}),...(smsConfig.exists?{}:{enabled:false,autoSendEnabled:false})};
    scheduleRefs.forEach((r,index)=>{
      const patch=schedulePatch(tenantId,index===0?'today':'1day',smsSettings,['active','trial'].includes(profile.status || existing.data()?.status),scheduleSnapshots[index].data(),Date.now());
      if(patch) tx.set(r,patch,{merge:true});
    });
    tx.set(ref,{...profile,adminIcon:selectedAdminIcon,customDomain:domain},{merge:!create});
    if(selectedIconRef) tx.set(selectedIconRef,{tenantId,updatedAt:new Date().toISOString()},{merge:true});
    if(previousIconRef && previousAssignment?.data()?.tenantId===tenantId) tx.delete(previousIconRef);
    tx.set(getTenantSettingsDoc(tenantId),config,{merge:!create});
    if(domain) tx.set(doc(db,'domains',domain),{tenantId,hostname:domain});
    if(oldMapping?.data()?.tenantId===tenantId) tx.delete(oldMapping.ref);
  });
  invalidateTenantCaches(tenantId);
  domainTenantCache.clear();
}

async function ensureTenantAdminIcon(tenantId:string):Promise<string> {
  const cached=tenantAdminIconCache.get(tenantId);
  if(cached && cached.expiresAt>Date.now()) return cached.iconId;
  const start = parseInt(hash(tenantId).slice(0, 8), 16) % BUSINESS_ADMIN_ICON_IDS.length;
  const iconId=await db.runTransaction(async tx => {
    const tenantRef = getTenantDoc(tenantId);
    const tenantSnap = await tx.get(tenantRef);
    if (!tenantSnap.exists || tenantSnap.data()?.status === 'deleted') throw new Error('Tenant not found');
    const currentIcon = tenantSnap.data()?.adminIcon;
    if (currentIcon === null) return '';
    if (isBusinessAdminIconId(currentIcon)) {
      const currentRef = doc(db, 'tenantAdminIcons', currentIcon);
      const currentAssignment = await tx.get(currentRef);
      if (!currentAssignment.exists || currentAssignment.data()?.tenantId === tenantId) {
        if (!currentAssignment.exists) tx.set(currentRef,{tenantId,updatedAt:new Date().toISOString()});
        return currentIcon;
      }
    }
    for (let offset = 0; offset < BUSINESS_ADMIN_ICON_IDS.length; offset++) {
      const iconId = BUSINESS_ADMIN_ICON_IDS[(start + offset) % BUSINESS_ADMIN_ICON_IDS.length];
      const assignmentRef = doc(db, 'tenantAdminIcons', iconId);
      const assignment = await tx.get(assignmentRef);
      if (assignment.exists && assignment.data()?.tenantId !== tenantId) continue;
      tx.set(tenantRef,{adminIcon:iconId,updatedAt:new Date().toISOString()},{merge:true});
      tx.set(assignmentRef,{tenantId,updatedAt:new Date().toISOString()},{merge:true});
      return iconId;
    }
    throw new Error('BUSINESS_ADMIN_ICONS_EXHAUSTED');
  });
  tenantAdminIconCache.set(tenantId,{iconId,expiresAt:Date.now()+5*60_000});
  return iconId;
}

// 9. Super Admin Tenant Onboarding & Domain Mapping Endpoint
app.post('/api/super-admin/tenants', requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const {
      tenantId: rawTenantId,
      name,
      phone,
      tagline,
      ownerName,
      city,
      address,
      primaryColor,
      secondaryColor,
      adminIcon: requestedAdminIcon,
      customDomain,
      coverImage,
      services,
      scheduleSettings,
      plan,
    } = req.body;

    const tenantId = String(rawTenantId || name || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .replace(/_+/g, '_') || `tenant_${Date.now()}`;

    const sanitizedName = String(name || '').trim();
    const sanitizedPhone = String(phone || '').trim();

    if (!sanitizedName || !sanitizedPhone) {
      return res.status(400).json({ success: false, error: 'Name and phone are required' });
    }

    const tenantProfile = {
      id: tenantId,
      name: sanitizedName,
      appShortName:shortBusinessName(req.body?.appShortName),
      tagline: String(tagline || '').trim(),
      ownerName: String(ownerName || sanitizedName).trim(),
      phone: sanitizedPhone,
      email: req.body?.email || `${tenantId}@beauty.co.il`,
      city: String(city || '').trim(),
      address: String(address || '').trim(),
      primaryColor: primaryColor || '#7c3aed',
      secondaryColor: secondaryColor || '#c4b5fd',
      adminIcon: req.body?.adminIcon === null ? null : isBusinessAdminIconId(requestedAdminIcon) ? requestedAdminIcon : '',
      customDomain: customDomain ? String(customDomain).trim().toLowerCase() : '',
      coverImage: String(coverImage || '').trim(),
      plan: plan || 'pro',
      status: 'active',
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString(),
    };

    const tenantConfig = {
      // New tenants start clean: never inherit Alex Beauty services or business hours.
      services: Array.isArray(services) ? services.filter((s: any) => String(s?.name || '').trim()) : [],
      scheduleSettings: scheduleSettings || {
        businessOpen: '',
        businessClose: '',
        fridayOpen: '',
        fridayClose: '',
        durationMinutes: 60,
      },
      updatedAt: new Date().toISOString(),
    };

    await saveTenant(tenantId,tenantProfile,tenantConfig,true);

    const publicBase = tenantProfile.customDomain ? 'https://' + tenantProfile.customDomain : '';
    const testUrl = publicBase ? publicBase + '/' : `/?tenant=${tenantId}`;
    const adminUrl = publicBase ? publicBase + '/admin' : `/admin?tenant=${tenantId}`;

    return res.json({
      success: true,
      tenantId,
      tenant: tenantProfile,
      config: tenantConfig,
      testUrl,
      adminUrl,
      message: `Tenant ${tenantId} registered successfully`,
    });
  } catch (err: any) {
    console.error('[Super Admin API] Error creating tenant:', err);
    return res.status(err?.message === 'BUSINESS_ADMIN_ICON_TAKEN' ? 409 : 500).json({ success: false, error: err?.message === 'BUSINESS_ADMIN_ICON_TAKEN' ? 'האייקון כבר הוקצה לעסק אחר. יש לבחור אייקון אחר.' : err?.message === 'BUSINESS_ADMIN_ICONS_EXHAUSTED' ? 'כל שילובי האייקונים בשימוש. יש להוסיף אפשרויות נוספות.' : err?.message });
  }
});

// 9.4 Super Admin: load one tenant for editing
app.get('/api/super-admin/tenants/:tenantId', requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const tenantId = String(req.params.tenantId || '').trim();
    if (!tenantId) return res.status(400).json({ success: false, error: 'Tenant ID is required' });
    const [tenantSnap, configSnap] = await Promise.all([
      getDoc(getTenantDoc(tenantId)),
      getDoc(getTenantSettingsDoc(tenantId, 'config')),
    ]);
    if (!tenantSnap.exists) return res.status(404).json({ success: false, error: 'Tenant not found' });
    const adminIcon = await ensureTenantAdminIcon(tenantId);
    const { supportAccess: _supportAccess, ...tenantData } = tenantSnap.data() || {};
    return res.json({
      success: true,
      tenant: { id: tenantSnap.id, ...tenantData, ...publicSupportAccess(tenantSnap.data()), adminIcon },
      config: configSnap.exists ? configSnap.data() : { services: [], scheduleSettings: {} },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});

function shortBusinessName(value:unknown){
 if(value===undefined||value===null)return '';
 if(typeof value!=='string'||Array.from(value.trim()).length>20)throw new Error('שם קצר לאייקון חייב להכיל עד 20 תווים');
 return value.trim();
}
// 9.45 Super Admin: update an existing tenant. Tenant ID stays immutable.
app.put('/api/super-admin/tenants/:tenantId', requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const tenantId = String(req.params.tenantId || '').trim();
    if (!tenantId) return res.status(400).json({ success: false, error: 'Tenant ID is required' });
    const existingSnap = await getDoc(getTenantDoc(tenantId));
    if (existingSnap.data()?.status==='deleting') return res.status(409).json({success:false,error:'העסק בתהליך מחיקה'});
    if (!existingSnap.exists) return res.status(404).json({ success: false, error: 'Tenant not found' });
    const existing: any = existingSnap.data();
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').trim();
    if (!name || !phone) return res.status(400).json({ success: false, error: 'Name and phone are required' });

    const customDomain = String(req.body?.customDomain || '').trim().toLowerCase();
    const tenantProfile = {
      name,
      appShortName:shortBusinessName(req.body?.appShortName ?? existing.appShortName),
      tagline: String(req.body?.tagline || '').trim(),
      ownerName: String(req.body?.ownerName || name).trim(),
      phone,
      email: String(req.body?.email || '').trim(),
      city: String(req.body?.city || '').trim(),
      address: String(req.body?.address || '').trim(),
      primaryColor: req.body?.primaryColor || existing.primaryColor || '#7c3aed',
      secondaryColor: req.body?.secondaryColor || existing.secondaryColor || '#c4b5fd',
      adminIcon: req.body?.adminIcon === null ? null : isBusinessAdminIconId(req.body?.adminIcon) ? req.body.adminIcon : '',
      customDomain,
      coverImage: String(req.body?.coverImage || '').trim(),
      plan: req.body?.plan || existing.plan || 'pro',
      updatedAt: new Date().toISOString(),
    };
    const tenantConfig = {
      services: Array.isArray(req.body?.services) ? req.body.services.filter((x: any) => String(x?.name || '').trim()) : [],
      scheduleSettings: req.body?.scheduleSettings || {},
      updatedAt: new Date().toISOString(),
    };

    await saveTenant(tenantId,tenantProfile,tenantConfig,false);

    return res.json({ success: true, tenantId, tenant: { id: tenantId, ...existing, ...tenantProfile }, config: tenantConfig,
      testUrl: customDomain ? 'https://' + customDomain + '/' : `/?tenant=${tenantId}`,
      adminUrl: customDomain ? 'https://' + customDomain + '/admin' : `/admin?tenant=${tenantId}` });
  } catch (err: any) {
    console.error('[Super Admin API] Error updating tenant:', err);
    return res.status(err?.message === 'BUSINESS_ADMIN_ICON_TAKEN' ? 409 : 500).json({ success: false, error: err?.message === 'BUSINESS_ADMIN_ICON_TAKEN' ? 'האייקון כבר הוקצה לעסק אחר. יש לבחור אייקון אחר.' : err?.message === 'BUSINESS_ADMIN_ICONS_EXHAUSTED' ? 'כל שילובי האייקונים בשימוש. יש להוסיף אפשרויות נוספות.' : err?.message });
  }
});

// Super Admin: create/replace the Firebase login for one business owner.
app.post('/api/super-admin/tenants/:tenantId/owner-account', requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const tenantId = String(req.params.tenantId || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const displayName = String(req.body?.displayName || '').trim();
    if (!tenantId || !email) return res.status(400).json({ success: false, error: 'חובה להזין עסק ואימייל' });
    if (password.length < 6) return res.status(400).json({ success: false, error: 'הסיסמה הזמנית חייבת להכיל לפחות 6 תווים' });
    const tenantSnap = await getDoc(getTenantDoc(tenantId));
    if (!tenantSnap.exists) return res.status(404).json({ success: false, error: 'העסק לא נמצא' });

    if(['deleted','deleting'].includes(tenantSnap.data()?.status)) return res.status(409).json({success:false,error:'Tenant is deleted'});
    if(tenantSnap.data()?.ownerAuthEmail && tenantSnap.data()?.ownerAuthEmail!==email) return res.status(409).json({success:false,error:'Use the existing owner email; reassignment requires an explicit migration'});
    let user;
    try { user = await getAuth().getUserByEmail(email); }
    catch(err:any) { if(err.code!=='auth/user-not-found') throw err; user = await getAuth().createUser({ email, password, displayName: displayName || undefined, emailVerified: false }); }
    if(user.customClaims?.role==='super_admin' || getSuperAdminEmails().includes(email) || (user.customClaims?.tenantId && user.customClaims.tenantId!==tenantId) || (tenantSnap.data()?.ownerAuthUid && tenantSnap.data()?.ownerAuthUid!==user.uid)) return res.status(409).json({success:false,error:'Account is already assigned; owner reassignment requires an explicit migration'});
    await db.runTransaction(async tx=>{
      const ownerRef=doc(db,'adminUsers',user.uid), tenantRef=getTenantDoc(tenantId);
      const [binding,current]=await Promise.all([tx.get(ownerRef),tx.get(tenantRef)]);
      if((binding.exists && binding.data()?.tenantId!==tenantId) || (current.data()?.ownerAuthUid && current.data()?.ownerAuthUid!==user.uid)) throw new Error('Account/tenant assignment conflict');
      tx.set(ownerRef,{uid:user.uid,email,role:'business_admin',tenantId,disabled:true},{merge:true});
      tx.update(tenantRef,{ownerAuthUid:user.uid,ownerAuthEmail:email});
    });
    if (user.email === email) {
      await getAuth().updateUser(user.uid, { password, displayName: displayName || user.displayName || undefined, disabled: false });
    }
    await getAuth().setCustomUserClaims(user.uid, { ...user.customClaims, role: 'business_admin', tenantId });
    await getAuth().revokeRefreshTokens(user.uid);
    await setDoc(doc(db, 'adminUsers', user.uid), {
      uid: user.uid, email, displayName, role: 'business_admin', tenantId, disabled: false, updatedAt: new Date().toISOString()
    }, { merge: true });
    await setDoc(getTenantDoc(tenantId), { ownerAuthUid: user.uid, ownerAuthEmail: email, updatedAt: new Date().toISOString() }, { merge: true });
    invalidateTenantCaches(tenantId);
    return res.json({ success: true, account: { uid: user.uid, email, role: 'business_admin', tenantId } });
  } catch (err: any) {
    console.error('[Owner account]', err);
    return res.status(500).json({ success: false, error: err?.message || 'שגיאה ביצירת חשבון בעל העסק' });
  }
});

app.post('/api/super-admin/tenants/:tenantId/owner-account/disable', requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const tenantId = String(req.params.tenantId || '').trim();
    const tenantSnap = await getDoc(getTenantDoc(tenantId));
    const uid = String(tenantSnap.data()?.ownerAuthUid || '');
    if (!uid) return res.status(404).json({ success: false, error: 'לא הוגדר חשבון בעלים לעסק' });
    const disabled = req.body?.disabled !== false;
    await getAuth().updateUser(uid, { disabled });
    if(disabled) await getAuth().revokeRefreshTokens(uid);
    await setDoc(doc(db, 'adminUsers', uid), { disabled, updatedAt: new Date().toISOString() }, { merge: true });
    return res.json({ success: true, disabled });
  } catch (err: any) { return res.status(500).json({ success: false, error: err?.message }); }
});

// V51: suspension must precede an export and permanent deletion.
app.delete('/api/super-admin/tenants/:tenantId',requireSuperAdmin,async(req,res)=>{
  const tenantId=req.params.tenantId;
  try {
    await recentPasswordAuth(req);
    if(req.body?.confirmation!==tenantId || req.body?.downloadConfirmed!==true)throw new Error('נדרש לאשר שמירת גיבוי ולהקליד את מזהה העסק');
    const ref=getTenantDoc(tenantId),tenant=await ref.get();
    if(!tenant.exists)return res.status(404).json({success:false,error:'העסק לא נמצא'});
    await db.runTransaction(async tx=>{
      const current=await tx.get(ref);
      if(current.data()?.dataCleanupPending)throw new Error('יש להשלים את ניקוי היומן והלקוחות לפני מחיקת העסק');
      if(current.data()?.status==='deleting')return; // Retry after an interrupted cleanup.
      const exportId=String(req.body?.exportId||'');
      if(!validId(exportId))throw new Error('יש להוריד גיבוי קודם');
      const exported=await tx.get(ref.collection('lifecycle_exports').doc(exportId));
      if(current.data()?.status!=='suspended'||exported.data()?.uid!==(req as any).adminPayload.uid||exported.data()?.stateUpdatedAt!==(current.data()?.updatedAt||null)||!exported.exists||!Number.isFinite(exported.data()?.createdAt)||exported.data()!.createdAt<Number(current.data()?.suspendedAt||0)||exported.data()!.createdAt<Date.now()-24*60*60_000)throw new Error('יש להשבית את העסק ולהוריד גיבוי לפני המחיקה');
      tx.update(ref,{status:'deleting'});
    });
    invalidateTenantCaches(tenantId);
    // Prevent primary-tenant bootstrap from recreating a deliberately removed business.
    if(tenantId===PRIMARY_TENANT_ID)await doc(db,'system_migrations',PRIMARY_MIGRATION_MARKER_ID).set({permanentlyDeleted:true},{merge:true});
    const uid=tenant.data()?.ownerAuthUid;
    if(uid){
      try {
        const user=await getAuth().getUser(uid),binding=await doc(db,'adminUsers',uid).get();
        if(!getSuperAdminEmails().includes(String(user.email||'').toLowerCase()) && binding.data()?.tenantId===tenantId){
          await getAuth().deleteUser(uid);await db.recursiveDelete(binding.ref);
        }
      }catch(err:any){if(err.code!=='auth/user-not-found')throw err;const binding=await doc(db,'adminUsers',uid).get();if(binding.data()?.tenantId===tenantId)await binding.ref.delete();}
    }
    for(const name of [SCHEDULE_COLLECTION,DELIVERY_JOBS,'domains','sms_logs','reminder_locks','super_admin_data_wipe_exports','adminUsers','tenantAdminIcons']) {
      const rows=await collection(db,name).where('tenantId','==',tenantId).get();
      for(const d of rows.docs)await db.recursiveDelete(d.ref);
    }
    for(const d of await legacyBusinessRows(tenantId)){
      await db.recursiveDelete(d.ref);
      await doc(db,'migration_receipts',hash(d.ref.path)).delete();
    }
    if(tenantId===PRIMARY_TENANT_ID)await doc(db,'migration_receipts','alex_sms_settings').delete();
    await writePrivacyAudit(privacyAuditEntry({type:'tenant_deleted',tenantId,actorUid:(req as any).adminPayload.uid,actorRole:'super_admin',mode:(req as any).privacyAccess?.mode||null}));
    await db.recursiveDelete(ref);
    invalidateTenantCaches(tenantId);domainTenantCache.clear();
    res.json({success:true});
  }catch(err:any){invalidateTenantCaches(tenantId);res.status(400).json({success:false,error:err.message||'המחיקה נכשלה; ניתן לנסות שוב'});}
});

// 10. Protected tenant admin data
app.get('/api/admin/tenant-data', requireAdmin, async (req: Request, res: Response) => {
  try {
    const tenantId = (req.query.tenant as string) || req.tenantId || 'alex_beauty';
    const isDev = process.env.NODE_ENV !== 'production';

    // Reuse the same short-lived cache as the main admin appointment feed.
    // Mutations invalidate it immediately, so this saves reads without hiding local changes.
    let tenantAppointments: any[] = [];
    try {
      tenantAppointments = await cachedAppointmentRows(tenantId, true);
    } catch(err) { throw err; }

    return res.json({
      success: true,
      tenantId,
      appointments: tenantAppointments,
      serverTime: getIsraelTime().timeStr,
      isDev,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});

// Compatibility endpoint: Firestore remains the sole appointment source.
app.post('/api/whatsapp/sync-appointments',requireAdmin,(_req,res)=>res.json({success:true,message:'Server reads confirmed appointments from Firestore'}));

// Backward-compatible registration endpoint for older cached clients.
// It uses the exact same tenant-scoped persistence and validation as the current route.
app.post('/api/register-webhook', registerCustomer);

// ----------------------------------------------------
// Vite & Static Asset Handling
// ----------------------------------------------------
app.get('/api/health',(_req,res)=>res.json({success:true,service:'alex-multi-tenant',version:APP_VERSION}));
app.use('/api',(_req,res)=>res.status(404).json({success:false,error:'API route not found'}));
app.use((err:any,_req:Request,res:Response,_next:NextFunction)=>{
  const quotaExceeded = noteFirestoreQuota(err, 'API request');
  console.error('[API]',err?.message || err);
  if (quotaExceeded) return res.status(503).json({success:false,error:'מכסת Firestore היומית נוצלה זמנית. השירות יישאר פעיל ויחזור לנתונים לאחר איפוס המכסה.'});
  res.status(err.status || 500).json({success:false,error:err.status===423?'העסק מושבת זמנית. ניתן להפעילו מחדש בסופר אדמין.':'הפעולה נכשלה. יש לנסות שוב או לפנות למנהלת.'});
});
let bootstrapRetryTimer: ReturnType<typeof setTimeout> | null = null;
async function runBootstrapMaintenance() {
  try {
    const result = await ensurePrimaryTenant();
    console.log(`[Tenant Bootstrap] ✅ ${PRIMARY_TENANT_ID} migration=${result.skipped ? 'already-complete' : 'completed'}`);
  } catch (bootstrapErr: any) {
    const quotaExceeded = noteFirestoreQuota(bootstrapErr, 'Tenant Bootstrap');
    if (quotaExceeded) {
      console.warn('[Tenant Bootstrap] ⚠️ deferred because Firestore daily quota is exhausted. HTTP server remains online; retry scheduled.');
      if (!bootstrapRetryTimer) {
        bootstrapRetryTimer = setTimeout(() => {
          bootstrapRetryTimer = null;
          void runBootstrapMaintenance();
        }, Math.max(FIRESTORE_QUOTA_BACKOFF_MS, 30 * 60_000));
        (bootstrapRetryTimer as any)?.unref?.();
      }
      return;
    }
    // A migration problem must be visible in logs, but it must not put Render in
    // a restart loop. Existing tenant data can still be served and repaired from
    // the protected migration endpoint after the underlying issue is resolved.
    console.error('[Tenant Bootstrap] ❌ maintenance failed (server kept online):', bootstrapErr?.message || bootstrapErr);
  }
}

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Catch-all route for React Router (handles /admin, /admin/dashboard, etc. on page refresh without 404)
    app.get('*', (req, res) => {
      const candidatePaths = [
        path.join(distPath, 'index.html'),
        path.join(__dirname, 'index.html'),
        path.join(__dirname, 'dist', 'index.html'),
        path.join(process.cwd(), 'index.html'),
      ];
      for (const p of candidatePaths) {
        if (fs.existsSync(p)) return res.sendFile(p);
      }
      return res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Bind the HTTP port first. Firestore quota exhaustion must never prevent
  // Render from seeing a healthy process and must never create a restart storm.
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Alex Beauty Server v${APP_VERSION} running on http://0.0.0.0:${PORT} [Israel Time: ${getIsraelTime().timeStr}]`);
    const timer = setTimeout(() => void runBootstrapMaintenance(), 1_000);
    (timer as any).unref?.();
    if (String(process.env.CRON_SECRET || '').trim().length >= 24) {
      console.log('[Cron] ✅ secure heartbeat endpoint enabled at /api/cron/heartbeat');
    } else {
      console.warn('[Cron] ⚠️ CRON_SECRET missing/too short; /api/cron/heartbeat will return 503');
    }
    if(process.env.SMS_SCHEDULER_ENABLED !== 'false') void initSmsEngine();
  });
}

if(process.env.NODE_ENV!=='test') startServer().catch(err=>{console.error('[Startup]',err?.message || err);process.exitCode=1;});
export { app, ensurePrimaryTenant, sendRemindersForDate, checkAndDispatchDueReminders, checkPendingSmsDeliveries, db };
