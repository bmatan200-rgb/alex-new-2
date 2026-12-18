// Privacy hardening (V58): pure decision helpers for Super Admin access to
// tenant customer data. Kept free of Firestore/Express so the rules are unit
// testable; server.ts wires them to storage and routes.
//
// Model: the business owner is the controller of their customers' names and
// phone numbers. The platform operator (Super Admin) sees aggregates only.
// Entering a business's customer data requires either an active support
// approval granted by the owner, or an emergency ("break-glass") access with
// a mandatory reason. Both are recorded in the privacy audit log.

export const SUPPORT_APPROVAL_DEFAULT_HOURS = 24;
export const SUPPORT_APPROVAL_MAX_HOURS = 72;
export const SUPPORT_GRANT_TTL_MS = 2 * 60 * 60_000;
export const EMERGENCY_REASON_MIN_LENGTH = 5;
export const EMERGENCY_REASON_MAX_LENGTH = 500;
export const ANONYMIZED_CUSTOMER_NAME = 'לקוח שנמחק';

export type SupportApproval = {
  approvedByUid?: string;
  approvedAt?: string;
  expiresAt?: string;
  revokedAt?: string;
};

export type SupportGrant = {
  uid?: string;
  tenantId?: string;
  mode?: 'approval' | 'emergency';
  reason?: string;
  createdAt?: string;
  expiresAt?: string;
};

export function clampApprovalHours(hours: unknown): number {
  const parsed = Number(hours);
  if (!Number.isFinite(parsed) || parsed <= 0) return SUPPORT_APPROVAL_DEFAULT_HOURS;
  return Math.min(SUPPORT_APPROVAL_MAX_HOURS, Math.max(1, Math.round(parsed)));
}

export function supportApprovalState(approval: SupportApproval | null | undefined, now = Date.now()) {
  const expiresAt = approval?.expiresAt || '';
  const expiresMs = Date.parse(expiresAt);
  const active = !!approval && !approval.revokedAt && Number.isFinite(expiresMs) && expiresMs > now;
  return {
    active,
    approvedAt: approval?.approvedAt || null,
    expiresAt: active ? expiresAt : null,
    revokedAt: approval?.revokedAt || null,
  };
}

export function validateEmergencyReason(reason: unknown): string {
  const text = typeof reason === 'string' ? reason.trim() : '';
  if (text.length < EMERGENCY_REASON_MIN_LENGTH) {
    throw new Error('גישת חירום מחייבת סיבה כתובה');
  }
  if (text.length > EMERGENCY_REASON_MAX_LENGTH) {
    throw new Error('סיבת גישת החירום ארוכה מדי');
  }
  return text;
}

/**
 * Decide whether a Super Admin grant authorizes access to one tenant's
 * customer data right now. An approval-mode grant dies the moment the
 * owner's approval expires or is revoked, even if the grant itself has not
 * reached its own expiry.
 */
export function decideSuperAdminAccess(input: {
  grant: SupportGrant | null | undefined;
  approval: SupportApproval | null | undefined;
  uid: string;
  tenantId: string;
  now?: number;
}): { allowed: boolean; mode: 'approval' | 'emergency' | null; error?: string } {
  const now = input.now ?? Date.now();
  const grant = input.grant;
  if (!grant || grant.uid !== input.uid || grant.tenantId !== input.tenantId) {
    return { allowed: false, mode: null, error: 'נדרש אישור גישת תמיכה מבעל העסק או גישת חירום עם סיבה' };
  }
  const grantExpires = Date.parse(grant.expiresAt || '');
  if (!Number.isFinite(grantExpires) || grantExpires <= now) {
    return { allowed: false, mode: null, error: 'גישת התמיכה פגה; יש להיכנס מחדש באישור בעל העסק או בגישת חירום' };
  }
  if (grant.mode === 'emergency') {
    if (!grant.reason || grant.reason.trim().length < EMERGENCY_REASON_MIN_LENGTH) {
      return { allowed: false, mode: null, error: 'גישת חירום מחייבת סיבה כתובה' };
    }
    return { allowed: true, mode: 'emergency' };
  }
  if (grant.mode === 'approval') {
    if (!supportApprovalState(input.approval, now).active) {
      return { allowed: false, mode: null, error: 'אישור גישת התמיכה של בעל העסק פג או בוטל' };
    }
    return { allowed: true, mode: 'approval' };
  }
  return { allowed: false, mode: null, error: 'נדרש אישור גישת תמיכה מבעל העסק או גישת חירום עם סיבה' };
}

export function grantExpiry(mode: 'approval' | 'emergency', approval: SupportApproval | null | undefined, now = Date.now()): string {
  const grantCap = now + SUPPORT_GRANT_TTL_MS;
  if (mode === 'approval') {
    const approvalExpires = Date.parse(approval?.expiresAt || '');
    if (Number.isFinite(approvalExpires)) return new Date(Math.min(grantCap, approvalExpires)).toISOString();
  }
  return new Date(grantCap).toISOString();
}

/** Mask a phone for aggregate/operator contexts: only the last 4 digits. */
export function maskPhone(phone: unknown): string {
  const digits = typeof phone === 'string' ? phone.replace(/\D/g, '') : '';
  if (digits.length < 4) return '';
  return `•••${digits.slice(-4)}`;
}

/**
 * Patch that strips identifying customer details from an appointment while
 * keeping the business history (service, date, price, status) intact.
 */
export function anonymizedAppointmentPatch(nowIso: string) {
  return {
    customer_name: ANONYMIZED_CUSTOMER_NAME,
    customer_phone: '',
    customer_phone_normalized: '',
    notes: '',
    accessTokenHash: null,
    anonymizedAt: nowIso,
    updatedAt: nowIso,
  };
}

/** Strip identifying fields from an appointment audit snapshot (before/after). */
export function anonymizeAuditSnapshot(snapshot: any) {
  if (!snapshot || typeof snapshot !== 'object') return snapshot;
  return {
    ...snapshot,
    customer_name: ANONYMIZED_CUSTOMER_NAME,
    customer_phone: '',
    notes: '',
  };
}

export function isFutureActiveAppointment(row: any, clock: { dateIso: string; timeStr: string }): boolean {
  if (!row || row.status !== 'active') return false;
  if (row.appointment_date > clock.dateIso) return true;
  return row.appointment_date === clock.dateIso && String(row.start_time || '') > clock.timeStr;
}

/** Cutoff date (YYYY-MM-DD) for retention: appointments before it are old. */
export function retentionCutoffDate(months: unknown, todayIso: string): string {
  const parsed = Number(months);
  const safeMonths = [6, 12, 24, 36, 60].includes(parsed) ? parsed : 24;
  const date = new Date(todayIso + 'T12:00:00Z');
  date.setUTCMonth(date.getUTCMonth() - safeMonths);
  return date.toISOString().slice(0, 10);
}

const AUDIT_FORBIDDEN_KEYS = /customer|phone|name|notes|signature/i;

/**
 * Build a privacy audit entry. Identifying customer details must never land
 * in the audit log itself, so forbidden keys are dropped defensively.
 */
export function privacyAuditEntry(input: {
  type: string;
  tenantId: string;
  actorUid: string;
  actorRole: 'super_admin' | 'business_admin';
  mode?: 'approval' | 'emergency' | null;
  reason?: string;
  at?: string;
  meta?: Record<string, unknown>;
}) {
  const meta: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input.meta || {})) {
    if (!AUDIT_FORBIDDEN_KEYS.test(key)) meta[key] = value;
  }
  return {
    type: input.type,
    tenantId: input.tenantId,
    actorUid: input.actorUid,
    actorRole: input.actorRole,
    mode: input.mode || null,
    reason: input.reason ? String(input.reason).slice(0, EMERGENCY_REASON_MAX_LENGTH) : '',
    at: input.at || new Date().toISOString(),
    ...meta,
  };
}
