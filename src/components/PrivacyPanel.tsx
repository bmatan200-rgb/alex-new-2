import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, ShieldOff, History, Loader2, Trash2, AlertTriangle } from 'lucide-react';
import { tenantApi } from '../lib/firebase';
import type { PrivacyAuditEntry } from '../types';

// V58 privacy panel for the business owner: grant/revoke temporary support
// access for the platform operator, see every access to this business, and
// anonymize old appointments. Customer details stay with the owner by default.

const AUDIT_LABELS: Record<string, string> = {
  support_approved: 'אושרה גישת תמיכה',
  support_revoked: 'בוטלה גישת תמיכה',
  super_admin_access: 'כניסת תמיכה לעסק',
  tenant_export: 'ייצוא נתוני עסק',
  calendar_export: 'ייצוא יומן',
  activity_clear: 'ניקוי פעילות עסק',
  customer_erased: 'מחיקת פרטי לקוח',
  retention_anonymize: 'אנונימיזציית תורים ישנים',
};

function formatWhen(iso?: string | null) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' });
}

interface PrivacyPanelProps {
  tenantId: string;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const PrivacyPanel: React.FC<PrivacyPanelProps> = ({ tenantId, onShowToast }) => {
  const [active, setActive] = useState(false);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [audit, setAudit] = useState<PrivacyAuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [retentionMonths, setRetentionMonths] = useState(24);
  const [confirmRetention, setConfirmRetention] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await tenantApi('/api/admin/support-access', undefined, tenantId);
      setActive(data.supportAccess?.active === true);
      setExpiresAt(data.supportAccess?.expiresAt || null);
      setAudit(Array.isArray(data.audit) ? data.audit : []);
    } catch {
      // Super Admin without a grant also lands here; the panel explains itself.
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => { void load(); }, [load]);

  const setApproval = async (action: 'approve' | 'revoke') => {
    setBusy(true);
    try {
      const data = await tenantApi('/api/admin/support-access', { action, hours: 24 }, tenantId);
      setActive(data.supportAccess?.active === true);
      setExpiresAt(data.supportAccess?.expiresAt || null);
      onShowToast(action === 'approve' ? 'גישת תמיכה אושרה ל-24 שעות' : 'גישת התמיכה בוטלה', 'success');
      await load();
    } catch (err: any) {
      onShowToast(err?.message || 'הפעולה נכשלה', 'error');
    } finally {
      setBusy(false);
    }
  };

  const runRetention = async () => {
    setBusy(true);
    try {
      const data = await tenantApi('/api/admin/privacy/retention-anonymize', { months: retentionMonths, confirm: true }, tenantId);
      onShowToast(`הושלם: פרטי ${data.anonymizedAppointments} תורים ישנים נמחקו`, 'success');
      setConfirmRetention(false);
      await load();
    } catch (err: any) {
      onShowToast(err?.message || 'האנונימיזציה נכשלה', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 flex items-center justify-center gap-2 text-slate-500 text-sm font-bold">
        <Loader2 className="w-5 h-5 animate-spin" /> טוען הגדרות פרטיות…
      </div>
    );
  }

  return (
    <div className="space-y-4" dir="rtl">
      <section className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <span className="p-2 bg-purple-100 text-purple-700 rounded-2xl"><ShieldCheck className="w-5 h-5" /></span>
          <h2 className="text-xl font-black text-slate-900">פרטיות וגישת תמיכה</h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          שמות ומספרי הטלפון של הלקוחות שלך גלויים בשגרה רק לך. מפעיל המערכת רואה רק נתונים
          מצטברים. אם צריך עזרה בתוך הלוח שלך, אפשר לאשר גישת תמיכה זמנית — כל כניסה כזו
          נרשמת ביומן למטה, ואפשר לבטל את האישור בכל רגע.
        </p>
        {active ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-bold text-emerald-900">
              גישת תמיכה פעילה עד {formatWhen(expiresAt)}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void setApproval('revoke')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-red-200 text-red-700 text-sm font-black flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <ShieldOff className="w-4 h-4" /> ביטול האישור עכשיו
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-bold text-slate-700">אין אישור גישת תמיכה פעיל</p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void setApproval('approve')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-black flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" /> אישור גישת תמיכה ל-24 שעות
            </button>
          </div>
        )}
      </section>

      <section className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <span className="p-2 bg-slate-100 text-slate-700 rounded-2xl"><History className="w-5 h-5" /></span>
          <h3 className="text-lg font-black text-slate-900">יומן גישות ופעולות פרטיות</h3>
        </div>
        {audit.length === 0 ? (
          <p className="text-sm text-slate-500">עדיין לא נרשמו גישות או פעולות פרטיות לעסק הזה.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {audit.map((entry) => (
              <li key={entry.id} className="py-2.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800">{AUDIT_LABELS[entry.type] || entry.type}</span>
                  <span className="text-xs text-slate-400">{formatWhen(entry.at)}</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {entry.actorRole === 'super_admin' ? 'מפעיל המערכת' : 'בעל העסק'}
                  {entry.mode === 'approval' ? ' · באישור גישת תמיכה' : entry.mode === 'emergency' ? ' · גישת חירום' : ''}
                  {entry.reason ? ` · סיבה: ${entry.reason}` : ''}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <span className="p-2 bg-amber-100 text-amber-700 rounded-2xl"><Trash2 className="w-5 h-5" /></span>
          <h3 className="text-lg font-black text-slate-900">מחיקת פרטי לקוחות מתורים ישנים</h3>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          מוחק שם, טלפון והערות מתורים ישנים מהתקופה שתבחר, ומשאיר את היסטוריית העסק
          (טיפול, תאריך ומחיר) בלי פרטים מזהים. אי אפשר לשחזר אחרי הביצוע.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm font-bold text-slate-700">
            תורים ישנים מ-
            <select
              value={retentionMonths}
              onChange={(e) => setRetentionMonths(Number(e.target.value))}
              className="mr-2 min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
              aria-label="תקופת שמירת תורים"
            >
              <option value={6}>6 חודשים</option>
              <option value={12}>שנה</option>
              <option value={24}>שנתיים</option>
              <option value={36}>3 שנים</option>
              <option value={60}>5 שנים</option>
            </select>
          </label>
          {!confirmRetention ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmRetention(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-black disabled:opacity-50 cursor-pointer"
            >
              מחיקת פרטים מתורים ישנים
            </button>
          ) : (
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-red-700 flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" /> בטוח? אי אפשר לשחזר.
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runRetention()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-black disabled:opacity-50 cursor-pointer"
              >
                כן, למחוק פרטים
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmRetention(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-black disabled:opacity-50 cursor-pointer"
              >
                ביטול
              </button>
            </span>
          )}
        </div>
      </section>
    </div>
  );
};
