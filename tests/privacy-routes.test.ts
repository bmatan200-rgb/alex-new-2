import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { createServer } from 'node:net';
import { getAuth } from 'firebase-admin/auth';
import { AppointmentMemory } from './helpers/appointmentMemory';

process.env.NODE_ENV = 'test';
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({
  project_id: 'gen-lang-client-0382531831',
  client_email: 'test@example.com',
  private_key: generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }),
});
const canBindLocalServer = await new Promise<boolean>((resolve) => {
  const probe = createServer();
  probe.once('error', () => resolve(false));
  probe.listen(0, '127.0.0.1', () => probe.close(() => resolve(true)));
});
const routeTest = canBindLocalServer ? test : test.skip;
const { app, db } = await import('../server');
const memory = new AppointmentMemory();
(db as any).doc = memory.doc;
(db as any).collection = memory.collection;
(db as any).runTransaction = memory.runTransaction;
(db as any).getAll = memory.getAll;
(db as any).batch = memory.batch.bind(memory);
(db as any).recursiveDelete = memory.recursiveDelete;
const auth = getAuth();
(auth as any).verifyIdToken = async (token: string) => {
  if (!['owner', 'owner2', 'super'].includes(token)) throw Error('bad token');
  return {
    uid: token,
    email: token === 'super' ? 'bmatan200@gmail.com' : `${token}@example.com`,
    auth_time: Math.floor(Date.now() / 1000),
    firebase: { sign_in_provider: 'password' },
  };
};
(auth as any).getUser = async (uid: string) => ({
  uid,
  email: uid === 'super' ? 'bmatan200@gmail.com' : `${uid}@example.com`,
  disabled: false,
  customClaims: uid === 'super'
    ? { role: 'super_admin' }
    : { role: 'business_admin', tenantId: uid === 'owner2' ? 'other_biz' : 'privacy_biz' },
});

let server: any;
let base: string;
const CUSTOMER_PHONE = '0541234567';

async function call(method: string, path: string, body: any, token: string, tenant = 'privacy_biz', grant = '') {
  const r = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-tenant-id': tenant,
      'x-operation-context': 'admin',
      authorization: 'Bearer ' + token,
      ...(grant ? { 'x-support-grant': grant } : {}),
    },
    ...(method === 'GET' ? {} : { body: JSON.stringify(body || {}) }),
  });
  return { http: r.status, ...(await r.json()) };
}
const api = (path: string, body: any, token: string, tenant?: string, grant?: string) =>
  call('POST', path, body, token, tenant, grant);

before(async () => {
  if (!canBindLocalServer) return;
  memory.put('tenants/privacy_biz', { status: 'active', name: 'Privacy Biz', ownerAuthUid: 'owner' });
  memory.put('tenants/other_biz', { status: 'active', name: 'Other Biz', ownerAuthUid: 'owner2' });
  memory.put('adminUsers/owner', { disabled: false, role: 'business_admin', tenantId: 'privacy_biz' });
  memory.put('adminUsers/owner2', { disabled: false, role: 'business_admin', tenantId: 'other_biz' });
  memory.put('tenants/privacy_biz/settings/config', {
    services: [{ id: 1, name: 'Service', duration_minutes: 60, price: 100 }],
    scheduleSettings: { businessOpen: '08:00', businessClose: '22:00' },
  });
  memory.put(`tenants/privacy_biz/customers/cust_${CUSTOMER_PHONE}`, {
    full_name: 'מיכל ישראלי', phone: CUSTOMER_PHONE, notes: 'רגיש', signatureDataUrl: 'data:image/png;base64,x',
  });
  const baseAppt = {
    customer_name: 'מיכל ישראלי', customer_phone: CUSTOMER_PHONE, customer_phone_normalized: '972541234567',
    notes: 'רגיש', service_id: 1, service_name: 'Service', start_time: '10:00', end_time: '11:00',
    status: 'active', accessTokenHash: 'hash',
  };
  memory.put('tenants/privacy_biz/appointments/future1', { ...baseAppt, appointment_date: '2099-01-01' });
  memory.put('tenants/privacy_biz/appointments/past1', { ...baseAppt, appointment_date: '2020-01-01', status: 'cancelled' });
  memory.put('tenants/privacy_biz/appointments/future1/audit/created', { type: 'created', at: '2029-01-01', after: baseAppt });
  memory.put('tenants/privacy_biz/sms_logs/log1', { recipientName: 'מיכל ישראלי', recipientPhone: CUSTOMER_PHONE, message: 'תזכורת למיכל' });
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  await db.terminate();
});

routeTest('super admin is blocked from customer data without approval or emergency', async () => {
  const customers = await call('GET', '/api/admin/customers?tenant=privacy_biz', null, 'super');
  assert.equal(customers.http, 403);
  assert.equal(customers.code, 'PRIVACY_ACCESS_REQUIRED');
  const businessExport = await api('/api/admin/business-export', {}, 'super');
  assert.equal(businessExport.http, 403);
  const tenantExport = await api('/api/super-admin/tenants/privacy_biz/export', {}, 'super');
  assert.equal(tenantExport.http, 403);
  const list = await api('/api/appointments/list', {}, 'super');
  assert.ok(list.appointments.every((a: any) => a.customer_name === 'תפוס' && !a.customer_phone));
  const csv = await call('GET', '/api/super-admin/customers/export.csv', null, 'super');
  assert.equal(csv.http, 410);
  assert.ok(!JSON.stringify(csv).includes(CUSTOMER_PHONE));
  // Owner still sees everything.
  const ownerList = await api('/api/appointments/list', {}, 'owner');
  assert.ok(ownerList.appointments.some((a: any) => a.customer_phone === CUSTOMER_PHONE));
});

routeTest('emergency access requires a reason and is audit-logged without customer identity', async () => {
  const noReason = await api('/api/super-admin/tenants/privacy_biz/support-access/enter', { mode: 'emergency', reason: '' }, 'super');
  assert.equal(noReason.success, false);
  const entered = await api('/api/super-admin/tenants/privacy_biz/support-access/enter', { mode: 'emergency', reason: 'בעל העסק ביקש עזרה בטלפון' }, 'super');
  assert.equal(entered.success, true);
  const customers = await call('GET', '/api/admin/customers?tenant=privacy_biz', null, 'super', 'privacy_biz', entered.grantId);
  assert.equal(customers.success, true);
  assert.ok(JSON.stringify(customers).includes(CUSTOMER_PHONE));
  const audit = await call('GET', '/api/admin/support-access', null, 'owner');
  const entry = audit.audit.find((e: any) => e.type === 'super_admin_access' && e.mode === 'emergency');
  assert.ok(entry);
  assert.equal(entry.reason, 'בעל העסק ביקש עזרה בטלפון');
  assert.ok(!JSON.stringify(audit.audit).includes(CUSTOMER_PHONE));
  assert.ok(!JSON.stringify(audit.audit).includes('מיכל'));
});

routeTest('owner approval grants access; revocation and expiry block it again', async () => {
  // No approval yet: approval-mode entry is refused, super cannot self-approve.
  const refused = await api('/api/super-admin/tenants/privacy_biz/support-access/enter', { mode: 'approval' }, 'super');
  assert.equal(refused.http, 403);
  const selfApprove = await api('/api/admin/support-access', { action: 'approve', hours: 24 }, 'super');
  assert.equal(selfApprove.http, 403);
  const approved = await api('/api/admin/support-access', { action: 'approve', hours: 24 }, 'owner');
  assert.equal(approved.success, true);
  assert.equal(approved.supportAccess.active, true);
  const entered = await api('/api/super-admin/tenants/privacy_biz/support-access/enter', { mode: 'approval' }, 'super');
  assert.equal(entered.success, true);
  const exported = await api('/api/admin/business-export', { period: 'year', year: 2099 }, 'super', 'privacy_biz', entered.grantId);
  assert.equal(exported.success, true);
  // Revoke: the same grant stops working immediately.
  const revoked = await api('/api/admin/support-access', { action: 'revoke' }, 'owner');
  assert.equal(revoked.supportAccess.active, false);
  const blocked = await call('GET', '/api/admin/customers?tenant=privacy_biz', null, 'super', 'privacy_biz', entered.grantId);
  assert.equal(blocked.http, 403);
  // Expired approval does not allow entry.
  memory.put('tenants/privacy_biz', {
    supportAccess: { approvedByUid: 'owner', approvedAt: '2020-01-01T00:00:00Z', expiresAt: '2020-01-02T00:00:00Z', revokedAt: null },
  }, true);
  const expired = await api('/api/super-admin/tenants/privacy_biz/support-access/enter', { mode: 'approval' }, 'super');
  assert.equal(expired.http, 403);
});

routeTest('owner erases own customer everywhere; other owner cannot', async () => {
  const otherOwner = await api(`/api/admin/customers/cust_${CUSTOMER_PHONE}/erase`, {}, 'owner2', 'privacy_biz');
  assert.equal(otherOwner.success, false);
  const erased = await api(`/api/admin/customers/cust_${CUSTOMER_PHONE}/erase`, {}, 'owner');
  assert.equal(erased.success, true);
  assert.equal(erased.futureCancelled, 1);
  assert.ok(erased.anonymizedAppointments >= 2);
  assert.ok(!memory.values.has(`tenants/privacy_biz/customers/cust_${CUSTOMER_PHONE}`));
  const future = memory.values.get('tenants/privacy_biz/appointments/future1');
  assert.equal(future.status, 'cancelled');
  assert.equal(future.customer_phone, '');
  assert.equal(future.notes, '');
  assert.notEqual(future.customer_name, 'מיכל ישראלי');
  const past = memory.values.get('tenants/privacy_biz/appointments/past1');
  assert.equal(past.customer_phone, '');
  const auditEvent = memory.values.get('tenants/privacy_biz/appointments/future1/audit/created');
  assert.ok(!JSON.stringify(auditEvent).includes('מיכל'));
  assert.ok(!JSON.stringify(auditEvent).includes(CUSTOMER_PHONE));
  assert.ok(!memory.values.has('tenants/privacy_biz/sms_logs/log1'));
  const audit = await call('GET', '/api/admin/support-access', null, 'owner');
  assert.ok(audit.audit.some((e: any) => e.type === 'customer_erased'));
  assert.ok(!JSON.stringify(audit.audit).includes(CUSTOMER_PHONE));
});

routeTest('retention anonymizes old appointments only with explicit confirmation', async () => {
  memory.put('tenants/privacy_biz/appointments/old1', {
    customer_name: 'לקוח ותיק', customer_phone: '0501112233', notes: 'x',
    appointment_date: '2019-05-01', start_time: '10:00', status: 'cancelled', service_name: 'Service',
  });
  const unconfirmed = await api('/api/admin/privacy/retention-anonymize', { months: 24 }, 'owner');
  assert.equal(unconfirmed.success, false);
  const done = await api('/api/admin/privacy/retention-anonymize', { months: 24, confirm: true }, 'owner');
  assert.equal(done.success, true);
  assert.ok(done.anonymizedAppointments >= 1);
  assert.equal(memory.values.get('tenants/privacy_biz/appointments/old1').customer_phone, '');
  // Super admin cannot run it without a grant.
  const blocked = await api('/api/admin/privacy/retention-anonymize', { months: 24, confirm: true }, 'super');
  assert.equal(blocked.http, 403);
});
