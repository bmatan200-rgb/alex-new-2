import test from 'node:test';
import assert from 'node:assert/strict';
import {
  supportApprovalState,
  clampApprovalHours,
  validateEmergencyReason,
  decideSuperAdminAccess,
  grantExpiry,
  maskPhone,
  anonymizedAppointmentPatch,
  anonymizeAuditSnapshot,
  isFutureActiveAppointment,
  retentionCutoffDate,
  privacyAuditEntry,
} from '../server/privacy';

const now = Date.parse('2030-01-01T10:00:00Z');
const approval = { approvedByUid: 'owner', approvedAt: '2030-01-01T09:00:00Z', expiresAt: '2030-01-02T09:00:00Z' };

test('support approval is active only until expiry or revocation', () => {
  assert.equal(supportApprovalState(approval, now).active, true);
  assert.equal(supportApprovalState(approval, Date.parse('2030-01-03T00:00:00Z')).active, false);
  assert.equal(supportApprovalState({ ...approval, revokedAt: '2030-01-01T09:30:00Z' }, now).active, false);
  assert.equal(supportApprovalState(null, now).active, false);
  assert.equal(clampApprovalHours(24), 24);
  assert.equal(clampApprovalHours(999), 72);
  assert.equal(clampApprovalHours(undefined), 24);
});

test('emergency access requires a written reason', () => {
  assert.throws(() => validateEmergencyReason(''), /סיבה/);
  assert.throws(() => validateEmergencyReason('קצר'), /סיבה/);
  assert.equal(validateEmergencyReason('  בעל העסק ביקש עזרה בטלפון  '), 'בעל העסק ביקש עזרה בטלפון');
});

test('super admin grant decision: approval, expiry, revocation, emergency', () => {
  const base = { uid: 'super', tenantId: 'biz', now };
  const approvalGrant = { uid: 'super', tenantId: 'biz', mode: 'approval' as const, expiresAt: '2030-01-01T12:00:00Z' };
  assert.equal(decideSuperAdminAccess({ ...base, grant: approvalGrant, approval }).allowed, true);
  // No grant at all.
  assert.equal(decideSuperAdminAccess({ ...base, grant: null, approval }).allowed, false);
  // Grant for another tenant or another user.
  assert.equal(decideSuperAdminAccess({ ...base, grant: { ...approvalGrant, tenantId: 'other' }, approval }).allowed, false);
  assert.equal(decideSuperAdminAccess({ ...base, grant: { ...approvalGrant, uid: 'someone' }, approval }).allowed, false);
  // Expired grant.
  assert.equal(decideSuperAdminAccess({ ...base, grant: { ...approvalGrant, expiresAt: '2030-01-01T09:00:00Z' }, approval }).allowed, false);
  // Owner revoked after the grant was issued: access dies immediately.
  assert.equal(decideSuperAdminAccess({ ...base, grant: approvalGrant, approval: { ...approval, revokedAt: '2030-01-01T09:45:00Z' } }).allowed, false);
  // Approval expired.
  assert.equal(decideSuperAdminAccess({ ...base, grant: approvalGrant, approval: { ...approval, expiresAt: '2030-01-01T09:30:00Z' } }).allowed, false);
  // Emergency needs a reason recorded on the grant.
  const emergency = { uid: 'super', tenantId: 'biz', mode: 'emergency' as const, reason: 'תקלה דחופה ביומן', expiresAt: '2030-01-01T12:00:00Z' };
  assert.deepEqual(decideSuperAdminAccess({ ...base, grant: emergency, approval: null }), { allowed: true, mode: 'emergency' });
  assert.equal(decideSuperAdminAccess({ ...base, grant: { ...emergency, reason: '' }, approval: null }).allowed, false);
});

test('grant expiry is capped by approval expiry', () => {
  assert.equal(grantExpiry('approval', approval, now), '2030-01-01T12:00:00.000Z');
  const shortApproval = { ...approval, expiresAt: '2030-01-01T10:30:00Z' };
  assert.equal(grantExpiry('approval', shortApproval, now), '2030-01-01T10:30:00.000Z');
  assert.equal(grantExpiry('emergency', null, now), '2030-01-01T12:00:00.000Z');
});

test('phone masking shows only last four digits', () => {
  assert.equal(maskPhone('0541234567'), '•••4567');
  assert.equal(maskPhone('+972541234567'), '•••4567');
  assert.equal(maskPhone(''), '');
});

test('anonymization strips identity but keeps business history', () => {
  const patch = anonymizedAppointmentPatch('2030-01-01T10:00:00Z');
  assert.equal(patch.customer_phone, '');
  assert.equal(patch.customer_phone_normalized, '');
  assert.equal(patch.notes, '');
  assert.equal(patch.accessTokenHash, null);
  const snapshot = anonymizeAuditSnapshot({ customer_name: 'מיכל', customer_phone: '0541234567', notes: 'רגיש', service_name: 'לק ג׳ל', price: 100 });
  assert.equal(snapshot.customer_phone, '');
  assert.equal(snapshot.notes, '');
  assert.equal(snapshot.service_name, 'לק ג׳ל');
  assert.equal(snapshot.price, 100);
  assert.ok(!JSON.stringify(snapshot).includes('מיכל'));
});

test('future active appointments are detected for cancellation on erasure', () => {
  const clock = { dateIso: '2030-01-01', timeStr: '10:00' };
  assert.equal(isFutureActiveAppointment({ status: 'active', appointment_date: '2030-01-02', start_time: '09:00' }, clock), true);
  assert.equal(isFutureActiveAppointment({ status: 'active', appointment_date: '2030-01-01', start_time: '11:00' }, clock), true);
  assert.equal(isFutureActiveAppointment({ status: 'active', appointment_date: '2030-01-01', start_time: '09:00' }, clock), false);
  assert.equal(isFutureActiveAppointment({ status: 'cancelled', appointment_date: '2030-01-02', start_time: '09:00' }, clock), false);
});

test('retention cutoff and audit entries never carry customer identity', () => {
  assert.equal(retentionCutoffDate(24, '2030-01-15'), '2028-01-15');
  assert.equal(retentionCutoffDate(999, '2030-01-15'), '2028-01-15');
  const entry = privacyAuditEntry({
    type: 'customer_erased', tenantId: 'biz', actorUid: 'owner', actorRole: 'business_admin',
    meta: { appointments: 3, customer_name: 'מיכל', phone: '0541234567', notes: 'x' },
  });
  assert.equal(entry.appointments, 3);
  assert.ok(!JSON.stringify(entry).includes('מיכל'));
  assert.ok(!JSON.stringify(entry).includes('0541234567'));
});
