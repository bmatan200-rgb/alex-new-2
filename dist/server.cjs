var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server.ts
var server_exports = {};
__export(server_exports, {
  app: () => app,
  checkAndDispatchDueReminders: () => checkAndDispatchDueReminders,
  checkPendingSmsDeliveries: () => checkPendingSmsDeliveries,
  db: () => db,
  ensurePrimaryTenant: () => ensurePrimaryTenant,
  getTenantAppointmentDoc: () => getTenantAppointmentDoc,
  getTenantAppointmentsRef: () => getTenantAppointmentsRef,
  getTenantDoc: () => getTenantDoc,
  getTenantSettingsDoc: () => getTenantSettingsDoc,
  sendRemindersForDate: () => sendRemindersForDate
});
module.exports = __toCommonJS(server_exports);

// src/utils/activityCsv.ts
function activityCsv(tenantName, appointments) {
  const cell = (value) => {
    let text2 = String(value ?? "");
    if (/^[\s]*[=+@-]/.test(text2)) text2 = "'" + text2;
    return '"' + text2.replace(/"/g, '""') + '"';
  };
  const timestamp = (value) => value ? new Date(value).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" }) : "";
  const status = { active: "\u05E4\u05E2\u05D9\u05DC", cancelled: "\u05D1\u05D5\u05D8\u05DC", rescheduled: "\u05D4\u05D5\u05E2\u05D1\u05E8 \u05DC\u05DE\u05D5\u05E2\u05D3 \u05D0\u05D7\u05E8" };
  const eventTypes = { created: "\u05E0\u05E7\u05D1\u05E2", cancelled: "\u05D1\u05D5\u05D8\u05DC", rescheduled: "\u05D4\u05D5\u05E2\u05D1\u05E8", edited: "\u05E2\u05D5\u05D3\u05DB\u05DF" };
  const headers = ["\u05E2\u05E1\u05E7", "\u05EA\u05D0\u05E8\u05D9\u05DA \u05D4\u05EA\u05D5\u05E8", "\u05E9\u05E2\u05EA \u05D4\u05EA\u05D7\u05DC\u05D4", "\u05E9\u05E2\u05EA \u05E1\u05D9\u05D5\u05DD", "\u05E9\u05DD \u05DC\u05E7\u05D5\u05D7\u05D4", "\u05D8\u05DC\u05E4\u05D5\u05DF", "\u05D8\u05D9\u05E4\u05D5\u05DC", "\u05DE\u05D7\u05D9\u05E8 \u05E8\u05E9\u05D5\u05DD \u05DC\u05EA\u05D5\u05E8", "\u05E1\u05D8\u05D8\u05D5\u05E1", "\u05D1\u05D9\u05D5\u05DE\u05DF \u05D0\u05E8\u05DB\u05D9\u05D5\u05DF", "\u05DE\u05D5\u05E2\u05D3 \u05D1\u05D9\u05D8\u05D5\u05DC", "\u05DE\u05D9 \u05D1\u05D9\u05D8\u05DC", "\u05E1\u05D9\u05D1\u05EA \u05D1\u05D9\u05D8\u05D5\u05DC", "\u05E0\u05D5\u05E6\u05E8 \u05D1\u05EA\u05D0\u05E8\u05D9\u05DA", "\u05E2\u05D5\u05D3\u05DB\u05DF \u05DC\u05D0\u05D7\u05E8\u05D5\u05E0\u05D4", "\u05D4\u05D9\u05E1\u05D8\u05D5\u05E8\u05D9\u05D9\u05EA \u05E9\u05D9\u05E0\u05D5\u05D9\u05D9\u05DD"];
  const rows = [...appointments].sort((a, b) => String(a.appointment_date).localeCompare(String(b.appointment_date)) || String(a.start_time).localeCompare(String(b.start_time))).map((a) => [
    tenantName,
    a.appointment_date,
    a.start_time,
    a.end_time,
    a.customer_name,
    a.customer_phone,
    a.service_name,
    a.price ?? "",
    status[a.status] || a.status,
    a.archivedAt ? "\u05DB\u05DF" : "\u05DC\u05D0",
    timestamp(a.cancelledAt),
    a.cancelledBy,
    a.cancellationReason,
    a.createdAt || a.created_at,
    a.updatedAt || a.updated_at,
    (a.audit || []).map((e) => `${timestamp(e.at)} ${eventTypes[e.type] || e.type} ${e.after ? `${e.after.appointment_date || ""} ${e.after.start_time || ""}` : ""}${e.reason ? ` \u05E1\u05D9\u05D1\u05D4: ${e.reason}` : ""}`.trim()).join(" | ")
  ]);
  return "\uFEFF" + [headers, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}

// server/activityRange.ts
function activityRange(input) {
  const period = input?.period;
  if (!["month", "year", "range"].includes(period)) throw new Error("\u05D9\u05E9 \u05DC\u05D1\u05D7\u05D5\u05E8 \u05E1\u05D5\u05D2 \u05EA\u05E7\u05D5\u05E4\u05D4 \u05EA\u05E7\u05D9\u05DF");
  if (period === "range") {
    const start = String(input.startDate || ""), last = String(input.endDate || "");
    const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number(value.slice(0, 4)) >= 2e3 && Number(value.slice(0, 4)) <= 2100 && Number.isFinite(Date.parse(value + "T00:00:00Z")) && (/* @__PURE__ */ new Date(value + "T00:00:00Z")).toISOString().slice(0, 10) === value;
    if (!isDate(start) || !isDate(last) || start > last) throw new Error("\u05D9\u05E9 \u05DC\u05D1\u05D7\u05D5\u05E8 \u05D8\u05D5\u05D5\u05D7 \u05EA\u05D0\u05E8\u05D9\u05DB\u05D9\u05DD \u05EA\u05E7\u05D9\u05DF: \u05DE\u05EA\u05D0\u05E8\u05D9\u05DA \u05E2\u05D3 \u05EA\u05D0\u05E8\u05D9\u05DA");
    const next = /* @__PURE__ */ new Date(last + "T00:00:00Z");
    next.setUTCDate(next.getUTCDate() + 1);
    return { start, end: next.toISOString().slice(0, 10), period };
  }
  const year = Number(input.year), month = Number(input.month);
  if (!Number.isInteger(year) || year < 2e3 || year > 2100) throw new Error("\u05D9\u05E9 \u05DC\u05D1\u05D7\u05D5\u05E8 \u05E9\u05E0\u05D4 \u05EA\u05E7\u05D9\u05E0\u05D4");
  if (period === "year") return { start: `${year}-01-01`, end: `${year + 1}-01-01`, period };
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error("\u05D9\u05E9 \u05DC\u05D1\u05D7\u05D5\u05E8 \u05D7\u05D5\u05D3\u05E9 \u05EA\u05E7\u05D9\u05DF");
  return { start: `${year}-${String(month).padStart(2, "0")}-01`, end: month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`, period };
}

// server/reminderScheduler.ts
var import_node_crypto2 = require("node:crypto");

// server/core.ts
var import_node_crypto = require("node:crypto");
var validId = (value) => typeof value === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
var validTime = (v) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
var validDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
function phoneDigits(p) {
  let s = typeof p === "string" ? p.replace(/\D/g, "") : "";
  if (s.startsWith("00972")) s = s.slice(2);
  if (s.startsWith("9720")) s = "972" + s.slice(4);
  if (s.startsWith("0")) s = "972" + s.slice(1);
  if (/^[2-9]\d{7,8}$/.test(s)) s = "972" + s;
  return /^972[2-9]\d{7,8}$/.test(s) ? s : "";
}
var hash = (v) => (0, import_node_crypto.createHash)("sha256").update(v).digest("hex");
var reminderKey = (kind, phone, date) => `${kind === "today" ? "morning" : "evening"}_${phoneDigits(phone)}_${date}`;
var overlaps = (a, b) => (!a.status || ["active", "confirmed"].includes(a.status)) && !a.archivedAt && a.appointment_date === b.appointment_date && a.start_time < b.end_time && a.end_time > b.start_time;
function israelClock(now = /* @__PURE__ */ new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  const dateIso = `${p.year}-${p.month}-${p.day}`;
  const tomorrow = /* @__PURE__ */ new Date(dateIso + "T12:00:00Z");
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return { dateIso, tomorrowIso: tomorrow.toISOString().slice(0, 10), hour: Number(p.hour), minute: Number(p.minute), timeStr: `${p.hour}:${p.minute}` };
}
function parseFirebaseServiceAccount(rawValue) {
  if (!rawValue?.trim()) throw new Error("FIREBASE_SERVICE_ACCOUNT is missing");
  let parsed;
  for (const raw of [rawValue.trim(), Buffer.from(rawValue.trim(), "base64").toString("utf8")]) {
    try {
      parsed = JSON.parse(raw);
      if (typeof parsed === "string") parsed = JSON.parse(parsed);
    } catch {
      continue;
    }
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) break;
  }
  if (!parsed || !["project_id", "client_email", "private_key"].every((k) => typeof parsed[k] === "string" && parsed[k].trim())) throw new Error("Invalid service account: project_id/client_email/private_key required");
  return { ...parsed, private_key: parsed.private_key.replace(/\\n/g, "\n") };
}
function authorizeTenant(admin, selectors, fallback) {
  const supplied = selectors.filter((v) => v !== void 0 && v !== null && v !== "");
  if (supplied.some((v) => !validId(v))) throw new Error("Invalid tenant ID");
  if (new Set(supplied).size > 1) throw new Error("Conflicting tenant selectors");
  if (admin.role === "business_admin") {
    if (!validId(admin.tenantId) || supplied.some((v) => v !== admin.tenantId)) throw new Error("\u05D0\u05D9\u05DF \u05D4\u05E8\u05E9\u05D0\u05D4 \u05DC\u05E2\u05E1\u05E7 \u05D0\u05D7\u05E8");
    return admin.tenantId;
  }
  if (admin.role !== "super_admin") throw new Error("\u05D0\u05D9\u05DF \u05D4\u05E8\u05E9\u05D0\u05EA \u05E0\u05D9\u05D4\u05D5\u05DC");
  return String(supplied[0] || fallback);
}
var publicSettings = (data) => Object.fromEntries(Object.entries(data || {}).filter(([k]) => !/(key|token|secret|password|webhook|instanceId)/i.test(k)));
async function claimOnce(db2, ref, legacyRefs = []) {
  return db2.runTransaction(async (tx) => {
    const snapshots = await Promise.all([ref, ...legacyRefs].map((r) => tx.get(r)));
    if (snapshots.some((s) => s.exists)) return false;
    tx.create(ref, { status: "in_progress", claimedAt: (/* @__PURE__ */ new Date()).toISOString() });
    return true;
  });
}
async function copyOnce(db2, source, target, marker, transform = (x) => x) {
  return db2.runTransaction(async (tx) => {
    const [done, existing] = await Promise.all([tx.get(marker), tx.get(target)]);
    if (done.exists) return false;
    if (!existing.exists) tx.create(target, transform(source));
    tx.create(marker, { completedAt: (/* @__PURE__ */ new Date()).toISOString() });
    return !existing.exists;
  });
}

// server/reminderScheduler.ts
var SCHEDULE_COLLECTION = "sms_schedules";
var MAX_RUN_ATTEMPTS = 5;
var MAX_MESSAGE_ATTEMPTS = 3;
var RUN_LEASE_MS = 12e4;
var MESSAGE_LEASE_MS = 12e4;
function addDays(date, days) {
  const d = /* @__PURE__ */ new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function localReminderTime(date, time) {
  const desired = `${date} ${time}`;
  const base = Date.parse(`${date}T${time}:00Z`);
  for (let offset = 180; offset >= 120; offset -= 60) {
    const candidate = base - offset * 6e4;
    const local = israelClock(new Date(candidate));
    if (`${local.dateIso} ${local.timeStr}` === desired) return candidate;
  }
  for (let candidate = base - 180 * 6e4; candidate <= base; candidate += 6e4) {
    const local = israelClock(new Date(candidate));
    if (`${local.dateIso} ${local.timeStr}` >= desired) return candidate;
  }
  throw new Error("Cannot resolve local reminder time");
}
function scheduleId(tenantId, type) {
  return `${tenantId}_${type}`;
}
function reminderTime(settings, type) {
  const time = type === "today" ? settings.morningReminderTime : settings.eveningReminderTime;
  return validTime(time) ? time : type === "today" ? "08:00" : "20:00";
}
function schedulePatch(tenantId, type, settings, active, old, now) {
  const enabled = active && settings.enabled !== false && settings.autoSendEnabled !== false && (type === "today" ? settings.notifyCustomerToday !== false : settings.notifyCustomer1DayBefore !== false);
  const time = reminderTime(settings, type);
  const fingerprint = JSON.stringify([enabled, time, type === "today" ? settings.morningTemplate || settings.customerTodayTemplate || "" : settings.eveningTemplate || settings.customer1DayTemplate || ""]);
  if (old?.fingerprint === fingerprint) return null;
  const today = israelClock(new Date(now)).dateIso;
  const runDate = old?.lastCompletedRunDate >= today ? addDays(old.lastCompletedRunDate, 1) : today;
  return {
    tenantId,
    type,
    fingerprint,
    time,
    settings,
    enabled,
    runDate,
    targetDate: type === "today" ? runDate : addDays(runDate, 1),
    nextRunAt: enabled ? localReminderTime(runDate, time) : null,
    attempts: 0,
    processingToken: null,
    revision: (0, import_node_crypto2.randomUUID)(),
    updatedAt: now,
    lastCompletedRunDate: old?.lastCompletedRunDate || null,
    attention: old?.attention || false,
    lastRun: old?.lastRun || null
  };
}
var DurableReminderScheduler = class {
  constructor(db2, loadSettings, dispatch, clock = () => Date.now()) {
    this.db = db2;
    this.loadSettings = loadSettings;
    this.dispatch = dispatch;
    this.clock = clock;
    this.reconciledUntil = 0;
  }
  async syncTenant(tenantId, settings, active) {
    const refs = ["today", "1day"].map((type) => this.db.collection(SCHEDULE_COLLECTION).doc(scheduleId(tenantId, type)));
    await this.db.runTransaction(async (tx) => {
      const config = settings || await this.loadSettings(tenantId, tx);
      const tenant = active === void 0 ? await tx.get(this.db.doc(`tenants/${tenantId}`)) : null;
      const snapshots = await Promise.all(refs.map((ref) => tx.get(ref)));
      const isActive = active ?? (tenant?.exists && ["active", "trial"].includes(tenant.data()?.status));
      refs.forEach((ref, index) => {
        const patch = schedulePatch(tenantId, index === 0 ? "today" : "1day", config, isActive, snapshots[index].data(), this.clock());
        if (patch) tx.set(ref, patch, { merge: true });
      });
    });
  }
  // One durable discovery pass per day, rather than rereading all businesses
  // every 15 minutes. All app settings/status mutations update schedules directly.
  async reconcile() {
    const now = this.clock();
    if (this.reconciledUntil > now) return;
    const ref = this.db.doc("sms_scheduler_control/discovery");
    const token = (0, import_node_crypto2.randomUUID)();
    const claimed = await this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const value = snap.data() || {};
      if (value.nextReconcileAt > now) {
        this.reconciledUntil = value.nextReconcileAt;
        return false;
      }
      if (value.leaseUntil > now) return false;
      tx.set(ref, { token, leaseUntil: now + 10 * 6e4 }, { merge: true });
      return true;
    });
    if (!claimed) return;
    try {
      let cursor;
      for (; ; ) {
        let query = this.db.collection("tenants").orderBy("__name__").limit(100);
        if (cursor) query = query.startAfter(cursor);
        const snap = await query.get();
        for (const tenant of snap.docs) await this.syncTenant(tenant.id);
        if (snap.size < 100) break;
        cursor = snap.docs[snap.docs.length - 1];
        await this.db.runTransaction(async (tx) => {
          const current = await tx.get(ref);
          if (current.data()?.token !== token) throw new Error("Discovery lease changed");
          tx.update(ref, { leaseUntil: this.clock() + 10 * 6e4 });
        });
      }
      const next = this.clock() + 24 * 60 * 6e4;
      await this.db.runTransaction(async (tx) => {
        const current = await tx.get(ref);
        if (current.data()?.token !== token) throw new Error("Discovery lease changed");
        tx.update(ref, { token: null, leaseUntil: 0, nextReconcileAt: next, completedAt: this.clock() });
      });
      this.reconciledUntil = next;
    } catch (error) {
      await this.db.runTransaction(async (tx) => {
        const current = await tx.get(ref);
        if (current.data()?.token === token) tx.update(ref, { token: null, leaseUntil: 0 });
      }).catch(() => {
      });
      throw error;
    }
  }
  async run(options = {}) {
    const limit = Math.max(1, Math.min(options.limit || 20, 100));
    const deadline = this.clock() + (options.budgetMs || 45e3);
    await this.reconcile();
    const now = this.clock();
    const snap = await this.db.collection(SCHEDULE_COLLECTION).where("nextRunAt", "<=", now).orderBy("nextRunAt").limit(limit).get();
    const results = [];
    let pending = snap.size === limit;
    for (const candidate of snap.docs) {
      if (this.clock() >= deadline) {
        pending = true;
        break;
      }
      const token = (0, import_node_crypto2.randomUUID)();
      const schedule = await this.db.runTransaction(async (tx) => {
        const current = await tx.get(candidate.ref);
        const value = current.data();
        if (!value?.enabled || typeof value.nextRunAt !== "number" || value.nextRunAt > this.clock()) return null;
        tx.update(candidate.ref, { processingToken: token, nextRunAt: this.clock() + RUN_LEASE_MS });
        return value;
      });
      if (!schedule) continue;
      const today = israelClock(new Date(this.clock())).dateIso;
      let result;
      if (schedule.runDate < today) {
        result = { success: false, attention: true, error: "Reminder window expired during downtime" };
      } else {
        try {
          result = await this.dispatch(schedule.targetDate, schedule.type, schedule.tenantId, schedule.settings, deadline, { ref: candidate.ref, revision: schedule.revision, token });
        } catch (err) {
          result = { success: false, retryable: true, error: err?.message || "Dispatch failed" };
        }
      }
      await this.db.runTransaction(async (tx) => {
        const current = await tx.get(candidate.ref);
        const value = current.data();
        if (value?.processingToken !== token || value.revision !== schedule.revision) return;
        const attempts = (schedule.attempts || 0) + (result.retryable ? 1 : 0);
        const retry = (result.pending || result.retryable) && attempts < MAX_RUN_ATTEMPTS;
        const runDate = retry ? schedule.runDate : addDays(schedule.runDate, 1) < today ? today : addDays(schedule.runDate, 1);
        const nextRunAt = retry ? Math.max(this.clock() + (result.retryable ? Math.min(15 * 6e4, 6e4 * 2 ** (attempts - 1)) : 1e3), result.retryAt || 0) : localReminderTime(runDate, schedule.time);
        const prior = schedule.lastRun?.runDate === schedule.runDate ? schedule.lastRun : null;
        const needsAttention = Boolean(result.attention || result.failedCount && !result.pending || result.retryable && !retry);
        tx.update(candidate.ref, {
          processingToken: null,
          nextRunAt,
          runDate,
          targetDate: schedule.type === "today" ? runDate : addDays(runDate, 1),
          attempts: retry ? attempts : 0,
          lastCompletedRunDate: retry ? schedule.lastCompletedRunDate || null : schedule.runDate,
          attention: Boolean(schedule.attention || needsAttention),
          lastAttention: needsAttention ? { at: this.clock(), runDate: schedule.runDate, error: result.error || "Reminder outcomes need manual review" } : schedule.lastAttention || null,
          lastRun: {
            at: this.clock(),
            runDate: schedule.runDate,
            success: result.success === true,
            sentCount: (prior?.sentCount || 0) + (result.sentCount || 0),
            failedCount: (prior?.failedCount || 0) + (result.failedCount || 0),
            error: result.error || null
          }
        });
        if (retry && !result.retryable && !result.retryAt) pending = true;
      });
      results.push({ tenantId: schedule.tenantId, type: schedule.type, ...result });
    }
    return { success: !results.some((x) => x.quotaExceeded), pending, processed: results.length, results, checkedAt: new Date(this.clock()).toISOString() };
  }
};
function scheduledClaimDecision(lock, now) {
  if (!lock) return "claim";
  if (lock.status === "sent" || lock.status === "queued") return "accepted";
  if (lock.schedulerVersion !== 39) return "attention";
  if (lock.status === "prepared") return lock.leaseUntil > now ? "wait" : "claim";
  if (lock.status === "retry_pending" && (lock.attempts || 0) < MAX_MESSAGE_ATTEMPTS) return lock.retryAt > now ? "wait" : "claim";
  return lock.status === "sending" && lock.leaseUntil > now ? "wait" : "attention";
}
async function claimScheduledMessage(db2, ref, legacyRefs = [], now = Date.now()) {
  const token = (0, import_node_crypto2.randomUUID)();
  return db2.runTransaction(async (tx) => {
    const current = await tx.get(ref);
    const lock = current.data();
    let decision = scheduledClaimDecision(lock, now);
    if (!lock) {
      const old = await Promise.all(legacyRefs.map((r) => tx.get(r)));
      const existing = old.filter((s) => s.exists);
      if (existing.length) decision = existing.every((s) => ["sent", "queued"].includes(s.data()?.status)) ? "accepted" : "attention";
    }
    if (decision !== "claim") return { decision, retryAt: lock?.retryAt || lock?.leaseUntil || 0 };
    tx.set(ref, {
      schedulerVersion: 39,
      status: "prepared",
      token,
      attempts: lock?.attempts || 0,
      leaseUntil: now + MESSAGE_LEASE_MS,
      claimedAt: new Date(now).toISOString()
    }, { merge: true });
    return { decision, token, attempts: lock?.attempts || 0, retryAt: 0 };
  });
}
async function beginScheduledSend(db2, ref, token, now = Date.now(), guard) {
  return db2.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const lock = snap.data();
    if (guard) {
      const schedule = (await tx.get(guard.ref)).data();
      if (!schedule?.enabled || schedule.revision !== guard.revision || schedule.processingToken !== guard.token) return false;
    }
    if (lock?.status !== "prepared" || lock.token !== token) return false;
    tx.update(ref, { status: "sending", attempts: (lock.attempts || 0) + 1, leaseUntil: now + MESSAGE_LEASE_MS });
    return true;
  });
}
var SmsPacer = class {
  constructor(intervalMs, clock = () => Date.now(), sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))) {
    this.intervalMs = intervalMs;
    this.clock = clock;
    this.sleep = sleep;
    this.tail = Promise.resolve();
    this.nextAt = 0;
    this.pausedUntil = 0;
  }
  async wait() {
    await this.launch(async () => {
    });
  }
  pause(ms) {
    this.pausedUntil = Math.max(this.pausedUntil, this.clock() + ms);
  }
  get cooldownUntil() {
    return this.pausedUntil;
  }
  async launch(start) {
    const slot = this.tail.then(async () => {
      while (this.clock() < this.nextAt) await this.sleep(this.nextAt - this.clock());
      try {
        return await start();
      } finally {
        this.nextAt = this.clock() + this.intervalMs;
      }
    });
    this.tail = slot.then(() => {
    }, () => {
    });
    return slot;
  }
};
async function runBounded(items, concurrency, operation) {
  let cursor = 0;
  let failed = false;
  let failure;
  await Promise.all(Array.from({ length: Math.min(items.length, Math.max(1, Math.floor(concurrency))) }, async () => {
    while (!failed && cursor < items.length) {
      const item = items[cursor++];
      try {
        await operation(item);
      } catch (error) {
        failed = true;
        failure ??= error;
      }
    }
  }));
  if (failed) throw failure;
}

// server/businessExport.ts
function createBusinessTreeExporter(db2, concurrency = 20) {
  if (!Number.isInteger(concurrency) || concurrency < 1) throw new Error("Invalid export concurrency");
  let active = 0;
  const waiting = [];
  async function read(operation) {
    await new Promise((resolve) => {
      if (active < concurrency) {
        active++;
        resolve();
      } else waiting.push(resolve);
    });
    try {
      return await operation();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else active--;
    }
  }
  async function tree(ref, knownSnapshot) {
    const [snapshot, children] = await Promise.all([
      knownSnapshot ? Promise.resolve(knownSnapshot) : read(() => ref.get()),
      read(() => ref.listCollections())
    ]);
    const entries = await Promise.all(children.map(async (child) => {
      const refs = await read(() => child.listDocuments());
      const documents = new Array(refs.length);
      const batches = Array.from({ length: Math.ceil(refs.length / 100) }, (_, i) => ({ offset: i * 100, refs: refs.slice(i * 100, (i + 1) * 100) }));
      await runBounded(batches, concurrency, async (batch) => {
        const snapshots = await read(() => db2.getAll(...batch.refs));
        await runBounded(snapshots, concurrency, async (snapshot2) => {
          const index = batch.refs.findIndex((r) => r.path === snapshot2.ref.path);
          documents[batch.offset + index] = { id: snapshot2.id, ...await tree(snapshot2.ref, snapshot2) };
        });
      });
      return [child.id, documents];
    }));
    return { data: snapshot.data() || {}, collections: Object.fromEntries(entries) };
  }
  return { tree, read };
}

// src/utils/platformHost.ts
var PLATFORM_DOMAIN = "mbtorim.co.il";
var isPlatformRoot = (host) => host === PLATFORM_DOMAIN || host === `www.${PLATFORM_DOMAIN}`;
var isPlatformHost = (host) => isPlatformRoot(host) || host.endsWith(`.${PLATFORM_DOMAIN}`);

// server.ts
var import_sharp = __toESM(require("sharp"), 1);

// server/appointmentAudit.ts
function normalizeAppointment(a) {
  return {
    ...a,
    status: a.status === "confirmed" || !a.status ? "active" : a.status,
    createdAt: a.createdAt || a.created_at || null,
    updatedAt: a.updatedAt || a.updated_at || a.createdAt || a.created_at || null
  };
}
function validateBookingDetails(a) {
  if (typeof a.customer_name !== "string" || a.customer_name.trim().split(/\s+/).length < 2 || a.customer_name.length > 100)
    throw new Error("\u05D7\u05D5\u05D1\u05D4 \u05DC\u05D4\u05D6\u05D9\u05DF \u05E9\u05DD \u05E4\u05E8\u05D8\u05D9 \u05D5\u05E9\u05DD \u05DE\u05E9\u05E4\u05D7\u05D4");
  if (!phoneDigits(a.customer_phone)) throw new Error("\u05D7\u05D5\u05D1\u05D4 \u05DC\u05D4\u05D6\u05D9\u05DF \u05DE\u05E1\u05E4\u05E8 \u05D8\u05DC\u05E4\u05D5\u05DF \u05EA\u05E7\u05D9\u05DF");
  if (!a.service_id && !(typeof a.service_name === "string" && a.service_name.trim())) throw new Error("\u05D7\u05D5\u05D1\u05D4 \u05DC\u05D1\u05D7\u05D5\u05E8 \u05D8\u05D9\u05E4\u05D5\u05DC \u05DE\u05E4\u05D5\u05E8\u05D8");
}
function scheduleSnapshot(a) {
  return {
    appointment_date: a.appointment_date,
    start_time: a.start_time,
    end_time: a.end_time,
    service_id: a.service_id ?? 0,
    service_name: a.service_name || "",
    customer_name: a.customer_name,
    customer_phone: a.customer_phone,
    notes: a.notes || "",
    price: Number(a.price || 0)
  };
}
function cancellationPatch(a, by, reason, now = (/* @__PURE__ */ new Date()).toISOString()) {
  const text2 = typeof reason === "string" ? reason.trim() : "";
  if (by === "admin" && !text2) throw new Error("\u05D7\u05D5\u05D1\u05D4 \u05DC\u05E6\u05D9\u05D9\u05DF \u05E1\u05D9\u05D1\u05EA \u05D1\u05D9\u05D8\u05D5\u05DC");
  if (text2.length > 2e3) throw new Error("\u05E1\u05D9\u05D1\u05EA \u05D4\u05D1\u05D9\u05D8\u05D5\u05DC \u05D0\u05E8\u05D5\u05DB\u05D4 \u05DE\u05D3\u05D9");
  return { status: "cancelled", cancelledAt: now, cancelledBy: by, cancellationReason: text2, updatedAt: now, updated_at: now };
}

// server/sms/deliveryTracker.ts
var import_node_crypto3 = require("node:crypto");

// server/sms/logs.ts
function legacyLogLockKey(log) {
  if (validId(log.reminderLockKey)) return log.reminderLockKey;
  if (!phoneDigits(log.recipientPhone)) return null;
  if (["morning_today", "evening_1day"].includes(log.reminderType) && validDate(log.appointmentDate)) {
    return reminderKey(log.reminderType === "morning_today" ? "today" : "1day", log.recipientPhone, log.appointmentDate);
  }
  if (!["manual", "manual_single", "test"].includes(log.reminderType) || typeof log.messageText !== "string") return null;
  const sent = new Date(log.sentAt);
  if (!Number.isFinite(sent.getTime())) return null;
  return "manual_" + hash(JSON.stringify([phoneDigits(log.recipientPhone), log.messageText, israelClock(sent).dateIso]));
}
function mergeDeliveryResult(previous, incoming) {
  const retain = previous.status === "delivered" || previous.status === "failed" && incoming.status !== "delivered";
  return retain ? { ...incoming, status: previous.status, providerStatus: previous.providerStatus || incoming.providerStatus, errorMessage: previous.errorMessage || null } : incoming;
}
function manualSmsLockKey(phone, message, date, requestId) {
  if (requestId !== void 0) {
    if (!validId(requestId)) throw new Error("Invalid SMS request ID");
    return "manual_request_" + hash(requestId);
  }
  return "manual_" + hash(JSON.stringify([phoneDigits(phone), message, date]));
}

// server/sms/deliveryTracker.ts
var DELIVERY_JOBS = "sms_delivery_jobs";
var DELIVERY_MAX_CHECKS = 8;
var LEASE_MS = 6e4;
var MAX_AGE_MS = 24 * 60 * 6e4;
var delays = [6e4, 12e4, 3e5, 9e5, 18e5, 36e5, 72e5, 216e5];
var terminal = (status) => status === "delivered" || status === "failed";
var DeliveryTracker = class {
  constructor(db2, provider, now = () => Date.now()) {
    this.db = db2;
    this.provider = provider;
    this.now = now;
    this.running = false;
    this.pausedUntil = 0;
    this.nextRunAt = 0;
  }
  jobRef(tenantId, lockKey, messageId) {
    if (!validId(tenantId) || !validId(lockKey) || !validId(messageId)) throw new Error("Invalid delivery job identity");
    return this.db.doc(`${DELIVERY_JOBS}/${hash(JSON.stringify([tenantId, lockKey, messageId]))}`);
  }
  // Written in the SAME transaction as the accepted lock. Restarts cannot lose tracking.
  acceptedJob(tenantId, lockKey, data) {
    const final = terminal(data.status);
    return {
      tenantId,
      lockKey,
      messageId: data.id,
      provider: data.provider,
      expectedPhone: data.to,
      createdAt: this.now(),
      checks: 0,
      nextCheckAt: final ? null : this.now() + delays[0],
      token: null,
      attention: data.status === "failed",
      attentionReason: data.status === "failed" ? data.errorMessage || "\u05D4\u05E1\u05E4\u05E7 \u05D3\u05D9\u05D5\u05D5\u05D7 \u05E2\u05DC \u05DB\u05D9\u05E9\u05DC\u05D5\u05DF \u05DE\u05E1\u05D9\u05E8\u05D4" : null,
      delivery: { status: data.status, providerStatus: data.providerStatus || "unknown", errorMessage: data.errorMessage || null },
      lastCheckedAt: null,
      lookupError: null
    };
  }
  async attachLog(tenantId, lockKey, messageId, logId) {
    if (!validId(logId)) throw new Error("Invalid SMS log ID");
    const ref = this.jobRef(tenantId, lockKey, messageId);
    const logRef = this.db.doc(`tenants/${tenantId}/sms_logs/${logId}`);
    await this.db.runTransaction(async (tx) => {
      const [job, log] = await Promise.all([tx.get(ref), tx.get(logRef)]);
      if (!job.exists || !log.exists) return;
      const j = job.data();
      tx.update(ref, { logId });
      tx.update(logRef, {
        ...mergeDeliveryResult(log.data(), j.delivery),
        deliveryCheckedAt: j.lastCheckedAt,
        deliveryAttention: j.attention,
        deliveryAttentionReason: j.attentionReason,
        deliveryLookupError: j.lookupError
      });
    });
  }
  async recordResult(tenantId, lockKey, messageId, providerId, delivery, logId, token) {
    const ref = this.jobRef(tenantId, lockKey, messageId);
    return this.db.runTransaction(async (tx) => {
      const job = await tx.get(ref);
      const j = job.exists ? job.data() : {};
      if (token && j.token !== token) return null;
      const targetId = logId || j.logId;
      const logRef = validId(targetId) ? this.db.doc(`tenants/${tenantId}/sms_logs/${targetId}`) : null;
      const lockRef = this.db.doc(`tenants/${tenantId}/reminder_locks/${lockKey}`);
      const [log, lock] = await Promise.all([logRef ? tx.get(logRef) : null, tx.get(lockRef)]);
      const merged = mergeDeliveryResult(log?.data() || {}, mergeDeliveryResult(j.delivery || {}, delivery));
      const checkedAt = new Date(this.now()).toISOString();
      const createdAt = j.createdAt || Date.parse(log?.data()?.sentAt) || this.now();
      const exhausted = (j.checks || 0) >= DELIVERY_MAX_CHECKS || this.now() - createdAt >= MAX_AGE_MS;
      const attention = merged.status === "failed" || !terminal(merged.status) && exhausted;
      const reason = merged.status === "failed" ? merged.errorMessage || "\u05D4\u05E1\u05E4\u05E7 \u05D3\u05D9\u05D5\u05D5\u05D7 \u05E2\u05DC \u05DB\u05D9\u05E9\u05DC\u05D5\u05DF \u05DE\u05E1\u05D9\u05E8\u05D4; \u05E0\u05D3\u05E8\u05E9 \u05D8\u05D9\u05E4\u05D5\u05DC" : attention ? "\u05DC\u05D0 \u05D4\u05EA\u05E7\u05D1\u05DC \u05D0\u05D9\u05E9\u05D5\u05E8 \u05DE\u05E1\u05D9\u05E8\u05D4 \u05DC\u05D0\u05D7\u05E8 \u05D1\u05D3\u05D9\u05E7\u05D5\u05EA \u05DE\u05D5\u05D2\u05D1\u05DC\u05D5\u05EA; \u05D9\u05E9 \u05DC\u05D1\u05D3\u05D5\u05E7 \u05DC\u05E4\u05E0\u05D9 \u05E9\u05DC\u05D9\u05D7\u05D4 \u05E0\u05D5\u05E1\u05E4\u05EA" : null;
      const update = {
        ...merged,
        provider: providerId,
        providerMessageId: messageId,
        deliveryCheckedAt: checkedAt,
        deliveryAttention: attention,
        deliveryAttentionReason: reason,
        deliveryLookupError: null
      };
      if (log?.exists) tx.update(logRef, mergeDeliveryResult(log.data(), update));
      if (lock.exists && lock.data()?.providerMessageId === messageId) tx.update(lockRef, { deliveryStatus: merged.status, deliveryCheckedAt: checkedAt, deliveryAttention: attention, deliveryAttentionReason: reason });
      tx.set(ref, {
        tenantId,
        lockKey,
        messageId,
        provider: providerId,
        logId: targetId || null,
        expectedPhone: j.expectedPhone || log?.data()?.recipientPhone || "",
        createdAt,
        checks: j.checks || 0,
        delivery: merged,
        lastCheckedAt: checkedAt,
        lookupError: null,
        token: null,
        attention,
        attentionReason: reason,
        nextCheckAt: terminal(merged.status) || exhausted ? null : this.now() + delays[Math.min(j.checks || 0, delays.length - 1)]
      }, { merge: true });
      return log?.exists ? { ...log.data(), ...mergeDeliveryResult(log.data(), update), id: targetId } : null;
    });
  }
  async claim(ref) {
    return this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const j = snap.data();
      if (!j || typeof j.nextCheckAt !== "number" || j.nextCheckAt > this.now()) return null;
      if (!validId(j.tenantId) || !validId(j.lockKey) || !validId(j.messageId) || !phoneDigits(j.expectedPhone) || typeof j.provider !== "string") {
        tx.update(ref, { nextCheckAt: null, attention: true, attentionReason: "\u05E4\u05E8\u05D8\u05D9 \u05DE\u05E2\u05E7\u05D1 \u05D7\u05E1\u05E8\u05D9\u05DD; \u05E0\u05D3\u05E8\u05E9\u05EA \u05D1\u05D3\u05D9\u05E7\u05D4 \u05D9\u05D3\u05E0\u05D9\u05EA" });
        return null;
      }
      if ((j.checks || 0) >= DELIVERY_MAX_CHECKS || this.now() - j.createdAt >= MAX_AGE_MS) {
        const reason = "\u05D7\u05DC\u05D5\u05DF \u05D1\u05D3\u05D9\u05E7\u05EA \u05D4\u05DE\u05E1\u05D9\u05E8\u05D4 \u05D4\u05E1\u05EA\u05D9\u05D9\u05DD; \u05D0\u05D9\u05DF \u05DC\u05E9\u05DC\u05D5\u05D7 \u05E9\u05D5\u05D1 \u05DC\u05DC\u05D0 \u05D1\u05D3\u05D9\u05E7\u05D4";
        const logRef = validId(j.logId) ? this.db.doc(`tenants/${j.tenantId}/sms_logs/${j.logId}`) : null;
        const lockRef = this.db.doc(`tenants/${j.tenantId}/reminder_locks/${j.lockKey}`);
        const [log, lock] = await Promise.all([logRef ? tx.get(logRef) : null, tx.get(lockRef)]);
        tx.update(ref, { nextCheckAt: null, token: null, attention: true, attentionReason: reason });
        if (log?.exists) tx.update(logRef, { deliveryAttention: true, deliveryAttentionReason: reason });
        if (lock.exists && lock.data()?.providerMessageId === j.messageId) tx.update(lockRef, { deliveryAttention: true, deliveryAttentionReason: reason });
        return null;
      }
      const token = (0, import_node_crypto3.randomUUID)();
      tx.update(ref, { token, nextCheckAt: this.now() + LEASE_MS, checks: (j.checks || 0) + 1 });
      return { ...j, token, checks: (j.checks || 0) + 1 };
    });
  }
  async failedLookup(ref, job, error) {
    const message = String(error?.message || "\u05D1\u05D3\u05D9\u05E7\u05EA \u05D4\u05E1\u05E4\u05E7 \u05E0\u05DB\u05E9\u05DC\u05D4").slice(0, 1e3);
    if (error?.statusCode === 429) this.pausedUntil = this.now() + 6e4;
    await this.db.runTransaction(async (tx) => {
      const current = await tx.get(ref);
      if (current.data()?.token !== job.token) return;
      const logRef = validId(job.logId) ? this.db.doc(`tenants/${job.tenantId}/sms_logs/${job.logId}`) : null;
      const lockRef = this.db.doc(`tenants/${job.tenantId}/reminder_locks/${job.lockKey}`);
      const [log, lock] = await Promise.all([logRef ? tx.get(logRef) : null, tx.get(lockRef)]);
      const attention = job.checks >= DELIVERY_MAX_CHECKS || this.now() - job.createdAt >= MAX_AGE_MS;
      const reason = attention ? "\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05D0\u05DE\u05EA \u05DE\u05E1\u05D9\u05E8\u05D4 \u05D0\u05E6\u05DC \u05D4\u05E1\u05E4\u05E7; \u05E0\u05D3\u05E8\u05E9\u05EA \u05D1\u05D3\u05D9\u05E7\u05D4 \u05D9\u05D3\u05E0\u05D9\u05EA" : null;
      tx.update(ref, {
        token: null,
        lookupError: message,
        attention,
        attentionReason: reason,
        nextCheckAt: attention ? null : this.now() + delays[Math.min(job.checks, delays.length - 1)]
      });
      if (log?.exists) tx.update(logRef, { deliveryLookupError: message, deliveryAttention: attention, deliveryAttentionReason: reason });
      if (attention && lock.exists && lock.data()?.providerMessageId === job.messageId) tx.update(lockRef, { deliveryAttention: true, deliveryAttentionReason: reason });
    });
  }
  async run(limit = 20, budgetMs = 3e4) {
    if (this.running || this.now() < this.pausedUntil || this.now() < this.nextRunAt) return { checked: 0, skipped: true };
    this.running = true;
    this.nextRunAt = this.now() + 6e4;
    let checked = 0;
    let failures = 0;
    const deadline = this.now() + budgetMs;
    try {
      const due = await this.db.collection(DELIVERY_JOBS).where("nextCheckAt", "<=", this.now()).orderBy("nextCheckAt").limit(limit).get();
      for (const snap of due.docs) {
        if (this.now() >= deadline || this.now() < this.pausedUntil) break;
        const job = await this.claim(snap.ref);
        if (!job) continue;
        try {
          const adapter = await this.provider(job.tenantId, job.provider);
          const result = await adapter.lookup(job.messageId, job.expectedPhone);
          await this.recordResult(job.tenantId, job.lockKey, job.messageId, job.provider, result, job.logId, job.token);
        } catch (error) {
          failures++;
          await this.failedLookup(snap.ref, job, error);
        }
        checked++;
      }
      return { checked, failures };
    } finally {
      this.running = false;
    }
  }
};

// server/smsDeliveryPolicy.ts
function classifySmsFailure(status, data, retryAfter, now = Date.now()) {
  const acceptedId = Boolean(data?.data?.id);
  const seconds = Number(retryAfter);
  const delay = Number.isFinite(seconds) ? seconds * 1e3 : Date.parse(retryAfter || "") - now;
  return {
    uncertain: status >= 500 || acceptedId,
    retryable: status === 429 && !acceptedId,
    retryAfterMs: Number.isFinite(delay) ? Math.min(36e5, Math.max(6e4, delay)) : 6e4
  };
}
function scheduledRetryAt(result, attempts, maxAttempts, now) {
  return !result.uncertain && result.retryable && attempts > 0 && attempts < maxAttempts ? now + Math.max(result.retryAfterMs || 6e4, 6e4 * 2 ** (attempts - 1)) : 0;
}

// server/sms/providers.ts
var SmsProviderError = class extends Error {
  constructor(message, statusCode = 502) {
    super(message);
    this.statusCode = statusCode;
  }
};
var text = (value) => typeof value === "string" ? value.trim() : "";
var statuses = {
  queued: "queued",
  sending: "sending",
  sent: "sent",
  delivered: "delivered",
  sending_failed: "failed",
  delivery_failed: "failed",
  expired: "failed",
  delivery_unconfirmed: "unconfirmed"
};
function errorDetails(errors) {
  if (!Array.isArray(errors)) return null;
  return errors.slice(0, 3).map((e) => [text(String(e?.code || "")), text(e?.detail) || text(e?.title)].filter(Boolean).join(": ").slice(0, 500)).filter(Boolean).join("; ") || null;
}
function normalizeTelnyxDelivery(data, expectedPhone, strict = false) {
  const recipients = Array.isArray(data?.to) ? data.to : [];
  const recipient = recipients.find((r) => phoneDigits(r?.phone_number) === phoneDigits(expectedPhone));
  if (strict && (!phoneDigits(expectedPhone) || !recipient || data?.direction !== "outbound")) {
    throw new SmsProviderError("\u05EA\u05E9\u05D5\u05D1\u05EA \u05D4\u05E1\u05E4\u05E7 \u05D0\u05D9\u05E0\u05D4 \u05EA\u05D5\u05D0\u05DE\u05EA \u05DC\u05D4\u05D5\u05D3\u05E2\u05D4 \u05D5\u05DC\u05E0\u05DE\u05E2\u05DF \u05D4\u05DE\u05D1\u05D5\u05E7\u05E9\u05D9\u05DD");
  }
  const raw = text((recipient || (!strict && recipients.length === 1 ? recipients[0] : null))?.status);
  return { status: statuses[raw] || "unknown", providerStatus: raw || "unknown", errorMessage: errorDetails(data?.errors) };
}
var TelnyxProvider = class {
  constructor(config, http = (input, init) => fetch(input, init)) {
    this.config = config;
    this.http = http;
    this.id = "telnyx";
  }
  async send(to, message) {
    const { apiKey, from, profileId } = this.config;
    if (!apiKey || !from || !profileId) return { success: false, error: "\u05D7\u05E1\u05E8\u05D5\u05EA \u05D4\u05D2\u05D3\u05E8\u05D5\u05EA \u05E1\u05E4\u05E7 SMS \u05D1\u05E9\u05E8\u05EA" };
    try {
      const response = await this.http("https://api.telnyx.com/v2/messages", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ to, text: message, from, messaging_profile_id: profileId }),
        signal: AbortSignal.timeout(15e3)
      });
      const body = await response.json().catch(() => ({}));
      const id = text(body?.data?.id);
      if (!response.ok && id) {
        const delivery2 = normalizeTelnyxDelivery(body.data, to);
        return { success: true, uncertain: true, data: { id, provider: this.id, to, from, ...delivery2 } };
      }
      if (!response.ok) return {
        success: false,
        rateLimited: response.status === 429,
        ...classifySmsFailure(response.status, body, response.headers.get("retry-after")),
        error: `Telnyx: ${errorDetails(body?.errors) || `HTTP ${response.status}`}`
      };
      if (!id) return { success: false, uncertain: true, error: "\u05D4\u05E1\u05E4\u05E7 \u05D4\u05D7\u05D6\u05D9\u05E8 \u05EA\u05E9\u05D5\u05D1\u05D4 \u05DC\u05DC\u05D0 \u05DE\u05D6\u05D4\u05D4 \u05D4\u05D5\u05D3\u05E2\u05D4; \u05E0\u05D3\u05E8\u05E9\u05EA \u05D1\u05D3\u05D9\u05E7\u05D4 \u05DC\u05E4\u05E0\u05D9 \u05E9\u05DC\u05D9\u05D7\u05D4 \u05D7\u05D5\u05D6\u05E8\u05EA" };
      const delivery = normalizeTelnyxDelivery(body.data, to);
      return { success: true, data: { id, provider: this.id, to, from, ...delivery } };
    } catch {
      return { success: false, uncertain: true, error: "\u05EA\u05E9\u05D5\u05D1\u05EA \u05D4\u05E1\u05E4\u05E7 \u05DC\u05D0 \u05D4\u05EA\u05E7\u05D1\u05DC\u05D4 \u05D1\u05D5\u05D5\u05D3\u05D0\u05D5\u05EA. \u05D4\u05D4\u05D5\u05D3\u05E2\u05D4 \u05E2\u05E9\u05D5\u05D9\u05D4 \u05DC\u05D4\u05D9\u05E9\u05DC\u05D7; \u05D0\u05D9\u05DF \u05DC\u05E9\u05DC\u05D5\u05D7 \u05E9\u05D5\u05D1 \u05DC\u05DC\u05D0 \u05D1\u05D3\u05D9\u05E7\u05D4" };
    }
  }
  async lookup(id, expectedPhone) {
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) throw new SmsProviderError("\u05DE\u05D6\u05D4\u05D4 \u05D4\u05D5\u05D3\u05E2\u05D4 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF", 400);
    if (!this.config.apiKey) throw new SmsProviderError("\u05D7\u05E1\u05E8 \u05DE\u05E4\u05EA\u05D7 \u05DC\u05E1\u05E4\u05E7 \u05D4\u05DE\u05E7\u05D5\u05E8\u05D9 \u05E9\u05DC \u05D4\u05D4\u05D5\u05D3\u05E2\u05D4", 400);
    let response;
    try {
      response = await this.http(`https://api.telnyx.com/v2/messages/${encodeURIComponent(id)}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${this.config.apiKey}` },
        signal: AbortSignal.timeout(1e4)
      });
    } catch {
      throw new SmsProviderError("\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05D1\u05D3\u05D5\u05E7 \u05DB\u05E8\u05D2\u05E2 \u05D0\u05EA \u05D4\u05E1\u05E4\u05E7. \u05E1\u05D8\u05D8\u05D5\u05E1 \u05D4\u05DE\u05E1\u05D9\u05E8\u05D4 \u05D4\u05E7\u05D5\u05D3\u05DD \u05E0\u05E9\u05DE\u05E8");
    }
    if (!response.ok) {
      const errors = {
        404: "\u05D4\u05D4\u05D5\u05D3\u05E2\u05D4 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0\u05D4 \u05D0\u05E6\u05DC \u05D4\u05E1\u05E4\u05E7. \u05D9\u05D9\u05EA\u05DB\u05DF \u05E9\u05D7\u05DC\u05E4\u05D5 \u05D9\u05D5\u05EA\u05E8 \u05DE\u05E2\u05E9\u05E8\u05D4 \u05D9\u05DE\u05D9\u05DD \u05D0\u05D5 \u05E9\u05E4\u05E8\u05D8\u05D9 \u05D4\u05D7\u05E9\u05D1\u05D5\u05DF \u05D4\u05E9\u05EA\u05E0\u05D5",
        401: "\u05D4\u05E1\u05E4\u05E7 \u05D3\u05D7\u05D4 \u05D0\u05EA \u05D4\u05D4\u05E8\u05E9\u05D0\u05D4 \u05DC\u05D1\u05D3\u05D9\u05E7\u05EA \u05D4\u05D4\u05D5\u05D3\u05E2\u05D4",
        403: "\u05D0\u05D9\u05DF \u05D4\u05E8\u05E9\u05D0\u05D4 \u05D0\u05E6\u05DC \u05D4\u05E1\u05E4\u05E7 \u05DC\u05D1\u05D3\u05D9\u05E7\u05EA \u05D4\u05D4\u05D5\u05D3\u05E2\u05D4",
        429: "\u05D4\u05E1\u05E4\u05E7 \u05DE\u05D2\u05D1\u05D9\u05DC \u05D1\u05D3\u05D9\u05E7\u05D5\u05EA \u05DB\u05E8\u05D2\u05E2. \u05E0\u05E1\u05D4 \u05E9\u05D5\u05D1 \u05DE\u05D0\u05D5\u05D7\u05E8 \u05D9\u05D5\u05EA\u05E8"
      };
      throw new SmsProviderError(errors[response.status] || "\u05D1\u05D3\u05D9\u05E7\u05EA \u05D4\u05DE\u05E1\u05D9\u05E8\u05D4 \u05E0\u05DB\u05E9\u05DC\u05D4 \u05D0\u05E6\u05DC \u05D4\u05E1\u05E4\u05E7; \u05D4\u05E1\u05D8\u05D8\u05D5\u05E1 \u05D4\u05E7\u05D5\u05D3\u05DD \u05E0\u05E9\u05DE\u05E8", response.status === 429 ? 429 : 502);
    }
    const body = await response.json().catch(() => null);
    if (body?.data?.id !== id) throw new SmsProviderError("\u05D4\u05E1\u05E4\u05E7 \u05D4\u05D7\u05D6\u05D9\u05E8 \u05DE\u05D6\u05D4\u05D4 \u05D4\u05D5\u05D3\u05E2\u05D4 \u05E9\u05D5\u05E0\u05D4");
    return normalizeTelnyxDelivery(body.data, expectedPhone, true);
  }
};
function createSmsProvider(id, privateSettings, shared, env = process.env, http) {
  if (id !== "telnyx") throw new SmsProviderError("\u05E1\u05E4\u05E7 SMS \u05D6\u05D4 \u05E2\u05D3\u05D9\u05D9\u05DF \u05D0\u05D9\u05E0\u05D5 \u05DE\u05D7\u05D5\u05D1\u05E8 \u05DC\u05DE\u05E2\u05E8\u05DB\u05EA", 400);
  const config = privateSettings.providers?.telnyx || privateSettings;
  return new TelnyxProvider({
    apiKey: text(config.telnyxApiKey) || (shared ? text(env.TELNYX_API_KEY) : ""),
    from: text(config.telnyxFromNumber) || text(config.telnyxFrom) || (shared ? text(env.TELNYX_FROM_NUMBER) || text(env.TELNYX_FROM) : ""),
    profileId: text(config.telnyxProfileId) || (shared ? text(env.TELNYX_PROFILE_ID) : "")
  }, http);
}

// src/utils/calendarBlocks.ts
var CALENDAR_BLOCK_LABEL = "\u05D7\u05D5\u05E4\u05E9 / \u05D4\u05E4\u05E1\u05E7\u05D4";
function publicBusyAppointment(id, data) {
  return {
    id,
    appointment_date: data.appointment_date,
    start_time: data.start_time,
    end_time: data.end_time,
    status: "active",
    customer_name: data.customer_phone === "\u05D7\u05E1\u05D9\u05DE\u05EA \u05D9\u05D5\u05DE\u05DF" ? CALENDAR_BLOCK_LABEL : "\u05EA\u05E4\u05D5\u05E1",
    customer_phone: "",
    service_id: 0,
    service_name: "",
    price: 0,
    notes: ""
  };
}

// src/utils/businessAdminIcons.ts
var BUSINESS_ICON_SYMBOLS = [
  {
    "id": "nails",
    "label": "\u05D1\u05E7\u05D1\u05D5\u05E7 \u05DC\u05E7",
    "category": "nails"
  },
  {
    "id": "nailpolish",
    "label": "\u05DE\u05D1\u05E8\u05E9\u05EA \u05DC\u05E7",
    "category": "nails"
  },
  {
    "id": "nailhand",
    "label": "\u05D9\u05D3 \u05DE\u05D8\u05D5\u05E4\u05D7\u05EA",
    "category": "nails"
  },
  {
    "id": "nailfile",
    "label": "\u05E6\u05D9\u05E4\u05D5\u05E8\u05DF \u05E9\u05E7\u05D3",
    "category": "nails"
  },
  {
    "id": "naillamp",
    "label": "\u05E4\u05E8\u05E0\u05E5\u05F3 \u05DE\u05E8\u05D5\u05D1\u05E2",
    "category": "nails"
  },
  {
    "id": "naildrop",
    "label": "\u05E6\u05D9\u05E4\u05D5\u05E8\u05E0\u05D9 \u05D1\u05DC\u05E8\u05D9\u05E0\u05D4",
    "category": "nails"
  },
  {
    "id": "nailbrush",
    "label": "\u05E4\u05E6\u05D9\u05E8\u05D4 \u05DE\u05E7\u05E6\u05D5\u05E2\u05D9\u05EA",
    "category": "nails"
  },
  {
    "id": "nailcolor",
    "label": "\u05DE\u05E0\u05D5\u05E8\u05EA \u05D2\u05F3\u05DC",
    "category": "nails"
  },
  {
    "id": "nailgem",
    "label": "\u05E4\u05D3\u05D9\u05E7\u05D5\u05E8",
    "category": "nails"
  },
  {
    "id": "nailflower",
    "label": "\u05DB\u05DC\u05D9 \u05E2\u05D9\u05D8\u05D5\u05E8",
    "category": "nails"
  },
  {
    "id": "nailsparkles",
    "label": "\u05E9\u05DE\u05DF \u05E7\u05D5\u05D8\u05D9\u05E7\u05D5\u05DC\u05D4",
    "category": "nails"
  },
  {
    "id": "nailheart",
    "label": "\u05E6\u05D9\u05E4\u05D5\u05E8\u05DF \u05E2\u05DD \u05E4\u05E8\u05D7",
    "category": "nails"
  },
  {
    "id": "nailwand",
    "label": "\u05D1\u05E7\u05D1\u05D5\u05E7 \u05DC\u05E7 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "nails"
  },
  {
    "id": "nailleaf",
    "label": "\u05DE\u05D1\u05E8\u05E9\u05EA \u05DC\u05E7 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "nails"
  },
  {
    "id": "nailcircle",
    "label": "\u05D9\u05D3 \u05DE\u05D8\u05D5\u05E4\u05D7\u05EA \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "nails"
  },
  {
    "id": "nailbadge",
    "label": "\u05E6\u05D9\u05E4\u05D5\u05E8\u05DF \u05E9\u05E7\u05D3 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "nails"
  },
  {
    "id": "nailfan",
    "label": "\u05E4\u05E8\u05E0\u05E5\u05F3 \u05DE\u05E8\u05D5\u05D1\u05E2 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "nails"
  },
  {
    "id": "nailshape",
    "label": "\u05E6\u05D9\u05E4\u05D5\u05E8\u05E0\u05D9 \u05D1\u05DC\u05E8\u05D9\u05E0\u05D4 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "nails"
  },
  {
    "id": "nailmirror",
    "label": "\u05E4\u05E6\u05D9\u05E8\u05D4 \u05DE\u05E7\u05E6\u05D5\u05E2\u05D9\u05EA \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "nails"
  },
  {
    "id": "nailsun",
    "label": "\u05DE\u05E0\u05D5\u05E8\u05EA \u05D2\u05F3\u05DC \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "nails"
  },
  {
    "id": "nailpipette",
    "label": "\u05E4\u05D3\u05D9\u05E7\u05D5\u05E8 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "nails"
  },
  {
    "id": "naillayers",
    "label": "\u05DB\u05DC\u05D9 \u05E2\u05D9\u05D8\u05D5\u05E8 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "nails"
  },
  {
    "id": "nailhandheart",
    "label": "\u05E9\u05DE\u05DF \u05E7\u05D5\u05D8\u05D9\u05E7\u05D5\u05DC\u05D4 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "nails"
  },
  {
    "id": "nailglow",
    "label": "\u05E6\u05D9\u05E4\u05D5\u05E8\u05DF \u05E2\u05DD \u05E4\u05E8\u05D7 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "nails"
  },
  {
    "id": "scissors",
    "label": "\u05DE\u05E1\u05E4\u05E8\u05D9\u05D9\u05DD \u05E7\u05DC\u05D0\u05E1\u05D9\u05D5\u05EA",
    "category": "hair"
  },
  {
    "id": "comb",
    "label": "\u05DE\u05E1\u05E8\u05E7 \u05DE\u05E7\u05E6\u05D5\u05E2\u05D9",
    "category": "hair"
  },
  {
    "id": "hairdryer",
    "label": "\u05E4\u05DF",
    "category": "hair"
  },
  {
    "id": "hairbrush",
    "label": "\u05DE\u05D1\u05E8\u05E9\u05EA \u05E2\u05D2\u05D5\u05DC\u05D4",
    "category": "hair"
  },
  {
    "id": "barberpole",
    "label": "\u05DE\u05DB\u05D5\u05E0\u05EA \u05EA\u05E1\u05E4\u05D5\u05E8\u05EA",
    "category": "hair"
  },
  {
    "id": "hairwaves",
    "label": "\u05EA\u05E2\u05E8 \u05E1\u05E4\u05E8\u05D9\u05DD",
    "category": "hair"
  },
  {
    "id": "hairspray",
    "label": "\u05EA\u05DC\u05EA\u05DC\u05D9\u05DD",
    "category": "hair"
  },
  {
    "id": "hairmirror",
    "label": "\u05E9\u05D9\u05E2\u05E8 \u05D2\u05DC\u05D9",
    "category": "hair"
  },
  {
    "id": "hairface",
    "label": "\u05DE\u05D7\u05DC\u05D9\u05E7 \u05E9\u05D9\u05E2\u05E8",
    "category": "hair"
  },
  {
    "id": "hairlayers",
    "label": "\u05E7\u05E2\u05E8\u05EA \u05E6\u05D1\u05E2",
    "category": "hair"
  },
  {
    "id": "hairshine",
    "label": "\u05DB\u05D9\u05E1\u05D0 \u05DE\u05E1\u05E4\u05E8\u05D4",
    "category": "hair"
  },
  {
    "id": "hairstraightener",
    "label": "\u05DE\u05E1\u05E4\u05E8\u05D9\u05D9\u05DD \u05D5\u05DE\u05E1\u05E8\u05E7",
    "category": "hair"
  },
  {
    "id": "haircurl",
    "label": "\u05DE\u05E1\u05E4\u05E8\u05D9\u05D9\u05DD \u05E7\u05DC\u05D0\u05E1\u05D9\u05D5\u05EA \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "hair"
  },
  {
    "id": "hairtrim",
    "label": "\u05DE\u05E1\u05E8\u05E7 \u05DE\u05E7\u05E6\u05D5\u05E2\u05D9 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "hair"
  },
  {
    "id": "haircolor",
    "label": "\u05E4\u05DF \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "hair"
  },
  {
    "id": "haircare",
    "label": "\u05DE\u05D1\u05E8\u05E9\u05EA \u05E2\u05D2\u05D5\u05DC\u05D4 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "hair"
  },
  {
    "id": "hairfan",
    "label": "\u05DE\u05DB\u05D5\u05E0\u05EA \u05EA\u05E1\u05E4\u05D5\u05E8\u05EA \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "hair"
  },
  {
    "id": "hairflower",
    "label": "\u05EA\u05E2\u05E8 \u05E1\u05E4\u05E8\u05D9\u05DD \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "hair"
  },
  {
    "id": "hairstyle",
    "label": "\u05EA\u05DC\u05EA\u05DC\u05D9\u05DD \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "hair"
  },
  {
    "id": "hairpart",
    "label": "\u05E9\u05D9\u05E2\u05E8 \u05D2\u05DC\u05D9 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "hair"
  },
  {
    "id": "hairclip",
    "label": "\u05DE\u05D7\u05DC\u05D9\u05E7 \u05E9\u05D9\u05E2\u05E8 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "hair"
  },
  {
    "id": "hairwash",
    "label": "\u05E7\u05E2\u05E8\u05EA \u05E6\u05D1\u05E2 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "hair"
  },
  {
    "id": "haircurlers",
    "label": "\u05DB\u05D9\u05E1\u05D0 \u05DE\u05E1\u05E4\u05E8\u05D4 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "hair"
  },
  {
    "id": "hairglow",
    "label": "\u05DE\u05E1\u05E4\u05E8\u05D9\u05D9\u05DD \u05D5\u05DE\u05E1\u05E8\u05E7 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "hair"
  },
  {
    "id": "massagehands",
    "label": "\u05D0\u05D1\u05E0\u05D9\u05DD \u05D7\u05DE\u05D5\u05EA",
    "category": "massage"
  },
  {
    "id": "massagestones",
    "label": "\u05E2\u05D9\u05E1\u05D5\u05D9 \u05D2\u05D1",
    "category": "massage"
  },
  {
    "id": "massageoil",
    "label": "\u05DE\u05D9\u05D8\u05EA \u05D8\u05D9\u05E4\u05D5\u05DC\u05D9\u05DD",
    "category": "massage"
  },
  {
    "id": "candle",
    "label": "\u05E9\u05DE\u05DF \u05E2\u05D9\u05E1\u05D5\u05D9",
    "category": "massage"
  },
  {
    "id": "lotus",
    "label": "\u05E0\u05E8 \u05D0\u05E8\u05D5\u05DE\u05D8\u05D9",
    "category": "massage"
  },
  {
    "id": "massgewaves",
    "label": "\u05DB\u05D3\u05D5\u05E8 \u05E6\u05DE\u05D7\u05D9 \u05DE\u05E8\u05E4\u05D0",
    "category": "massage"
  },
  {
    "id": "spaBath",
    "label": "\u05E7\u05E2\u05E8\u05EA \u05E1\u05E4\u05D0",
    "category": "massage"
  },
  {
    "id": "spaShower",
    "label": "\u05D9\u05D3\u05D9\u05D9\u05DD \u05DE\u05D8\u05E4\u05DC\u05D5\u05EA",
    "category": "massage"
  },
  {
    "id": "spaBubbles",
    "label": "\u05E8\u05E4\u05DC\u05E7\u05E1\u05D5\u05DC\u05D5\u05D2\u05D9\u05D4",
    "category": "massage"
  },
  {
    "id": "spaLeaf",
    "label": "\u05E6\u05D5\u05D5\u05D0\u05E8 \u05D5\u05DB\u05EA\u05E4\u05D9\u05D9\u05DD",
    "category": "massage"
  },
  {
    "id": "spaHeart",
    "label": "\u05DC\u05D5\u05D8\u05D5\u05E1 \u05E1\u05E4\u05D0",
    "category": "massage"
  },
  {
    "id": "spaFan",
    "label": "\u05DE\u05D2\u05D1\u05EA \u05DE\u05D2\u05D5\u05DC\u05D2\u05DC\u05EA",
    "category": "massage"
  },
  {
    "id": "spaMoon",
    "label": "\u05D0\u05D1\u05E0\u05D9\u05DD \u05D7\u05DE\u05D5\u05EA \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "massage"
  },
  {
    "id": "spaSun",
    "label": "\u05E2\u05D9\u05E1\u05D5\u05D9 \u05D2\u05D1 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "massage"
  },
  {
    "id": "spaHands",
    "label": "\u05DE\u05D9\u05D8\u05EA \u05D8\u05D9\u05E4\u05D5\u05DC\u05D9\u05DD \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "massage"
  },
  {
    "id": "spaFace",
    "label": "\u05E9\u05DE\u05DF \u05E2\u05D9\u05E1\u05D5\u05D9 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "massage"
  },
  {
    "id": "spaWater",
    "label": "\u05E0\u05E8 \u05D0\u05E8\u05D5\u05DE\u05D8\u05D9 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "massage"
  },
  {
    "id": "spaGlow",
    "label": "\u05DB\u05D3\u05D5\u05E8 \u05E6\u05DE\u05D7\u05D9 \u05DE\u05E8\u05E4\u05D0 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "massage"
  },
  {
    "id": "spaAroma",
    "label": "\u05E7\u05E2\u05E8\u05EA \u05E1\u05E4\u05D0 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "massage"
  },
  {
    "id": "spaRoom",
    "label": "\u05D9\u05D3\u05D9\u05D9\u05DD \u05DE\u05D8\u05E4\u05DC\u05D5\u05EA \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "massage"
  },
  {
    "id": "spaCare",
    "label": "\u05E8\u05E4\u05DC\u05E7\u05E1\u05D5\u05DC\u05D5\u05D2\u05D9\u05D4 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "massage"
  },
  {
    "id": "spaCup",
    "label": "\u05E6\u05D5\u05D5\u05D0\u05E8 \u05D5\u05DB\u05EA\u05E4\u05D9\u05D9\u05DD \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "massage"
  },
  {
    "id": "spaNatural",
    "label": "\u05DC\u05D5\u05D8\u05D5\u05E1 \u05E1\u05E4\u05D0 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "massage"
  },
  {
    "id": "spaBalance",
    "label": "\u05DE\u05D2\u05D1\u05EA \u05DE\u05D2\u05D5\u05DC\u05D2\u05DC\u05EA \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "massage"
  },
  {
    "id": "face",
    "label": "\u05E4\u05E8\u05D5\u05E4\u05D9\u05DC \u05E4\u05E0\u05D9\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "lashes",
    "label": "\u05DE\u05E1\u05DB\u05EA \u05E4\u05E0\u05D9\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "brow",
    "label": "\u05E8\u05D9\u05E1\u05D9\u05DD \u05D0\u05E8\u05D5\u05DB\u05D9\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "makeupbrush",
    "label": "\u05E2\u05D9\u05E6\u05D5\u05D1 \u05D2\u05D1\u05D5\u05EA",
    "category": "cosmetics"
  },
  {
    "id": "lipstick",
    "label": "\u05E9\u05E4\u05EA\u05D9\u05D9\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "skincare",
    "label": "\u05E9\u05E4\u05EA\u05D5\u05DF",
    "category": "cosmetics"
  },
  {
    "id": "mirror",
    "label": "\u05DE\u05D1\u05E8\u05E9\u05EA \u05D0\u05D9\u05E4\u05D5\u05E8",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticEye",
    "label": "\u05E7\u05E8\u05DD \u05E4\u05E0\u05D9\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticPalette",
    "label": "\u05E1\u05E8\u05D5\u05DD \u05E4\u05E0\u05D9\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticWand",
    "label": "\u05E8\u05D5\u05DC\u05E8 \u05DC\u05E4\u05E0\u05D9\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticFlower",
    "label": "\u05DE\u05E8\u05D0\u05D4 \u05D9\u05D3\u05E0\u05D9\u05EA",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticGem",
    "label": "\u05D2\u05D5\u05D5\u05D0\u05E9\u05D4",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticBrush",
    "label": "\u05E4\u05E8\u05D5\u05E4\u05D9\u05DC \u05E4\u05E0\u05D9\u05DD \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticBottle",
    "label": "\u05DE\u05E1\u05DB\u05EA \u05E4\u05E0\u05D9\u05DD \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticSerum",
    "label": "\u05E8\u05D9\u05E1\u05D9\u05DD \u05D0\u05E8\u05D5\u05DB\u05D9\u05DD \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticFace",
    "label": "\u05E2\u05D9\u05E6\u05D5\u05D1 \u05D2\u05D1\u05D5\u05EA \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticSparkles",
    "label": "\u05E9\u05E4\u05EA\u05D9\u05D9\u05DD \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticHand",
    "label": "\u05E9\u05E4\u05EA\u05D5\u05DF \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticLeaf",
    "label": "\u05DE\u05D1\u05E8\u05E9\u05EA \u05D0\u05D9\u05E4\u05D5\u05E8 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticHeart",
    "label": "\u05E7\u05E8\u05DD \u05E4\u05E0\u05D9\u05DD \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticSun",
    "label": "\u05E1\u05E8\u05D5\u05DD \u05E4\u05E0\u05D9\u05DD \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticCheck",
    "label": "\u05E8\u05D5\u05DC\u05E8 \u05DC\u05E4\u05E0\u05D9\u05DD \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticShapes",
    "label": "\u05DE\u05E8\u05D0\u05D4 \u05D9\u05D3\u05E0\u05D9\u05EA \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "cosmeticDrop",
    "label": "\u05D2\u05D5\u05D5\u05D0\u05E9\u05D4 \u2014 \u05D7\u05D5\u05EA\u05DD",
    "category": "cosmetics"
  },
  {
    "id": "classicMirror",
    "label": "\u05DE\u05E8\u05D0\u05D4 \u05D0\u05D5\u05D1\u05DC\u05D9\u05EA",
    "category": "classic"
  },
  {
    "id": "flower",
    "label": "\u05E4\u05E8\u05D7 \u05E7\u05DE\u05DC\u05D9\u05D4",
    "category": "classic"
  },
  {
    "id": "classicLotus",
    "label": "\u05DC\u05D5\u05D8\u05D5\u05E1 \u05E2\u05D3\u05D9\u05DF",
    "category": "classic"
  },
  {
    "id": "diamond",
    "label": "\u05D9\u05D4\u05DC\u05D5\u05DD \u05D1\u05D7\u05D9\u05EA\u05D5\u05DA",
    "category": "classic"
  },
  {
    "id": "sparkle",
    "label": "\u05DB\u05D5\u05DB\u05D1 \u05D0\u05D5\u05E8",
    "category": "classic"
  },
  { "id": "nailsHandGem", "label": "\u05DE\u05E0\u05D9\u05E7\u05D5\u05E8 \u05EA\u05DB\u05E9\u05D9\u05D8\u05D9", "category": "nails" },
  { "id": "nailsPolishRose", "label": "\u05D1\u05E7\u05D1\u05D5\u05E7 \u05DC\u05E7 \u05D5\u05E8\u05D5\u05D3", "category": "nails" },
  { "id": "nailsHandSeal", "label": "\u05D9\u05D3 \u05DE\u05D8\u05D5\u05E4\u05D7\u05EA \u05D1\u05D6\u05D4\u05D1", "category": "nails" },
  { "id": "nailsBrushArt", "label": "\u05DE\u05D1\u05E8\u05E9\u05EA \u05D5\u05E2\u05D9\u05D8\u05D5\u05E8", "category": "nails" },
  { "id": "hairScissorsGem", "label": "\u05DE\u05E1\u05E4\u05E8\u05D9\u05D9\u05DD \u05D5\u05EA\u05DC\u05EA\u05DC", "category": "hair" },
  { "id": "hairCombCurls", "label": "\u05DE\u05E1\u05E8\u05E7 \u05D5\u05EA\u05DC\u05EA\u05DC\u05D9\u05DD", "category": "hair" },
  { "id": "hairDryer", "label": "\u05DE\u05D9\u05D9\u05D1\u05E9 \u05E9\u05D9\u05E2\u05E8", "category": "hair" },
  { "id": "hairBarberPole", "label": "\u05DE\u05E1\u05E4\u05E8\u05D9\u05D9\u05DD \u05D5\u05DE\u05D5\u05D8 \u05E1\u05E4\u05E8", "category": "hair" },
  { "id": "massageStoneHands", "label": "\u05D0\u05D1\u05E0\u05D9 \u05E2\u05D9\u05E1\u05D5\u05D9", "category": "massage" },
  { "id": "massageHands", "label": "\u05E2\u05D9\u05E1\u05D5\u05D9 \u05D2\u05D1", "category": "massage" },
  { "id": "massageOil", "label": "\u05E9\u05DE\u05DF \u05D5\u05DC\u05D1\u05E0\u05D3\u05E8", "category": "massage" },
  { "id": "massageTowels", "label": "\u05DE\u05D2\u05D1\u05D5\u05EA \u05D5\u05E1\u05E4\u05D0", "category": "massage" },
  { "id": "cosmeticsEye", "label": "\u05D0\u05D9\u05E4\u05D5\u05E8 \u05E2\u05D9\u05E0\u05D9\u05D9\u05DD", "category": "cosmetics" },
  { "id": "cosmeticsFace", "label": "\u05D8\u05D9\u05E4\u05D5\u05D7 \u05E4\u05E0\u05D9\u05DD", "category": "cosmetics" },
  { "id": "cosmeticsSkin", "label": "\u05D8\u05D9\u05E4\u05D5\u05D7 \u05D5\u05D6\u05D5\u05D4\u05E8", "category": "cosmetics" },
  { "id": "cosmeticsMakeup", "label": "\u05D0\u05D9\u05E4\u05D5\u05E8 \u05DE\u05E7\u05E6\u05D5\u05E2\u05D9", "category": "cosmetics" }
];
var LEGACY_BUSINESS_ICON_SYMBOLS = [
  {
    "id": "crown",
    "label": "\u05DB\u05EA\u05E8",
    "glyph": "\u{1F451}"
  },
  {
    "id": "butterfly",
    "label": "\u05E4\u05E8\u05E4\u05E8",
    "glyph": "\u{1F98B}"
  },
  {
    "id": "leaf",
    "label": "\u05E2\u05DC\u05D4",
    "glyph": "\u{1F33F}"
  },
  {
    "id": "moon",
    "label": "\u05D9\u05E8\u05D7",
    "glyph": "\u{1F319}"
  },
  {
    "id": "sun",
    "label": "\u05E9\u05DE\u05E9",
    "glyph": "\u2600\uFE0F"
  },
  {
    "id": "heart",
    "label": "\u05DC\u05D1",
    "glyph": "\u{1F496}"
  },
  {
    "id": "hibiscus",
    "label": "\u05D4\u05D9\u05D1\u05D9\u05E1\u05E7\u05D5\u05E1",
    "glyph": "\u{1F33A}"
  },
  {
    "id": "bouquet",
    "label": "\u05D6\u05E8 \u05E4\u05E8\u05D7\u05D9\u05DD",
    "glyph": "\u{1F490}"
  },
  {
    "id": "palette",
    "label": "\u05E4\u05DC\u05D8\u05D4",
    "glyph": "\u{1F3A8}"
  },
  {
    "id": "lavender",
    "label": "\u05DC\u05D1\u05E0\u05D3\u05E8",
    "glyph": "\u{1FABB}"
  },
  {
    "id": "sunflower",
    "label": "\u05D7\u05DE\u05E0\u05D9\u05D9\u05D4",
    "glyph": "\u{1F33B}"
  },
  {
    "id": "shell",
    "label": "\u05E6\u05D3\u05E3",
    "glyph": "\u{1F41A}"
  },
  {
    "id": "peacock",
    "label": "\u05D8\u05D5\u05D5\u05E1",
    "glyph": "\u{1F99A}"
  },
  {
    "id": "eye",
    "label": "\u05E2\u05D9\u05DF \u05D8\u05D5\u05D1\u05D4",
    "glyph": "\u{1F9FF}"
  },
  {
    "id": "music",
    "label": "\u05DE\u05D5\u05D6\u05D9\u05E7\u05D4",
    "glyph": "\u{1F3BC}"
  },
  {
    "id": "wand",
    "label": "\u05E9\u05E8\u05D1\u05D9\u05D8",
    "glyph": "\u{1FA84}"
  },
  {
    "id": "star",
    "label": "\u05DB\u05D5\u05DB\u05D1",
    "glyph": "\u2B50"
  },
  {
    "id": "orange",
    "label": "\u05EA\u05E4\u05D5\u05D6",
    "glyph": "\u{1F34A}"
  }
];
var BUSINESS_ICON_COLORS = [
  {
    "id": "purple",
    "label": "\u05E1\u05D2\u05D5\u05DC",
    "value": "#6d28d9"
  },
  {
    "id": "pink",
    "label": "\u05D5\u05E8\u05D5\u05D3",
    "value": "#be185d"
  },
  {
    "id": "teal",
    "label": "\u05D8\u05D5\u05E8\u05E7\u05D9\u05D6",
    "value": "#0f766e"
  },
  {
    "id": "blue",
    "label": "\u05DB\u05D7\u05D5\u05DC",
    "value": "#1d4ed8"
  },
  {
    "id": "red",
    "label": "\u05D0\u05D3\u05D5\u05DD",
    "value": "#b91c1c"
  },
  {
    "id": "orange",
    "label": "\u05DB\u05EA\u05D5\u05DD",
    "value": "#c2410c"
  },
  {
    "id": "green",
    "label": "\u05D9\u05E8\u05D5\u05E7",
    "value": "#15803d"
  },
  {
    "id": "gold",
    "label": "\u05D6\u05D4\u05D1",
    "value": "#a16207"
  },
  {
    "id": "wine",
    "label": "\u05D1\u05D5\u05E8\u05D3\u05D5",
    "value": "#881337"
  },
  {
    "id": "indigo",
    "label": "\u05D0\u05D9\u05E0\u05D3\u05D9\u05D2\u05D5",
    "value": "#4338ca"
  },
  {
    "id": "mint",
    "label": "\u05DE\u05E0\u05D8\u05D4",
    "value": "#047857"
  },
  {
    "id": "peach",
    "label": "\u05D0\u05E4\u05E8\u05E1\u05E7",
    "value": "#ea580c"
  },
  {
    "id": "slate",
    "label": "\u05D0\u05E4\u05D5\u05E8",
    "value": "#334155"
  },
  {
    "id": "black",
    "label": "\u05E9\u05D7\u05D5\u05E8",
    "value": "#18181b"
  },
  {
    "id": "cyan",
    "label": "\u05EA\u05DB\u05DC\u05EA",
    "value": "#0e7490"
  },
  {
    "id": "fuchsia",
    "label": "\u05E4\u05D5\u05E7\u05E1\u05D9\u05D4",
    "value": "#a21caf"
  }
];
var ICON_ART = {
  "nails": '<rect x="24" y="8" width="16" height="18" rx="3"/><rect x="19" y="27" width="26" height="27" rx="7"/><path d="M25 34v12M25 50h14M29 12v10M35 12v10"/>',
  "nailpolish": '<path d="M18 49c2-12 6-20 14-28l9 9c-8 8-16 14-23 19Z M31 20 40 7l10 9-9 13 M24 36l7 6M17 54c8 1 17-1 24-7"/>',
  "nailhand": '<path d="M22 56c-7-9-11-16-12-22-1-4 4-5 6-1l5 8V17c0-6 7-6 7 0v17-24c0-6 7-6 7 0v24-20c0-6 7-6 7 0v22-14c0-6 7-6 7 0v20c0 6-3 10-6 14 M23 17h3M30 10h3M37 14h3M44 22h3"/>',
  "nailfile": '<path d="M21 47V26c0-10 6-17 11-21 5 4 11 11 11 21v21c0 10-22 10-22 0Z M23 21c5 5 13 5 18 0M26 44v-9"/>',
  "naillamp": '<path d="M21 13q11-5 22 0v34c0 12-22 12-22 0Z M21 21q11 5 22 0M26 31v12"/>',
  "naildrop": '<path d="M20 20 26 7h12l6 13-3 30q-9 9-18 0Z M22 20q10 4 20 0M27 32v12"/>',
  "nailbrush": '<g transform="rotate(35 32 32)"><rect x="26" y="7" width="12" height="50" rx="6"/><path d="M29 20h6M29 25h6M29 30h6M29 35h6M29 40h6M29 45h6"/></g>',
  "nailcolor": '<path d="M9 45V33c0-13 9-21 23-21s23 8 23 21v12H9Z M15 45V33q17-12 34 0v12M24 18h16M13 51h38M24 37v4M32 36v5M40 37v4"/>',
  "nailgem": '<path d="M24 53c-12-3-9-14-2-23 5-7 4-16 7-20 3-5 8-2 7 3l-1 15c8 4 12 10 12 17 0 10-14 12-23 8Z M29 13h5M22 43q7-6 17 0"/><circle cx="43" cy="19" r="3"/><circle cx="49" cy="25" r="2.6"/><circle cx="52" cy="32" r="2.2"/>',
  "nailflower": '<path d="M16 49 44 17M20 52 48 20M17 48l5 4M42 18l6 4"/><circle cx="49" cy="13" r="3"/><circle cx="14" cy="54" r="2"/><path d="M16 17v8M12 21h8M35 44v10M30 49h10"/>',
  "nailsparkles": '<rect x="22" y="27" width="20" height="27" rx="5"/><path d="M25 27V17h14v10M28 17V8h8v9M32 33c-9 11-7 15 0 15s9-4 0-15Z"/>',
  "nailheart": '<path d="M20 46V25q0-17 12-19 12 2 12 19v21q0 10-12 10T20 46Z M24 18h16"/><circle cx="32" cy="36" r="2"/><path d="M30 34c-7-10 6-10 4 0 10-7 10 6 0 4 7 10-6 10-4 0-10 7-10-6 0-4Z"/>',
  "nailwand": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><rect x="24" y="8" width="16" height="18" rx="3"/><rect x="19" y="27" width="26" height="27" rx="7"/><path d="M25 34v12M25 50h14M29 12v10M35 12v10"/></g>',
  "nailleaf": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M18 49c2-12 6-20 14-28l9 9c-8 8-16 14-23 19Z M31 20 40 7l10 9-9 13 M24 36l7 6M17 54c8 1 17-1 24-7"/></g>',
  "nailcircle": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M22 56c-7-9-11-16-12-22-1-4 4-5 6-1l5 8V17c0-6 7-6 7 0v17-24c0-6 7-6 7 0v24-20c0-6 7-6 7 0v22-14c0-6 7-6 7 0v20c0 6-3 10-6 14 M23 17h3M30 10h3M37 14h3M44 22h3"/></g>',
  "nailbadge": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M21 47V26c0-10 6-17 11-21 5 4 11 11 11 21v21c0 10-22 10-22 0Z M23 21c5 5 13 5 18 0M26 44v-9"/></g>',
  "nailfan": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M21 13q11-5 22 0v34c0 12-22 12-22 0Z M21 21q11 5 22 0M26 31v12"/></g>',
  "nailshape": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M20 20 26 7h12l6 13-3 30q-9 9-18 0Z M22 20q10 4 20 0M27 32v12"/></g>',
  "nailmirror": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><g transform="rotate(35 32 32)"><rect x="26" y="7" width="12" height="50" rx="6"/><path d="M29 20h6M29 25h6M29 30h6M29 35h6M29 40h6M29 45h6"/></g></g>',
  "nailsun": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M9 45V33c0-13 9-21 23-21s23 8 23 21v12H9Z M15 45V33q17-12 34 0v12M24 18h16M13 51h38M24 37v4M32 36v5M40 37v4"/></g>',
  "nailpipette": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M24 53c-12-3-9-14-2-23 5-7 4-16 7-20 3-5 8-2 7 3l-1 15c8 4 12 10 12 17 0 10-14 12-23 8Z M29 13h5M22 43q7-6 17 0"/><circle cx="43" cy="19" r="3"/><circle cx="49" cy="25" r="2.6"/><circle cx="52" cy="32" r="2.2"/></g>',
  "naillayers": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M16 49 44 17M20 52 48 20M17 48l5 4M42 18l6 4"/><circle cx="49" cy="13" r="3"/><circle cx="14" cy="54" r="2"/><path d="M16 17v8M12 21h8M35 44v10M30 49h10"/></g>',
  "nailhandheart": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><rect x="22" y="27" width="20" height="27" rx="5"/><path d="M25 27V17h14v10M28 17V8h8v9M32 33c-9 11-7 15 0 15s9-4 0-15Z"/></g>',
  "nailglow": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M20 46V25q0-17 12-19 12 2 12 19v21q0 10-12 10T20 46Z M24 18h16"/><circle cx="32" cy="36" r="2"/><path d="M30 34c-7-10 6-10 4 0 10-7 10 6 0 4 7 10-6 10-4 0-10 7-10-6 0-4Z"/></g>',
  "scissors": '<circle cx="20" cy="46" r="7"/><circle cx="43" cy="46" r="7"/><path d="M24 40 45 8c2 11-2 19-10 27M39 40 18 8c-2 11 2 19 10 27"/><circle cx="32" cy="30" r="1.5"/>',
  "comb": '<g transform="rotate(-25 32 32)"><rect x="9" y="21" width="46" height="9" rx="3"/><path d="M13 30v14M19 30v14M25 30v14M31 30v14M37 30v14M43 30v14M49 30v14"/></g>',
  "hairdryer": '<path d="M13 17h20c12 0 18 6 18 14s-6 14-18 14H13V17Z M13 23H7v16h6M26 45l3 12h11l-5-12M52 23l5-3M54 31h6M52 39l5 3"/><circle cx="34" cy="31" r="7"/><path d="M31 27v8M37 27v8"/>',
  "hairbrush": '<rect x="21" y="8" width="22" height="29" rx="9"/><path d="M27 37v18h10V37M17 15h4M17 22h4M17 29h4M43 15h4M43 22h4M43 29h4M27 15v15M32 13v19M37 15v15"/>',
  "barberpole": '<rect x="22" y="21" width="20" height="34" rx="6"/><path d="M22 21V11h20v10M25 6v5M30 6v5M35 6v5M40 6v5M22 28h20"/><rect x="29" y="35" width="6" height="10" rx="2"/>',
  "hairwaves": '<path d="M13 46 43 11q7-5 10 1L28 43M20 40 8 53q-2 6 4 5l20-17M32 39l-5-4M44 13l5 4"/><circle cx="22" cy="43" r="1.5"/>',
  "hairspray": '<path d="M44 9c-30-5-34 18-20 24 13 6 24-8 13-14-9-5-16 9-8 17 5 5 14 8 11 15-3 6-11 7-17 3M38 7c14 5 19 17 11 26M20 36c-9 3-9 14-3 20"/>',
  "hairmirror": '<path d="M18 54C4 27 17 9 33 9c18 0 26 24 13 43M25 53c-8-14-8-31 1-37M32 54c-7-14-7-28 2-37M40 52c-7-12-7-24 2-30M13 39c7 5 9 10 9 17"/>',
  "hairface": '<g transform="rotate(-25 32 32)"><path d="M25 55V9h7v42q0 6-7 4Z M32 51 43 9l7 2-11 42q-2 6-7-2Z M27 15v23M43 16l-6 22"/></g>',
  "hairlayers": '<path d="M10 30h44c0 16-8 23-22 23S10 46 10 30Z M7 30h50M19 23l15-17 7 5-16 19M32 9l6 5M23 42q6 6 15 3"/>',
  "hairshine": '<rect x="18" y="10" width="28" height="22" rx="5"/><path d="M18 26H9v15h46V26h-9M15 41v5h34v-5M32 46v10M22 56h20M24 17h16"/>',
  "hairstraightener": '<path d="M11 10h42v7H11ZM16 17v9M23 17v9M30 17v9M37 17v9M44 17v9M51 17v9M23 46 44 28M39 46 20 28"/><circle cx="19" cy="50" r="5"/><circle cx="43" cy="50" r="5"/>',
  "haircurl": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><circle cx="20" cy="46" r="7"/><circle cx="43" cy="46" r="7"/><path d="M24 40 45 8c2 11-2 19-10 27M39 40 18 8c-2 11 2 19 10 27"/><circle cx="32" cy="30" r="1.5"/></g>',
  "hairtrim": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><g transform="rotate(-25 32 32)"><rect x="9" y="21" width="46" height="9" rx="3"/><path d="M13 30v14M19 30v14M25 30v14M31 30v14M37 30v14M43 30v14M49 30v14"/></g></g>',
  "haircolor": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M13 17h20c12 0 18 6 18 14s-6 14-18 14H13V17Z M13 23H7v16h6M26 45l3 12h11l-5-12M52 23l5-3M54 31h6M52 39l5 3"/><circle cx="34" cy="31" r="7"/><path d="M31 27v8M37 27v8"/></g>',
  "haircare": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><rect x="21" y="8" width="22" height="29" rx="9"/><path d="M27 37v18h10V37M17 15h4M17 22h4M17 29h4M43 15h4M43 22h4M43 29h4M27 15v15M32 13v19M37 15v15"/></g>',
  "hairfan": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><rect x="22" y="21" width="20" height="34" rx="6"/><path d="M22 21V11h20v10M25 6v5M30 6v5M35 6v5M40 6v5M22 28h20"/><rect x="29" y="35" width="6" height="10" rx="2"/></g>',
  "hairflower": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M13 46 43 11q7-5 10 1L28 43M20 40 8 53q-2 6 4 5l20-17M32 39l-5-4M44 13l5 4"/><circle cx="22" cy="43" r="1.5"/></g>',
  "hairstyle": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M44 9c-30-5-34 18-20 24 13 6 24-8 13-14-9-5-16 9-8 17 5 5 14 8 11 15-3 6-11 7-17 3M38 7c14 5 19 17 11 26M20 36c-9 3-9 14-3 20"/></g>',
  "hairpart": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M18 54C4 27 17 9 33 9c18 0 26 24 13 43M25 53c-8-14-8-31 1-37M32 54c-7-14-7-28 2-37M40 52c-7-12-7-24 2-30M13 39c7 5 9 10 9 17"/></g>',
  "hairclip": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><g transform="rotate(-25 32 32)"><path d="M25 55V9h7v42q0 6-7 4Z M32 51 43 9l7 2-11 42q-2 6-7-2Z M27 15v23M43 16l-6 22"/></g></g>',
  "hairwash": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M10 30h44c0 16-8 23-22 23S10 46 10 30Z M7 30h50M19 23l15-17 7 5-16 19M32 9l6 5M23 42q6 6 15 3"/></g>',
  "haircurlers": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><rect x="18" y="10" width="28" height="22" rx="5"/><path d="M18 26H9v15h46V26h-9M15 41v5h34v-5M32 46v10M22 56h20M24 17h16"/></g>',
  "hairglow": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M11 10h42v7H11ZM16 17v9M23 17v9M30 17v9M37 17v9M44 17v9M51 17v9M23 46 44 28M39 46 20 28"/><circle cx="19" cy="50" r="5"/><circle cx="43" cy="50" r="5"/></g>',
  "massagehands": '<path d="M12 47c0-10 40-10 40 0s-40 10-40 0Z M18 34c0-9 28-9 28 0s-28 9-28 0Z M24 22c0-7 16-7 16 0s-16 7-16 0Z M25 8q-4 3 0 6M34 5q-4 4 0 8M42 8q-4 3 0 6"/>',
  "massagestones": '<path d="M9 49q12-20 27-18l17 6M14 52h41M15 9l12 10 5 10M24 8l9 11 4 10M38 9 32 21M48 12 39 26M19 40q12-11 27-2"/><circle cx="51" cy="29" r="5"/>',
  "massageoil": '<rect x="9" y="29" width="46" height="13" rx="4"/><path d="M14 42v13M50 42v13M14 49h36M12 29v-5h13v5M34 12q-5 4 0 8M44 9q-5 4 0 8"/>',
  "candle": '<rect x="21" y="26" width="22" height="29" rx="6"/><path d="M26 26V15h12v11M28 15V8h16M32 33c-9 10-7 15 0 15s9-5 0-15Z"/>',
  "lotus": '<path d="M20 30h24v24H20ZM16 55h32M32 27c-11-6-2-14 0-20 3 6 10 14 0 20Z M26 35v12M24 30q8 4 16 0"/>',
  "massgewaves": '<path d="M26 23 23 9q9 4 18 0l-3 14M24 23h16v6H24ZM25 29c-19 14-13 27 7 27s26-13 7-27M30 12v9M35 12v9M25 36q-9 8-2 13"/>',
  "spaBath": '<path d="M9 31h46c-2 14-10 23-23 23S11 45 9 31Z M15 40h34M23 24c-8-8 8-7 0-15M33 24c-8-8 8-7 0-15M43 24c-8-8 8-7 0-15M24 56h16"/>',
  "spaShower": '<path d="M8 46c6-7 10-13 15-13l10 4c3 2 1 5-2 5l-8-2M8 56l18-8 19-2c7-2 11-8 12-13M56 20c-6 7-10 13-15 13l-10-4c-3-2-1-5 2-5l8 2M56 10l-18 8-19 2C12 22 8 28 7 33"/>',
  "spaBubbles": '<path d="M23 54c-11-3-8-14-2-23 6-8 3-16 7-21 3-4 9-1 7 5l-1 13c9 5 14 12 11 21-2 8-15 8-22 5Z"/><circle cx="28" cy="34" r="2"/><circle cx="25" cy="44" r="2"/><circle cx="35" cy="48" r="2"/><path d="M43 12h8M47 8v8M43 22h8M47 18v8"/>',
  "spaLeaf": '<path d="M22 10q-3 13 5 19v7L9 43v11M42 10q3 13-5 19v7l18 7v11M22 40q10 8 20 0M18 47l-1 7M46 47l1 7M26 12q6-6 12 0"/>',
  "spaHeart": '<path d="M32 48C18 37 18 23 32 9c14 14 14 28 0 39Z M32 48C15 49 8 38 8 24c14 2 23 11 24 24Z M32 48c17 1 24-10 24-24-14 2-23 11-24 24Z M17 54h30"/>',
  "spaFan": '<path d="M16 24h29c17 0 17 28 0 28H16C-1 52-1 24 16 24Z M45 31c-10 0-10 14 0 14 5 0 5-7 0-7M17 18h27M22 12h17M13 31q-8 7 0 14"/>',
  "spaMoon": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M12 47c0-10 40-10 40 0s-40 10-40 0Z M18 34c0-9 28-9 28 0s-28 9-28 0Z M24 22c0-7 16-7 16 0s-16 7-16 0Z M25 8q-4 3 0 6M34 5q-4 4 0 8M42 8q-4 3 0 6"/></g>',
  "spaSun": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M9 49q12-20 27-18l17 6M14 52h41M15 9l12 10 5 10M24 8l9 11 4 10M38 9 32 21M48 12 39 26M19 40q12-11 27-2"/><circle cx="51" cy="29" r="5"/></g>',
  "spaHands": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><rect x="9" y="29" width="46" height="13" rx="4"/><path d="M14 42v13M50 42v13M14 49h36M12 29v-5h13v5M34 12q-5 4 0 8M44 9q-5 4 0 8"/></g>',
  "spaFace": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><rect x="21" y="26" width="22" height="29" rx="6"/><path d="M26 26V15h12v11M28 15V8h16M32 33c-9 10-7 15 0 15s9-5 0-15Z"/></g>',
  "spaWater": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M20 30h24v24H20ZM16 55h32M32 27c-11-6-2-14 0-20 3 6 10 14 0 20Z M26 35v12M24 30q8 4 16 0"/></g>',
  "spaGlow": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M26 23 23 9q9 4 18 0l-3 14M24 23h16v6H24ZM25 29c-19 14-13 27 7 27s26-13 7-27M30 12v9M35 12v9M25 36q-9 8-2 13"/></g>',
  "spaAroma": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M9 31h46c-2 14-10 23-23 23S11 45 9 31Z M15 40h34M23 24c-8-8 8-7 0-15M33 24c-8-8 8-7 0-15M43 24c-8-8 8-7 0-15M24 56h16"/></g>',
  "spaRoom": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M8 46c6-7 10-13 15-13l10 4c3 2 1 5-2 5l-8-2M8 56l18-8 19-2c7-2 11-8 12-13M56 20c-6 7-10 13-15 13l-10-4c-3-2-1-5 2-5l8 2M56 10l-18 8-19 2C12 22 8 28 7 33"/></g>',
  "spaCare": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M23 54c-11-3-8-14-2-23 6-8 3-16 7-21 3-4 9-1 7 5l-1 13c9 5 14 12 11 21-2 8-15 8-22 5Z"/><circle cx="28" cy="34" r="2"/><circle cx="25" cy="44" r="2"/><circle cx="35" cy="48" r="2"/><path d="M43 12h8M47 8v8M43 22h8M47 18v8"/></g>',
  "spaCup": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M22 10q-3 13 5 19v7L9 43v11M42 10q3 13-5 19v7l18 7v11M22 40q10 8 20 0M18 47l-1 7M46 47l1 7M26 12q6-6 12 0"/></g>',
  "spaNatural": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M32 48C18 37 18 23 32 9c14 14 14 28 0 39Z M32 48C15 49 8 38 8 24c14 2 23 11 24 24Z M32 48c17 1 24-10 24-24-14 2-23 11-24 24Z M17 54h30"/></g>',
  "spaBalance": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M16 24h29c17 0 17 28 0 28H16C-1 52-1 24 16 24Z M45 31c-10 0-10 14 0 14 5 0 5-7 0-7M17 18h27M22 12h17M13 31q-8 7 0 14"/></g>',
  "face": '<path d="M15 54c4-7 10-8 16-9V35c-8-4-11-12-8-20 5-13 25-11 27 3l-4 9 4 5-7 2c0 10-4 13-12 11M23 15c8 6 16 5 25 0M37 26h4M41 38h-5"/>',
  "lashes": '<path d="M13 27c0-27 38-27 38 0 0 18-11 29-19 29S13 45 13 27Z M19 27q5-5 10 0M35 27q5-5 10 0M29 32l-2 8h8M25 46q7 4 14 0M18 16q14 8 28 0"/>',
  "brow": '<path d="M11 26q21 24 42 0M13 29l-5 6M19 35l-3 8M27 39l-1 9M36 39l1 9M45 35l3 8M51 29l5 6M16 18q16-8 32 0"/>',
  "makeupbrush": '<path d="M8 30q19-20 46-9-20-4-42 15Z M14 44q17-11 34-1M23 15l3 5M32 12l1 6M41 13l-1 6"/>',
  "lipstick": '<path d="M7 32c11-3 14-16 25-7 11-9 14 4 25 7-15 3-35 3-50 0Z M7 32c14 25 36 25 50 0M17 34q15 10 30 0"/>',
  "skincare": '<rect x="22" y="36" width="20" height="20" rx="2"/><path d="M25 36V19l14-9v26M25 25h14M22 43h20M28 48v4"/>',
  "mirror": '<path d="M26 34h12l-2 22h-8l-2-22Z M26 34c-10-8-11-16-4-25 5 4 15 4 20 0 7 9 6 17-4 25M24 26h16M28 17l2 8M35 17l-1 8"/>',
  "cosmeticEye": '<rect x="14" y="26" width="36" height="27" rx="6"/><rect x="16" y="18" width="32" height="8" rx="2"/><path d="M14 34h36M25 44h14M23 13q9-7 18-2"/>',
  "cosmeticPalette": '<rect x="21" y="28" width="22" height="27" rx="5"/><path d="M26 28V18h12v10M28 18V8h8v10M21 38h22M28 45h8M49 13c-5 7-5 10 0 10s5-3 0-10Z"/>',
  "cosmeticWand": '<rect x="15" y="12" width="34" height="14" rx="6"/><path d="M12 17v14h40V17M32 31v8M28 39h8v16h-8Z M23 15v8M42 15v8"/>',
  "cosmeticFlower": '<path d="M32 9c-24 0-24 31 0 31s24-31 0-31Z M27 40v14h10V40M23 21l8-7M24 29l17-14"/>',
  "cosmeticGem": '<path d="M14 18c3-12 16-10 18-4 7-9 22-2 21 8-2 10-13 24-27 31-10 4-16-5-11-14 4-7-6-12-1-21Z M23 24q3-8 8-5M23 43q12-8 19-20"/>',
  "cosmeticBrush": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M15 54c4-7 10-8 16-9V35c-8-4-11-12-8-20 5-13 25-11 27 3l-4 9 4 5-7 2c0 10-4 13-12 11M23 15c8 6 16 5 25 0M37 26h4M41 38h-5"/></g>',
  "cosmeticBottle": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M13 27c0-27 38-27 38 0 0 18-11 29-19 29S13 45 13 27Z M19 27q5-5 10 0M35 27q5-5 10 0M29 32l-2 8h8M25 46q7 4 14 0M18 16q14 8 28 0"/></g>',
  "cosmeticSerum": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M11 26q21 24 42 0M13 29l-5 6M19 35l-3 8M27 39l-1 9M36 39l1 9M45 35l3 8M51 29l5 6M16 18q16-8 32 0"/></g>',
  "cosmeticFace": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M8 30q19-20 46-9-20-4-42 15Z M14 44q17-11 34-1M23 15l3 5M32 12l1 6M41 13l-1 6"/></g>',
  "cosmeticSparkles": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M7 32c11-3 14-16 25-7 11-9 14 4 25 7-15 3-35 3-50 0Z M7 32c14 25 36 25 50 0M17 34q15 10 30 0"/></g>',
  "cosmeticHand": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><rect x="22" y="36" width="20" height="20" rx="2"/><path d="M25 36V19l14-9v26M25 25h14M22 43h20M28 48v4"/></g>',
  "cosmeticLeaf": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M26 34h12l-2 22h-8l-2-22Z M26 34c-10-8-11-16-4-25 5 4 15 4 20 0 7 9 6 17-4 25M24 26h16M28 17l2 8M35 17l-1 8"/></g>',
  "cosmeticHeart": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><rect x="14" y="26" width="36" height="27" rx="6"/><rect x="16" y="18" width="32" height="8" rx="2"/><path d="M14 34h36M25 44h14M23 13q9-7 18-2"/></g>',
  "cosmeticSun": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><rect x="21" y="28" width="22" height="27" rx="5"/><path d="M26 28V18h12v10M28 18V8h8v10M21 38h22M28 45h8M49 13c-5 7-5 10 0 10s5-3 0-10Z"/></g>',
  "cosmeticCheck": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><rect x="15" y="12" width="34" height="14" rx="6"/><path d="M12 17v14h40V17M32 31v8M28 39h8v16h-8Z M23 15v8M42 15v8"/></g>',
  "cosmeticShapes": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M32 9c-24 0-24 31 0 31s24-31 0-31Z M27 40v14h10V40M23 21l8-7M24 29l17-14"/></g>',
  "cosmeticDrop": '<path d="M17 7a28 28 0 1 0 30 0"/><circle cx="32" cy="5" r="1.4"/><g transform="translate(8 8) scale(.75)"><path d="M14 18c3-12 16-10 18-4 7-9 22-2 21 8-2 10-13 24-27 31-10 4-16-5-11-14 4-7-6-12-1-21Z M23 24q3-8 8-5M23 43q12-8 19-20"/></g>',
  "classicMirror": '<ellipse cx="32" cy="26" rx="18" ry="21"/><path d="M32 47v10M20 57h24M23 24l12-11M25 34l17-16"/>',
  "flower": '<path d="M32 10c18-12 30 5 16 17 20 6 15 26-3 24-3 17-23 16-26 0-18 2-22-18-4-24C1 15 14-2 32 10Z M32 20c16-7 20 14 5 15-4 15-20 6-14-5-5-8 6-15 9-10Z"/>',
  "classicLotus": '<path d="M32 51C13 41 20 19 32 5c12 14 19 36 0 46Z M32 51C12 54 3 39 7 21c15 5 22 14 25 30Z M32 51c20 3 29-12 25-30-15 5-22 14-25 30Z M19 58q13 4 26-2M32 43V22"/>',
  "diamond": '<path d="M8 23 20 10h24l12 13-24 33L8 23Z M8 23h48M20 10l12 46 12-46M20 10l-3 13M44 10l3 13"/>',
  "sparkle": '<path d="M32 7c3 17 8 22 25 25-17 3-22 8-25 25-3-17-8-22-25-25 17-3 22-8 25-25Z M12 8v10M7 13h10M51 47v10M46 52h10"/>',
  "crown": '<path d="M12 20 22 30 32 11 42 30 52 20l-6 29H18L12 20Z M18 55h28"/>',
  "butterfly": '<path d="M32 51V22M31 25C-1-9 1 35 26 35 0 52 24 65 32 40M33 25C65-9 63 35 38 35c26 17 2 30-6 5M32 22l-7-10M32 22l7-10"/>',
  "leaf": '<path d="M13 54C2 23 28 8 53 8c0 30-14 48-40 46Z M13 54 43 18M24 42V29M24 42h14M34 32V21"/>',
  "moon": '<path d="M43 9C3 0-3 56 34 56c10 0 17-6 21-13C23 51 15 22 43 9Z"/>',
  "sun": '<circle cx="32" cy="32" r="13"/><path d="M32 4v8M32 52v8M4 32h8M52 32h8M12 12l6 6M46 46l6 6M12 52l6-6M46 18l6-6"/>',
  "heart": '<path d="M32 53C-9 27 12 0 32 20 52 0 73 27 32 53Z M15 24q0-8 8-7"/>',
  "hibiscus": '<path d="M32 10c18-12 30 5 16 17 20 6 15 26-3 24-3 17-23 16-26 0-18 2-22-18-4-24C1 15 14-2 32 10Z M32 20c16-7 20 14 5 15-4 15-20 6-14-5-5-8 6-15 9-10Z"/><path d="M32 32 48 13"/><circle cx="50" cy="11" r="2"/>',
  "bouquet": '<path d="M32 10c18-12 30 5 16 17 20 6 15 26-3 24-3 17-23 16-26 0-18 2-22-18-4-24C1 15 14-2 32 10Z M32 20c16-7 20 14 5 15-4 15-20 6-14-5-5-8 6-15 9-10Z"/><path d="M25 54l4 6h6l4-6"/>',
  "palette": '<path d="M50 40c-9-2-19 8-23 13C4 59-2 29 14 14c22-20 50 0 42 15-2 4-11 2-6 11Z"/><circle cx="20" cy="25" r="3"/><circle cx="32" cy="17" r="3"/><circle cx="43" cy="22" r="3"/>',
  "lavender": '<path d="M29 56 35 8M31 43c-20-9-11-16 1-5M33 32c-20-9-11-16 1-5M34 21c-17-8-9-14 1-5M32 43c20-9 11-16 1-5M34 31c20-9 11-16 1-5M35 20c17-8 9-14 1-5"/>',
  "sunflower": '<path d="M32 10c18-12 30 5 16 17 20 6 15 26-3 24-3 17-23 16-26 0-18 2-22-18-4-24C1 15 14-2 32 10Z M32 20c16-7 20 14 5 15-4 15-20 6-14-5-5-8 6-15 9-10Z"/><circle cx="32" cy="32" r="7"/>',
  "shell": '<path d="M12 45C-3 20 12 8 22 15 27 0 39 0 44 15c12-7 24 7 8 30l-12 6H24L12 45Z M24 51l-8-27M32 51V17M40 51l8-27M24 56h16"/>',
  "peacock": '<path d="M32 55C-6 36 5 9 22 22c-4-25 25-25 20 0C60 9 70 36 32 55Z M32 55 18 25M32 55V15M32 55l15-30"/><circle cx="32" cy="39" r="4"/>',
  "eye": '<path d="M6 32q26-34 52 0-26 34-52 0Z"/><circle cx="32" cy="32" r="10"/><circle cx="32" cy="32" r="3"/>',
  "music": '<path d="M25 43V13l25-5v30M25 21l25-5"/><ellipse cx="18" cy="47" rx="8" ry="6"/><ellipse cx="43" cy="42" rx="8" ry="6"/>',
  "wand": '<path d="M10 54 43 21M15 57l33-33M39 17l5-12 5 12 11 5-11 5-5 12-5-12-11-5 11-5Z M13 10v12M7 16h12"/>',
  "star": '<path d="M32 6 39 23 58 25 44 38 48 57 32 47 16 57 20 38 6 25 25 23Z"/>',
  "orange": '<circle cx="32" cy="38" r="19"/><path d="M32 19c-2-8 5-14 17-13-1 10-8 15-17 13Z M22 29q-8 6-5 14"/>'
};
var LEGACY_SYMBOLS = [...BUSINESS_ICON_SYMBOLS, ...LEGACY_BUSINESS_ICON_SYMBOLS];
var BUSINESS_SELECTABLE_ICON_IDS = BUSINESS_ICON_SYMBOLS.flatMap((symbol) => BUSINESS_ICON_COLORS.map((color) => `${symbol.id}_${color.id}`));
var BUSINESS_ADMIN_ICON_IDS = [.../* @__PURE__ */ new Set([...BUSINESS_SELECTABLE_ICON_IDS, ...LEGACY_BUSINESS_ICON_SYMBOLS.flatMap((symbol) => BUSINESS_ICON_COLORS.map((color) => `${symbol.id}_${color.id}`))])];
var BUSINESS_ICON_RASTER_SYMBOL_IDS = [
  "nailsHandGem",
  "nailsPolishRose",
  "nailsHandSeal",
  "nailsBrushArt",
  "hairScissorsGem",
  "hairCombCurls",
  "hairDryer",
  "hairBarberPole",
  "massageStoneHands",
  "massageHands",
  "massageOil",
  "massageTowels",
  "cosmeticsEye",
  "cosmeticsFace",
  "cosmeticsSkin",
  "cosmeticsMakeup"
];
var RASTER_ICON_IDS = new Set(BUSINESS_ICON_RASTER_SYMBOL_IDS);
function isBusinessAdminRasterIcon(iconId) {
  const details = getBusinessAdminIconDetails(iconId);
  return Boolean(details && RASTER_ICON_IDS.has(details.symbol.id));
}
function isBusinessAdminIconId(value) {
  return typeof value === "string" && BUSINESS_ADMIN_ICON_IDS.includes(value);
}
function getBusinessAdminIconDetails(iconId) {
  if (!isBusinessAdminIconId(iconId)) return null;
  const separator = iconId.lastIndexOf("_");
  const symbol = LEGACY_SYMBOLS.find((item) => item.id === iconId.slice(0, separator));
  const color = BUSINESS_ICON_COLORS.find((item) => item.id === iconId.slice(separator + 1));
  return symbol && color ? { symbol, color } : null;
}
function vectorArt(symbolId, color, width) {
  const art = ICON_ART[symbolId];
  return art ? `<g fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" >${art}</g>` : null;
}
function escapeXml(value) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char] || char);
}
function businessNameInIcon(value) {
  const normalized = String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (!normalized) return { label: "", fontSize: 0 };
  const chars = Array.from(normalized);
  const label = chars.length > 20 ? `${chars.slice(0, 19).join("")}\u2026` : normalized;
  const length = Array.from(label).length;
  return { label: escapeXml(label), fontSize: length <= 8 ? 46 : length <= 12 ? 38 : length <= 16 ? 32 : 26 };
}
function businessAdminIconAssetUrl(iconId, businessName = "") {
  if (!isBusinessAdminIconId(iconId)) return null;
  const label = String(businessName || "").trim();
  return `/tenant-admin-icons/${encodeURIComponent(iconId)}.svg?v=39${label ? `&name=${encodeURIComponent(label)}` : ""}`;
}
function businessAdminIconSvg(iconId, businessName = "", rasterDataUri = "") {
  const details = getBusinessAdminIconDetails(iconId);
  if (!details) return null;
  const { symbol, color } = details;
  const label = businessNameInIcon(businessName);
  const art = vectorArt(symbol.id, "#fff7e8", "2.05");
  const picture = RASTER_ICON_IDS.has(symbol.id) && rasterDataUri ? `<image x="76" y="34" width="360" height="300" href="${rasterDataUri}" preserveAspectRatio="xMidYMid meet"/>` : art ? `<svg x="122" y="66" width="268" height="268" viewBox="0 0 64 64">${art}</svg>` : `<text x="256" y="205" text-anchor="middle" dominant-baseline="central" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif" font-size="170">${"glyph" in symbol ? symbol.glyph : "\u2726"}</text>`;
  const labelPanel = label.label ? `<rect x="42" y="348" width="428" height="96" rx="34" fill="#fff" fill-opacity=".16"/><text x="256" y="410" text-anchor="middle" dominant-baseline="central" direction="rtl" unicode-bidi="plaintext" font-family="Arial, Noto Sans Hebrew, sans-serif" font-size="${label.fontSize}" font-weight="800" fill="#fffdf8">${label.label}</text>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><linearGradient id="tile" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${color.value}"/><stop offset="1" stop-color="#17151b" stop-opacity=".34"/></linearGradient></defs><rect width="512" height="512" fill="url(#tile)"/><rect x="18" y="18" width="476" height="476" rx="112" fill="none" stroke="#fff" stroke-opacity=".20" stroke-width="3"/><circle cx="256" cy="202" r="133" fill="#fff" fill-opacity=".07"/>${picture}${labelPanel}</svg>`;
}

// src/utils/pwa.ts
function buildPwaManifest(role, tenantId, tenantName, adminIcon, appShortNameOrCleanAddress = "", cleanAddress = false) {
  const appShortName = typeof appShortNameOrCleanAddress === "string" ? appShortNameOrCleanAddress : "";
  if (typeof appShortNameOrCleanAddress === "boolean") cleanAddress = appShortNameOrCleanAddress;
  const iconName = appShortName.trim() || tenantName;
  const customerUrl = cleanAddress ? "/" : `/?tenant=${encodeURIComponent(tenantId)}`;
  const startUrl = role === "super-admin" ? "/super-admin" : role === "admin" ? cleanAddress ? "/admin" : `/admin?tenant=${encodeURIComponent(tenantId)}` : customerUrl;
  const name = role === "super-admin" ? "\u05E1\u05D5\u05E4\u05E8 \u05D0\u05D3\u05DE\u05D9\u05DF" : role === "admin" ? `${tenantName} | \u05E0\u05D9\u05D4\u05D5\u05DC \u05D4\u05E2\u05E1\u05E7` : `${tenantName} | \u05E7\u05D1\u05D9\u05E2\u05EA \u05EA\u05D5\u05E8\u05D9\u05DD`;
  const iconPrefix = role === "super-admin" ? "/pwa-super-admin" : role === "admin" ? "/pwa-admin" : "/pwa";
  return {
    name,
    short_name: role === "super-admin" ? name : role === "admin" ? `${iconName.slice(0, 17)} \xB7 \u05E0\u05D9\u05D4\u05D5\u05DC` : iconName.slice(0, 24),
    description: role === "super-admin" ? "\u05E0\u05D9\u05D4\u05D5\u05DC \u05D4\u05E2\u05E1\u05E7\u05D9\u05DD \u05D1\u05DE\u05E2\u05E8\u05DB\u05EA" : role === "admin" ? "\u05E0\u05D9\u05D4\u05D5\u05DC \u05D4\u05D9\u05D5\u05DE\u05DF \u05D5\u05D4\u05E2\u05E1\u05E7" : "\u05E7\u05D1\u05D9\u05E2\u05EA \u05EA\u05D5\u05E8\u05D9\u05DD \u05D0\u05D5\u05E0\u05DC\u05D9\u05D9\u05DF",
    // Keep existing customer identities stable; management apps get their own identities.
    id: startUrl,
    start_url: startUrl,
    scope: role === "super-admin" ? "/super-admin" : role === "admin" ? "/admin" : "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: role === "super-admin" ? "#0f172a" : role === "admin" ? "#2563eb" : "#7c3aed",
    lang: "he",
    dir: "rtl",
    icons: role !== "super-admin" && isBusinessAdminIconId(adminIcon) ? [
      { src: businessAdminIconAssetUrl(adminIcon, iconName) || "/apple-touch-icon.png", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: `/tenant-admin-icons/${adminIcon}.png?size=192&v=43&name=${encodeURIComponent(iconName)}`, sizes: "192x192", type: "image/png", purpose: "any maskable" },
      { src: `/tenant-admin-icons/${adminIcon}.png?size=512&v=43&name=${encodeURIComponent(iconName)}`, sizes: "512x512", type: "image/png", purpose: "any maskable" }
    ] : [
      { src: `${iconPrefix}-192x192.png`, sizes: "192x192", type: "image/png", purpose: "any maskable" },
      { src: `${iconPrefix}-512x512.png`, sizes: "512x512", type: "image/png", purpose: "any maskable" }
    ]
  };
}

// server/privacy.ts
var SUPPORT_APPROVAL_DEFAULT_HOURS = 24;
var SUPPORT_APPROVAL_MAX_HOURS = 72;
var SUPPORT_GRANT_TTL_MS = 2 * 60 * 6e4;
var EMERGENCY_REASON_MIN_LENGTH = 5;
var EMERGENCY_REASON_MAX_LENGTH = 500;
var ANONYMIZED_CUSTOMER_NAME = "\u05DC\u05E7\u05D5\u05D7 \u05E9\u05E0\u05DE\u05D7\u05E7";
function clampApprovalHours(hours) {
  const parsed = Number(hours);
  if (!Number.isFinite(parsed) || parsed <= 0) return SUPPORT_APPROVAL_DEFAULT_HOURS;
  return Math.min(SUPPORT_APPROVAL_MAX_HOURS, Math.max(1, Math.round(parsed)));
}
function supportApprovalState(approval, now = Date.now()) {
  const expiresAt = approval?.expiresAt || "";
  const expiresMs = Date.parse(expiresAt);
  const active = !!approval && !approval.revokedAt && Number.isFinite(expiresMs) && expiresMs > now;
  return {
    active,
    approvedAt: approval?.approvedAt || null,
    expiresAt: active ? expiresAt : null,
    revokedAt: approval?.revokedAt || null
  };
}
function validateEmergencyReason(reason) {
  const text2 = typeof reason === "string" ? reason.trim() : "";
  if (text2.length < EMERGENCY_REASON_MIN_LENGTH) {
    throw new Error("\u05D2\u05D9\u05E9\u05EA \u05D7\u05D9\u05E8\u05D5\u05DD \u05DE\u05D7\u05D9\u05D9\u05D1\u05EA \u05E1\u05D9\u05D1\u05D4 \u05DB\u05EA\u05D5\u05D1\u05D4");
  }
  if (text2.length > EMERGENCY_REASON_MAX_LENGTH) {
    throw new Error("\u05E1\u05D9\u05D1\u05EA \u05D2\u05D9\u05E9\u05EA \u05D4\u05D7\u05D9\u05E8\u05D5\u05DD \u05D0\u05E8\u05D5\u05DB\u05D4 \u05DE\u05D3\u05D9");
  }
  return text2;
}
function decideSuperAdminAccess(input) {
  const now = input.now ?? Date.now();
  const grant = input.grant;
  if (!grant || grant.uid !== input.uid || grant.tenantId !== input.tenantId) {
    return { allowed: false, mode: null, error: "\u05E0\u05D3\u05E8\u05E9 \u05D0\u05D9\u05E9\u05D5\u05E8 \u05D2\u05D9\u05E9\u05EA \u05EA\u05DE\u05D9\u05DB\u05D4 \u05DE\u05D1\u05E2\u05DC \u05D4\u05E2\u05E1\u05E7 \u05D0\u05D5 \u05D2\u05D9\u05E9\u05EA \u05D7\u05D9\u05E8\u05D5\u05DD \u05E2\u05DD \u05E1\u05D9\u05D1\u05D4" };
  }
  const grantExpires = Date.parse(grant.expiresAt || "");
  if (!Number.isFinite(grantExpires) || grantExpires <= now) {
    return { allowed: false, mode: null, error: "\u05D2\u05D9\u05E9\u05EA \u05D4\u05EA\u05DE\u05D9\u05DB\u05D4 \u05E4\u05D2\u05D4; \u05D9\u05E9 \u05DC\u05D4\u05D9\u05DB\u05E0\u05E1 \u05DE\u05D7\u05D3\u05E9 \u05D1\u05D0\u05D9\u05E9\u05D5\u05E8 \u05D1\u05E2\u05DC \u05D4\u05E2\u05E1\u05E7 \u05D0\u05D5 \u05D1\u05D2\u05D9\u05E9\u05EA \u05D7\u05D9\u05E8\u05D5\u05DD" };
  }
  if (grant.mode === "emergency") {
    if (!grant.reason || grant.reason.trim().length < EMERGENCY_REASON_MIN_LENGTH) {
      return { allowed: false, mode: null, error: "\u05D2\u05D9\u05E9\u05EA \u05D7\u05D9\u05E8\u05D5\u05DD \u05DE\u05D7\u05D9\u05D9\u05D1\u05EA \u05E1\u05D9\u05D1\u05D4 \u05DB\u05EA\u05D5\u05D1\u05D4" };
    }
    return { allowed: true, mode: "emergency" };
  }
  if (grant.mode === "approval") {
    if (!supportApprovalState(input.approval, now).active) {
      return { allowed: false, mode: null, error: "\u05D0\u05D9\u05E9\u05D5\u05E8 \u05D2\u05D9\u05E9\u05EA \u05D4\u05EA\u05DE\u05D9\u05DB\u05D4 \u05E9\u05DC \u05D1\u05E2\u05DC \u05D4\u05E2\u05E1\u05E7 \u05E4\u05D2 \u05D0\u05D5 \u05D1\u05D5\u05D8\u05DC" };
    }
    return { allowed: true, mode: "approval" };
  }
  return { allowed: false, mode: null, error: "\u05E0\u05D3\u05E8\u05E9 \u05D0\u05D9\u05E9\u05D5\u05E8 \u05D2\u05D9\u05E9\u05EA \u05EA\u05DE\u05D9\u05DB\u05D4 \u05DE\u05D1\u05E2\u05DC \u05D4\u05E2\u05E1\u05E7 \u05D0\u05D5 \u05D2\u05D9\u05E9\u05EA \u05D7\u05D9\u05E8\u05D5\u05DD \u05E2\u05DD \u05E1\u05D9\u05D1\u05D4" };
}
function grantExpiry(mode, approval, now = Date.now()) {
  const grantCap = now + SUPPORT_GRANT_TTL_MS;
  if (mode === "approval") {
    const approvalExpires = Date.parse(approval?.expiresAt || "");
    if (Number.isFinite(approvalExpires)) return new Date(Math.min(grantCap, approvalExpires)).toISOString();
  }
  return new Date(grantCap).toISOString();
}
function anonymizedAppointmentPatch(nowIso) {
  return {
    customer_name: ANONYMIZED_CUSTOMER_NAME,
    customer_phone: "",
    customer_phone_normalized: "",
    notes: "",
    accessTokenHash: null,
    anonymizedAt: nowIso,
    updatedAt: nowIso
  };
}
function anonymizeAuditSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return snapshot;
  return {
    ...snapshot,
    customer_name: ANONYMIZED_CUSTOMER_NAME,
    customer_phone: "",
    notes: ""
  };
}
function isFutureActiveAppointment(row, clock) {
  if (!row || row.status !== "active") return false;
  if (row.appointment_date > clock.dateIso) return true;
  return row.appointment_date === clock.dateIso && String(row.start_time || "") > clock.timeStr;
}
function retentionCutoffDate(months, todayIso) {
  const parsed = Number(months);
  const safeMonths = [6, 12, 24, 36, 60].includes(parsed) ? parsed : 24;
  const date = /* @__PURE__ */ new Date(todayIso + "T12:00:00Z");
  date.setUTCMonth(date.getUTCMonth() - safeMonths);
  return date.toISOString().slice(0, 10);
}
var AUDIT_FORBIDDEN_KEYS = /customer|phone|name|notes|signature/i;
function privacyAuditEntry(input) {
  const meta = {};
  for (const [key, value] of Object.entries(input.meta || {})) {
    if (!AUDIT_FORBIDDEN_KEYS.test(key)) meta[key] = value;
  }
  return {
    type: input.type,
    tenantId: input.tenantId,
    actorUid: input.actorUid,
    actorRole: input.actorRole,
    mode: input.mode || null,
    reason: input.reason ? String(input.reason).slice(0, EMERGENCY_REASON_MAX_LENGTH) : "",
    at: input.at || (/* @__PURE__ */ new Date()).toISOString(),
    ...meta
  };
}

// server.ts
var import_config = require("dotenv/config");
var import_node_crypto4 = require("node:crypto");
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_app = require("firebase-admin/app");
var import_firestore = require("firebase-admin/firestore");
var import_auth = require("firebase-admin/auth");

// firebase-applet-config.json
var firebase_applet_config_default = {
  projectId: "gen-lang-client-0382531831",
  appId: "1:347950511583:web:f57fcd204181a8fc45406a",
  apiKey: "AIzaSyDWERqjqSySPXM7r4F2d01_r9dILKnPpXU",
  authDomain: "gen-lang-client-0382531831.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-alex-0ace37ff-f441-4c64-bdb6-3ba856e2147c",
  storageBucket: "gen-lang-client-0382531831.firebasestorage.app",
  messagingSenderId: "347950511583",
  measurementId: "",
  oAuthClientId: "347950511583-kffieunepokel7mke5795rtdf0ecnum1.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

// server.ts
var import_vite = require("vite");
var app = (0, import_express.default)();
var PORT = Number(process.env.PORT || 3e3);
var adminSdkReady = false;
var db;
try {
  const serviceAccount = parseFirebaseServiceAccount(process.env.FIREBASE_SERVICE_ACCOUNT);
  if (serviceAccount.project_id !== firebase_applet_config_default.projectId) throw new Error("Service account project does not match browser Firebase project");
  const adminApp = (0, import_app.getApps)()[0] || (0, import_app.initializeApp)({
    credential: (0, import_app.cert)(serviceAccount),
    projectId: serviceAccount.project_id
  });
  const firestoreDatabaseId = (process.env.FIRESTORE_DATABASE_ID || firebase_applet_config_default.firestoreDatabaseId || "").trim();
  if (!firestoreDatabaseId) {
    throw new Error("Firestore database ID is missing (set FIRESTORE_DATABASE_ID or firestoreDatabaseId in firebase-applet-config.json)");
  }
  if (firestoreDatabaseId !== firebase_applet_config_default.firestoreDatabaseId) throw new Error("FIRESTORE_DATABASE_ID must match browser firestoreDatabaseId");
  db = (0, import_firestore.getFirestore)(adminApp, firestoreDatabaseId);
  adminSdkReady = true;
  console.log(`[Firebase Admin] \u2705 Service Account \u05DE\u05D7\u05D5\u05D1\u05E8 \u05DC\u05E4\u05E8\u05D5\u05D9\u05E7\u05D8 ${serviceAccount.project_id}`);
  console.log(`[Firebase Admin] \u2705 Firestore database: ${firestoreDatabaseId}`);
} catch (err) {
  console.error("[Firebase Admin] \u274C \u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05D0\u05EA\u05D7\u05DC FIREBASE_SERVICE_ACCOUNT:", err?.message || err);
  process.exit(1);
  throw err;
}
var collection = (_db, ...segments) => db.collection(segments.join("/"));
var doc = (base, ...segments) => {
  if (base && typeof base.doc === "function" && segments.length === 1) return base.doc(segments[0]);
  return db.doc(segments.join("/"));
};
var getDoc = (ref) => ref.get();
var getDocs = (ref) => ref.get();
var setDoc = (ref, data, options) => options?.merge ? ref.set(data, { merge: true }) : ref.set(data);
var clampMs = (value, fallback, min, max) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
};
var APPOINTMENTS_CACHE_TTL_MS = clampMs(process.env.APPOINTMENTS_CACHE_TTL_MS, 10 * 6e4, 3e4, 30 * 6e4);
var TENANT_CACHE_TTL_MS = clampMs(process.env.TENANT_CACHE_TTL_MS, 5 * 6e4, 1e4, 30 * 6e4);
var SUPER_ADMIN_CACHE_TTL_MS = clampMs(process.env.SUPER_ADMIN_CACHE_TTL_MS, 2 * 6e4, 1e4, 10 * 6e4);
var FIRESTORE_QUOTA_BACKOFF_MS = clampMs(process.env.FIRESTORE_QUOTA_BACKOFF_MS, 15 * 6e4, 6e4, 6 * 60 * 6e4);
function isFirestoreQuotaError(err) {
  const code = err?.code;
  const message = String(err?.message || err || "");
  return code === 8 || code === "8" || code === "resource-exhausted" || /RESOURCE_EXHAUSTED|quota limit exceeded|free daily read units/i.test(message);
}
function isRetryableFirestoreError(err) {
  const code = Number(err?.code);
  return isFirestoreQuotaError(err) || [4, 10, 13, 14].includes(code) || /DEADLINE_EXCEEDED|ABORTED|INTERNAL|UNAVAILABLE/i.test(String(err?.message || ""));
}
var firestoreQuotaBackoffUntil = 0;
function noteFirestoreQuota(err, source) {
  if (!isFirestoreQuotaError(err)) return false;
  firestoreQuotaBackoffUntil = Math.max(firestoreQuotaBackoffUntil, Date.now() + FIRESTORE_QUOTA_BACKOFF_MS);
  console.warn(`[Firestore] \u26A0\uFE0F quota exhausted during ${source}; backing off until ${new Date(firestoreQuotaBackoffUntil).toISOString()}`);
  return true;
}
function firestoreQuotaBackoffActive() {
  return Date.now() < firestoreQuotaBackoffUntil;
}
function quotaBackoffError(source) {
  const err = new Error(`Firestore quota backoff is active for ${source} until ${new Date(firestoreQuotaBackoffUntil).toISOString()}`);
  err.code = 8;
  err.localQuotaBackoff = true;
  return err;
}
var appointmentListCache = /* @__PURE__ */ new Map();
var tenantProfileCache = /* @__PURE__ */ new Map();
var domainTenantCache = /* @__PURE__ */ new Map();
var superAdminTenantsCache = null;
var tenantAdminIconCache = /* @__PURE__ */ new Map();
function invalidateTenantCaches(tenantId) {
  appointmentListCache.delete(`${tenantId}:admin`);
  appointmentListCache.delete(`${tenantId}:public`);
  tenantProfileCache.delete(tenantId);
  tenantAdminIconCache.delete(tenantId);
  superAdminTenantsCache = null;
}
async function cachedAppointmentRows(tenantId, adminView) {
  const key = `${tenantId}:${adminView ? "admin" : "public"}`;
  const cached = appointmentListCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.rows;
  if (firestoreQuotaBackoffActive()) {
    if (cached) return cached.rows;
    throw quotaBackoffError(`appointments ${tenantId}`);
  }
  let ref = getTenantAppointmentsRef(tenantId);
  if (!adminView) ref = ref.where("appointment_date", ">=", israelClock().dateIso);
  const snap = await getDocs(ref);
  const rows = snap.docs.map((d) => normalizeAppointment({ ...d.data(), id: d.id }));
  appointmentListCache.set(key, { expiresAt: Date.now() + APPOINTMENTS_CACHE_TTL_MS, rows });
  return rows;
}
var normalizePhone = phoneDigits;
app.use(import_express.default.json({ limit: "2mb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  next();
});
function getTenantAppointmentsRef(tenantId) {
  return collection(db, "tenants", tenantId, "appointments");
}
function getTenantAppointmentDoc(tenantId, appointmentId) {
  return doc(db, "tenants", tenantId, "appointments", appointmentId);
}
function getTenantSettingsDoc(tenantId, docId = "config") {
  return doc(db, "tenants", tenantId, "settings", docId);
}
function getTenantDoc(tenantId) {
  return doc(db, "tenants", tenantId);
}
async function resolveTenantDomain(req, res, next) {
  try {
    const selectors = [req.body?.tenantId, req.query.tenant, req.headers["x-tenant-id"]].filter((v) => v !== void 0 && v !== "");
    if (selectors.some((v) => !validId(v)) || new Set(selectors).size > 1) return res.status(400).json({ success: false, error: "Invalid or conflicting tenant selectors" });
    if (selectors.length) req.tenantId = String(selectors[0]);
    else {
      const hostname = req.hostname.toLowerCase();
      const cachedDomain = domainTenantCache.get(hostname);
      if (cachedDomain && cachedDomain.expiresAt > Date.now()) req.tenantId = cachedDomain.tenantId;
      else if (firestoreQuotaBackoffActive() && cachedDomain) req.tenantId = cachedDomain.tenantId;
      else {
        if (firestoreQuotaBackoffActive()) throw quotaBackoffError(`domain ${hostname}`);
        const mapped = await getDoc(doc(db, "domains", hostname));
        const resolvedTenantId = mapped.exists ? String(mapped.data()?.tenantId || "") : PRIMARY_TENANT_ID;
        req.tenantId = resolvedTenantId;
        if (validId(resolvedTenantId)) domainTenantCache.set(hostname, { expiresAt: Date.now() + 10 * 6e4, tenantId: resolvedTenantId });
      }
    }
    if (!validId(req.tenantId)) return res.status(400).json({ success: false, error: "Invalid tenant ID" });
    next();
  } catch (err) {
    next(err);
  }
}
app.use("/api", (req, res, next) => req.path === "/health" ? next() : resolveTenantDomain(req, res, next));
app.get("/manifest.json", async (req, res) => {
  const role = req.query.app === void 0 ? "customer" : req.query.app === "admin" ? "admin" : "super-admin";
  if (req.query.app !== void 0 && req.query.app !== "admin" && req.query.app !== "super-admin") {
    return res.status(400).json({ error: "Invalid application" });
  }
  res.setHeader("Cache-Control", "no-store");
  res.type("application/manifest+json");
  if (role === "super-admin") return res.json(buildPwaManifest(role, "", ""));
  let tenantId = typeof req.query.tenant === "string" && validId(req.query.tenant) ? req.query.tenant : PRIMARY_TENANT_ID;
  if (!req.query.tenant) {
    const cachedDomain = domainTenantCache.get(req.hostname.toLowerCase());
    if (cachedDomain && validId(cachedDomain.tenantId)) tenantId = cachedDomain.tenantId;
    else {
      try {
        const mapped = await getDoc(doc(db, "domains", req.hostname.toLowerCase()));
        const domainTenantId = mapped.exists ? String(mapped.data()?.tenantId || "") : "";
        if (validId(domainTenantId)) {
          tenantId = domainTenantId;
          domainTenantCache.set(req.hostname.toLowerCase(), { expiresAt: Date.now() + 10 * 6e4, tenantId });
        }
      } catch {
      }
    }
  }
  let tenantName = "\u05D4\u05D6\u05DE\u05E0\u05EA \u05EA\u05D5\u05E8\u05D9\u05DD \u05DC\u05E2\u05E1\u05E7";
  let adminIcon = "";
  let appShortName = "";
  let cleanTenantAddress = false;
  try {
    const tenant = await activeTenant(tenantId);
    if (typeof tenant?.name === "string" && tenant.name.trim()) tenantName = tenant.name.trim();
    adminIcon = isBusinessAdminIconId(tenant?.adminIcon) ? tenant.adminIcon : "";
    appShortName = String(tenant?.appShortName || "");
    const host = req.hostname.toLowerCase();
    cleanTenantAddress = isPlatformHost(host) && !isPlatformRoot(host) || Boolean(tenant?.customDomain && String(tenant.customDomain).toLowerCase() === host);
  } catch {
  }
  res.json(buildPwaManifest(role, tenantId, tenantName, adminIcon, appShortName, cleanTenantAddress));
});
app.get("/tenant-admin-icons/:iconId.svg", (req, res) => {
  const businessName = typeof req.query.name === "string" ? req.query.name : "";
  let rasterDataUri = "";
  if (isBusinessAdminRasterIcon(req.params.iconId)) {
    const symbolId = getBusinessAdminIconDetails(req.params.iconId)?.symbol.id;
    if (symbolId) {
      try {
        const artwork = import_fs.default.readFileSync(import_path.default.join(process.cwd(), "public", "business-icon-artwork", `${symbolId}.webp`));
        rasterDataUri = `data:image/webp;base64,${artwork.toString("base64")}`;
      } catch {
        return res.status(404).type("text/plain").send("Icon artwork not found");
      }
    }
  }
  const svg = businessAdminIconSvg(req.params.iconId, businessName, rasterDataUri);
  if (!svg) return res.status(404).type("text/plain").send("Icon not found");
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.type("image/svg+xml").send(svg);
});
var rasterIconCache = /* @__PURE__ */ new Map();
var rasterIconWork = /* @__PURE__ */ new Map();
app.get("/tenant-admin-icons/:iconId.png", async (req, res) => {
  try {
    const iconId = req.params.iconId, size = Number(req.query.size || 192);
    const name = typeof req.query.name === "string" ? req.query.name.trim().slice(0, 100) : "";
    if (!isBusinessAdminIconId(iconId) || ![192, 512].includes(size)) return res.status(400).send("Invalid icon");
    const key = iconId + ":" + size + ":" + name;
    let png = rasterIconCache.get(key);
    if (!png) {
      let work = rasterIconWork.get(key);
      if (!work) {
        if (rasterIconWork.size >= 8) return res.status(503).send("Try again shortly");
        work = (async () => {
          let rasterDataUri = "";
          if (isBusinessAdminRasterIcon(iconId)) {
            const symbolId = getBusinessAdminIconDetails(iconId).symbol.id;
            rasterDataUri = "data:image/webp;base64," + import_fs.default.readFileSync(import_path.default.join(process.cwd(), "public", "business-icon-artwork", symbolId + ".webp")).toString("base64");
          }
          const svg = businessAdminIconSvg(iconId, name, rasterDataUri);
          const bytes = await (0, import_sharp.default)(Buffer.from(svg)).resize(size, size).png().toBuffer();
          if (rasterIconCache.size >= 128) rasterIconCache.delete(rasterIconCache.keys().next().value);
          rasterIconCache.set(key, bytes);
          return bytes;
        })().finally(() => rasterIconWork.delete(key));
        rasterIconWork.set(key, work);
      }
      png = await work;
    }
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.type("image/png").send(png);
  } catch (err) {
    res.status(500).send("Icon could not be rendered");
  }
});
app.param(["tenantId", "id"], (req, res, next, value) => {
  if (!validId(value)) return res.status(400).json({ success: false, error: "Invalid document ID" });
  next();
});
async function optionalAdmin(req) {
  if (req.headers["x-operation-context"] !== "admin") return null;
  const admin = await decodeAdmin(req);
  if (!admin) throw new Error("\u05E0\u05D3\u05E8\u05E9\u05EA \u05D4\u05E8\u05E9\u05D0\u05EA \u05DE\u05E0\u05D4\u05DC");
  return admin;
}
async function activeTenant(tenantId) {
  const cached = tenantProfileCache.get(tenantId);
  if (cached && cached.expiresAt > Date.now()) {
    if (!["active", "trial"].includes(cached.data?.status)) throw Object.assign(new Error("\u05D4\u05E2\u05E1\u05E7 \u05D0\u05D9\u05E0\u05D5 \u05E4\u05E2\u05D9\u05DC \u05D0\u05D5 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0"), { status: 423 });
    return cached.data;
  }
  if (firestoreQuotaBackoffActive()) {
    if (cached) {
      if (!["active", "trial"].includes(cached.data?.status)) throw Object.assign(new Error("\u05D4\u05E2\u05E1\u05E7 \u05D0\u05D9\u05E0\u05D5 \u05E4\u05E2\u05D9\u05DC \u05D0\u05D5 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0"), { status: 423 });
      return cached.data;
    }
    throw quotaBackoffError(`tenant ${tenantId}`);
  }
  const snap = await getDoc(getTenantDoc(tenantId));
  if (!snap.exists || !["active", "trial"].includes(snap.data()?.status)) throw Object.assign(new Error("\u05D4\u05E2\u05E1\u05E7 \u05D0\u05D9\u05E0\u05D5 \u05E4\u05E2\u05D9\u05DC \u05D0\u05D5 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0"), { status: 423 });
  const data = snap.data();
  tenantProfileCache.set(tenantId, { expiresAt: Date.now() + TENANT_CACHE_TTL_MS, data });
  return data;
}
async function cancelBooking(req, res) {
  try {
    const tenantId = req.tenantId;
    const { appointmentId, accessToken } = req.body;
    if (!validId(appointmentId)) return res.status(400).json({ success: false, error: "Invalid appointment ID" });
    const admin = req.adminPayload || await optionalAdmin(req);
    const allowed = admin ? await adminCanManageTenant(req, admin, tenantId) : false;
    const customer = await verifiedCustomer(req);
    await activeTenant(tenantId);
    await db.runTransaction(async (tx) => {
      const ref = getTenantAppointmentDoc(tenantId, appointmentId);
      const [snap, tenant] = await tx.getAll(ref, getTenantDoc(tenantId));
      if (!snap.exists) throw new Error("\u05D4\u05EA\u05D5\u05E8 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0");
      const data = normalizeAppointment(snap.data());
      if ((data.calendarGeneration || "initial") !== (tenant.data()?.calendarGeneration || "initial")) throw new Error("\u05D4\u05EA\u05D5\u05E8 \u05D4\u05D5\u05E2\u05D1\u05E8 \u05DC\u05D0\u05E8\u05DB\u05D9\u05D5\u05DF");
      if (!allowed && !(customer && phoneDigits(data.customer_phone) === customer.phone) && !(typeof accessToken === "string" && data.accessTokenHash && hash(accessToken) === data.accessTokenHash)) throw new Error("\u05E0\u05D3\u05E8\u05E9 \u05E7\u05D9\u05E9\u05D5\u05E8 \u05D4\u05D1\u05D9\u05D8\u05D5\u05DC \u05D4\u05DE\u05E7\u05D5\u05E8\u05D9 \u05D0\u05D5 \u05D4\u05E8\u05E9\u05D0\u05EA \u05DE\u05E0\u05D4\u05DC\u05EA");
      if (data.status === "cancelled") return;
      if (data.status === "rescheduled") throw new Error("\u05D6\u05D4\u05D5 \u05EA\u05D9\u05E2\u05D5\u05D3 \u05E9\u05DC \u05EA\u05D5\u05E8 \u05E9\u05D4\u05D5\u05E2\u05D1\u05E8; \u05D9\u05E9 \u05DC\u05D1\u05D8\u05DC \u05D0\u05EA \u05D4\u05EA\u05D5\u05E8 \u05D4\u05E2\u05D3\u05DB\u05E0\u05D9");
      const patch = cancellationPatch(data, allowed ? "admin" : "client", req.body.cancellationReason);
      tx.update(ref, patch);
      tx.update(getTenantDoc(tenantId), { calendarRevision: Number(tenant.data()?.calendarRevision || 0) + 1 });
      tx.create(ref.collection("audit").doc(), { type: "cancelled", at: patch.updatedAt, by: patch.cancelledBy, reason: patch.cancellationReason, before: scheduleSnapshot(data) });
      tx.set(doc(db, "tenants", tenantId, "booking_days", data.appointment_date), { updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
    });
    invalidateTenantCaches(tenantId);
    res.json({ success: true });
  } catch (err) {
    const quotaExceeded = noteFirestoreQuota(err, "cancel appointment");
    res.status(quotaExceeded ? 503 : 403).json({ success: false, error: quotaExceeded ? "Firestore quota temporarily exhausted" : err.message });
  }
}
app.post("/api/appointments/cancel", cancelBooking);
app.post("/api/admin/appointments/delete", requireAdmin, cancelBooking);
app.post("/api/appointments/list", async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const tenant = await activeTenant(tenantId);
    const admin = await optionalAdmin(req);
    const canRead = admin ? await adminCanManageTenant(req, admin, tenantId) : false;
    const capabilities = req.body?.capabilities || {};
    const customer = await verifiedCustomer(req);
    const legacyRows = [];
    if (customer) for (let i = 0; i < customer.legacyIds.length; i += 100) {
      const docs = await db.getAll(...customer.legacyIds.slice(i, i + 100).filter(validId).map((id) => getTenantAppointmentDoc(tenantId, id)));
      legacyRows.push(...docs.filter((d) => d.exists).map((d) => normalizeAppointment({ ...d.data(), id: d.id })));
    }
    const customerRows = customer ? (await getTenantAppointmentsRef(tenantId).where("customer_phone_normalized", "==", customer.phone).get()).docs.map((d) => normalizeAppointment({ ...d.data(), id: d.id })) : [];
    const rawRows = [...new Map([...await cachedAppointmentRows(tenantId, canRead), ...customerRows, ...legacyRows].map((row) => [row.id, row])).values()];
    const rows = rawRows.map((row) => ({ ...row, ...(row.calendarGeneration || "initial") !== (tenant?.calendarGeneration || "initial") ? { archivedAt: tenant?.calendarResetAt || "archived" } : {} }));
    const hashes = new Set(Object.values(capabilities).filter((v) => typeof v === "string" && v.length === 64).map((v) => hash(v)));
    const appointments = rows.filter((row) => canRead || !row.archivedAt && row.status === "active").map((row) => {
      const { id, accessTokenHash, ...data } = row;
      if (canRead || customer && phoneDigits(data.customer_phone) === customer.phone || accessTokenHash && hashes.has(accessTokenHash)) return { ...data, id };
      return publicBusyAppointment(id, data);
    });
    res.json({ success: true, appointments });
  } catch (err) {
    const quotaExceeded = noteFirestoreQuota(err, "appointments list");
    res.status(quotaExceeded ? 503 : 403).json({ success: false, error: quotaExceeded ? "Firestore quota temporarily exhausted" : err.message });
  }
});
app.post("/api/appointments/book", async (req, res) => {
  const bookingStartedAt = Date.now();
  const recordBookingTiming = () => {
    const durationMs = Date.now() - bookingStartedAt;
    res.setHeader("Server-Timing", `booking;dur=${durationMs}`);
    if (durationMs >= 800) console.warn(`[Performance] slow booking tenant=${req.tenantId || "unknown"} duration=${durationMs}ms`);
  };
  try {
    if (isDispatchRateLimited("book:" + req.ip)) {
      recordBookingTiming();
      return res.status(429).json({ success: false, error: "\u05D9\u05E9 \u05DC\u05D4\u05DE\u05EA\u05D9\u05DF \u05DC\u05E4\u05E0\u05D9 \u05E7\u05D1\u05D9\u05E2\u05EA \u05EA\u05D5\u05E8 \u05E0\u05D5\u05E1\u05E3" });
    }
    const tenantId = req.tenantId;
    const admin = await optionalAdmin(req);
    const canManage = admin ? await adminCanManageTenant(req, admin, tenantId) : false;
    const a = req.body?.appointment || {};
    const block = canManage && a.customer_phone === "\u05D7\u05E1\u05D9\u05DE\u05EA \u05D9\u05D5\u05DE\u05DF";
    if (!block) validateBookingDetails(a);
    if (!validDate(a.appointment_date) || !validTime(a.start_time) || !validTime(a.end_time) || a.start_time >= a.end_time || typeof a.customer_name !== "string" || !a.customer_name.trim() || a.customer_name.length > 100 || !canManage && !phoneDigits(a.customer_phone)) {
      recordBookingTiming();
      return res.status(400).json({ success: false, error: "\u05E4\u05E8\u05D8\u05D9 \u05EA\u05D5\u05E8 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05E0\u05D9\u05DD" });
    }
    const accessToken = (0, import_node_crypto4.randomBytes)(32).toString("hex");
    const id = validId(req.body.requestId) ? req.body.requestId : (0, import_node_crypto4.randomUUID)();
    const ref = getTenantAppointmentDoc(tenantId, id);
    const tenantRef = getTenantDoc(tenantId);
    const configRef = getTenantSettingsDoc(tenantId);
    const guard = doc(db, "tenants", tenantId, "booking_days", a.appointment_date);
    const customerRef = phoneDigits(a.customer_phone) ? doc(db, "tenants", tenantId, "customers", "cust_" + phoneDigits(a.customer_phone)) : null;
    await db.runTransaction(async (tx) => {
      const refs = [tenantRef, configRef, guard, ref, ...customerRef ? [customerRef] : []];
      const snapshots = await tx.getAll(...refs);
      const tenant = snapshots[0], config = snapshots[1], existing = snapshots[3];
      const customer = customerRef ? snapshots[4] : null;
      if (!tenant.exists || !["active", "trial"].includes(tenant.data()?.status)) throw new Error("\u05D4\u05E2\u05E1\u05E7 \u05D0\u05D9\u05E0\u05D5 \u05E4\u05E2\u05D9\u05DC");
      if (existing.exists) throw new Error("\u05D1\u05E7\u05E9\u05D4 \u05D6\u05D5 \u05DB\u05D1\u05E8 \u05E0\u05E9\u05DE\u05E8\u05D4; \u05D9\u05E9 \u05DC\u05E8\u05E2\u05E0\u05DF \u05D0\u05EA \u05D4\u05D9\u05D5\u05DE\u05DF");
      let service;
      service = config.data()?.services?.find((x) => String(x.id) === String(a.service_id));
      if (!block && !(service?.name || String(a.service_name || "").trim())) throw new Error("\u05D7\u05D5\u05D1\u05D4 \u05DC\u05D1\u05D7\u05D5\u05E8 \u05D8\u05D9\u05E4\u05D5\u05DC \u05DE\u05E4\u05D5\u05E8\u05D8");
      if (!canManage) {
        service = config.data()?.services?.find((x) => String(x.id) === String(a.service_id));
        if (!service) throw new Error("\u05D4\u05E9\u05D9\u05E8\u05D5\u05EA \u05D0\u05D9\u05E0\u05D5 \u05D6\u05DE\u05D9\u05DF");
        const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
        if (minutes(a.end_time) - minutes(a.start_time) !== Number(service.duration_minutes)) throw new Error("\u05DE\u05E9\u05DA \u05EA\u05D5\u05E8 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF");
        const clock = israelClock();
        if (a.appointment_date < clock.dateIso || a.appointment_date === clock.dateIso && a.start_time <= clock.timeStr) throw new Error("\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05E7\u05D1\u05D5\u05E2 \u05EA\u05D5\u05E8 \u05D1\u05E2\u05D1\u05E8");
        const day = (/* @__PURE__ */ new Date(a.appointment_date + "T12:00:00Z")).getUTCDay();
        const sch = config.data()?.scheduleSettings || {};
        const open = day === 5 ? sch.fridayOpen : sch.businessOpen, close = day === 5 ? sch.fridayClose : sch.businessClose;
        if (day === 6 || !validTime(open) || !validTime(close) || a.start_time < open || a.end_time > close) throw new Error("\u05D4\u05E9\u05E2\u05D4 \u05DE\u05D7\u05D5\u05E5 \u05DC\u05E9\u05E2\u05D5\u05EA \u05D4\u05E4\u05E2\u05D9\u05DC\u05D5\u05EA");
      }
      const sameDay = await tx.get(getTenantAppointmentsRef(tenantId).where("appointment_date", "==", a.appointment_date));
      if (sameDay.docs.some((d) => (d.data().calendarGeneration || "initial") === (tenant.data()?.calendarGeneration || "initial") && overlaps(d.data(), a))) throw new Error("\u05D4\u05E9\u05E2\u05D4 \u05D4\u05D6\u05D5 \u05DB\u05D1\u05E8 \u05E0\u05EA\u05E4\u05E1\u05D4, \u05E0\u05D0 \u05DC\u05D1\u05D7\u05D5\u05E8 \u05E9\u05E2\u05D4 \u05D0\u05D7\u05E8\u05EA");
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const saved = { customer_name: a.customer_name.trim(), customer_phone: String(a.customer_phone || ""), customer_phone_normalized: phoneDigits(a.customer_phone), recordType: block ? "calendar_block" : "appointment", service_id: a.service_id ?? 0, service_name: service?.name || String(a.service_name || ""), price: service?.price ?? Number(a.price || 0), appointment_date: a.appointment_date, start_time: a.start_time, end_time: a.end_time, status: "active", notes: String(a.notes || "").slice(0, 2e3), created_at: now, createdAt: now, updatedAt: now, tenantId, accessTokenHash: hash(accessToken) };
      tx.create(ref, { ...saved, calendarGeneration: tenant.data()?.calendarGeneration || "initial" });
      tx.update(tenantRef, { calendarRevision: Number(tenant.data()?.calendarRevision || 0) + 1 });
      tx.create(ref.collection("audit").doc(), { type: "created", at: saved.createdAt, by: canManage ? "admin" : "client", after: scheduleSnapshot(saved) });
      if (customerRef && !customer?.exists) tx.create(customerRef, { full_name: saved.customer_name, phone: saved.customer_phone, notes: "", created_at: saved.created_at, last_login_at: saved.created_at });
      tx.set(guard, { updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
    });
    invalidateTenantCaches(tenantId);
    recordBookingTiming();
    res.json({ success: true, id, accessToken });
  } catch (err) {
    recordBookingTiming();
    const quotaExceeded = noteFirestoreQuota(err, "book appointment");
    res.status(quotaExceeded ? 503 : 409).json({ success: false, error: quotaExceeded ? "Firestore quota temporarily exhausted" : err.message });
  }
});
async function verifiedCustomer(req) {
  const token = req.body?.customerAccess;
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return null;
  const snap = await doc(db, "tenants", req.tenantId, "customer_access", hash(token)).get();
  if (!snap.exists) return null;
  const data = snap.data();
  const valid = data.persistent === true || typeof data.expiresAt === "number" && data.expiresAt > Date.now();
  return valid && typeof data.phone === "string" ? { phone: data.phone, legacyIds: data.legacyIds || [] } : null;
}
app.post("/api/customer/access/check", async (req, res) => {
  try {
    const customer = await verifiedCustomer(req);
    res.json({ success: true, verified: !!customer && customer.phone === phoneDigits(req.body.phone) });
  } catch {
    res.status(503).json({ success: false, error: "\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05D0\u05DE\u05EA \u05DB\u05E0\u05D9\u05E1\u05D4 \u05DB\u05E2\u05EA" });
  }
});
app.post("/api/customer/recovery/start", async (req, res) => {
  try {
    const phone = phoneDigits(req.body.phone), tenantId = req.tenantId;
    if (!phone) return res.status(400).json({ success: false, error: "\u05DE\u05E1\u05E4\u05E8 \u05D8\u05DC\u05E4\u05D5\u05DF \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF" });
    await activeTenant(tenantId);
    const ref = doc(db, "tenants", tenantId, "customer_recovery", hash(phone));
    const code = String((0, import_node_crypto4.randomInt)(1e5, 1e6)), challenge = (0, import_node_crypto4.randomUUID)();
    await db.runTransaction(async (tx) => {
      const old = await tx.get(ref);
      if (old.exists && Date.now() - old.data().sentAt < 6e4) throw new Error("\u05D9\u05E9 \u05DC\u05D4\u05DE\u05EA\u05D9\u05DF \u05D3\u05E7\u05D4 \u05DC\u05E4\u05E0\u05D9 \u05D1\u05E7\u05E9\u05EA \u05E7\u05D5\u05D3 \u05E0\u05D5\u05E1\u05E3");
      tx.set(ref, { phone, challenge, codeHash: hash(challenge + code), sentAt: Date.now(), expiresAt: Date.now() + 5 * 6e4, attempts: 0, used: false });
    });
    if (isDispatchRateLimited("recover:" + req.ip)) throw new Error("\u05D1\u05E7\u05E9\u05D5\u05EA \u05E8\u05D1\u05D5\u05EA \u05DE\u05D3\u05D9, \u05E0\u05E1\u05D5 \u05E9\u05D5\u05D1 \u05DE\u05D0\u05D5\u05D7\u05E8 \u05D9\u05D5\u05EA\u05E8");
    if (process.env.SMS_SENDING_ENABLED === "false") throw new Error("\u05E9\u05DC\u05D9\u05D7\u05EA SMS \u05DE\u05D5\u05E9\u05D1\u05EA\u05EA \u05DB\u05E2\u05EA");
    const result = await sendSmsViaProvider(phone, `\u05E7\u05D5\u05D3 \u05DC\u05D0\u05D7\u05D6\u05D5\u05E8 \u05D4\u05EA\u05D5\u05E8\u05D9\u05DD \u05E9\u05DC\u05DA: ${code}. \u05D4\u05E7\u05D5\u05D3 \u05EA\u05E7\u05E3 \u05DC-5 \u05D3\u05E7\u05D5\u05EA. \u05D0\u05D9\u05DF \u05DC\u05DE\u05E1\u05D5\u05E8 \u05D0\u05D5\u05EA\u05D5 \u05DC\u05D0\u05D7\u05E8\u05D9\u05DD.`, tenantId);
    if (!result.success) throw new Error("\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05E9\u05DC\u05D5\u05D7 \u05E7\u05D5\u05D3 \u05DB\u05E8\u05D2\u05E2");
    res.json({ success: true, challenge });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});
app.post("/api/customer/recovery/verify", async (req, res) => {
  try {
    const tenantId = req.tenantId, phone = phoneDigits(req.body.phone), code = String(req.body.code || ""), challenge = req.body.challenge;
    if (!phone || !/^\d{6}$/.test(code) || !validId(challenge)) throw new Error("\u05E7\u05D5\u05D3 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF");
    await activeTenant(tenantId);
    const ref = doc(db, "tenants", tenantId, "customer_recovery", hash(phone));
    const token = (0, import_node_crypto4.randomBytes)(32).toString("hex");
    const valid = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref), d = snap.data();
      if (!d || d.used || d.expiresAt < Date.now() || d.attempts >= 5 || d.challenge !== challenge) return false;
      if (hash(challenge + code) !== d.codeHash) {
        tx.update(ref, { attempts: d.attempts + 1 });
        return false;
      }
      tx.update(ref, { used: true });
      tx.create(doc(db, "tenants", tenantId, "customer_access", hash(token)), { phone, persistent: true, createdAt: (/* @__PURE__ */ new Date()).toISOString() });
      return true;
    });
    if (!valid) throw new Error("\u05D4\u05E7\u05D5\u05D3 \u05E9\u05D2\u05D5\u05D9 \u05D0\u05D5 \u05E4\u05D2 \u05EA\u05D5\u05E7\u05E3");
    const rows = await getTenantAppointmentsRef(tenantId).get();
    const own = rows.docs.filter((d) => phoneDigits(d.data().customer_phone) === phone);
    await doc(db, "tenants", tenantId, "customer_access", hash(token)).update({ legacyIds: own.filter((d) => !d.data().customer_phone_normalized).map((d) => d.id) });
    invalidateTenantCaches(tenantId);
    res.json({ success: true, customerAccess: token, customerName: own[0]?.data().customer_name || "" });
  } catch (err) {
    res.status(403).json({ success: false, error: err.message });
  }
});
app.post("/api/admin/appointments/update", requireAdmin, async (req, res) => {
  try {
    const tenantId = req.tenantId, id = req.body.appointmentId, a = req.body.appointment || {};
    if (!validId(id)) throw new Error("\u05DE\u05D6\u05D4\u05D4 \u05EA\u05D5\u05E8 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF");
    const newId = (0, import_node_crypto4.randomUUID)(), newRef = getTenantAppointmentDoc(tenantId, newId);
    let moved = false;
    await db.runTransaction(async (tx) => {
      const tenantRef = getTenantDoc(tenantId), ref = getTenantAppointmentDoc(tenantId, id);
      const [tenant, snap] = await tx.getAll(tenantRef, ref);
      if (!snap.exists) throw new Error("\u05D4\u05EA\u05D5\u05E8 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0");
      const before = normalizeAppointment(snap.data()), generation = tenant.data()?.calendarGeneration || "initial";
      if (before.status !== "active" || (before.calendarGeneration || "initial") !== generation) throw new Error("\u05E0\u05D9\u05EA\u05DF \u05DC\u05E2\u05E8\u05D5\u05DA \u05E8\u05E7 \u05EA\u05D5\u05E8 \u05E4\u05E2\u05D9\u05DC \u05D1\u05D9\u05D5\u05DE\u05DF \u05D4\u05E0\u05D5\u05DB\u05D7\u05D9");
      const after = { ...before, ...Object.fromEntries(["customer_name", "customer_phone", "service_id", "service_name", "appointment_date", "start_time", "end_time", "notes", "price"].filter((k) => a[k] !== void 0).map((k) => [k, a[k]])) };
      if (before.recordType !== "calendar_block" && before.customer_phone !== "\u05D7\u05E1\u05D9\u05DE\u05EA \u05D9\u05D5\u05DE\u05DF") validateBookingDetails(after);
      if (!validDate(after.appointment_date) || !validTime(after.start_time) || !validTime(after.end_time) || after.start_time >= after.end_time) throw new Error("\u05EA\u05D0\u05E8\u05D9\u05DA \u05D0\u05D5 \u05E9\u05E2\u05D4 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05E0\u05D9\u05DD");
      const sameDay = await tx.get(getTenantAppointmentsRef(tenantId).where("appointment_date", "==", after.appointment_date));
      if (sameDay.docs.some((d) => d.id !== id && (d.data().calendarGeneration || "initial") === generation && overlaps(d.data(), after))) throw new Error("\u05D4\u05E9\u05E2\u05D4 \u05D4\u05D6\u05D5 \u05DB\u05D1\u05E8 \u05E0\u05EA\u05E4\u05E1\u05D4");
      const now = (/* @__PURE__ */ new Date()).toISOString();
      if (after.notes !== void 0 && (typeof after.notes !== "string" || after.notes.length > 2e3)) throw new Error("\u05D4\u05E2\u05E8\u05D5\u05EA \u05DC\u05D0 \u05EA\u05E7\u05D9\u05E0\u05D5\u05EA");
      if (after.price !== void 0 && (!Number.isFinite(after.price) || after.price < 0)) throw new Error("\u05DE\u05D7\u05D9\u05E8 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF");
      if (typeof after.service_name !== "string" || !after.service_name.trim()) throw new Error("\u05D7\u05D5\u05D1\u05D4 \u05DC\u05D4\u05D6\u05D9\u05DF \u05D8\u05D9\u05E4\u05D5\u05DC \u05DE\u05E4\u05D5\u05E8\u05D8");
      after.customer_phone_normalized = phoneDigits(after.customer_phone);
      after.updatedAt = now;
      moved = before.appointment_date !== after.appointment_date || before.start_time !== after.start_time || before.end_time !== after.end_time;
      const event = { type: moved ? "rescheduled" : "edited", at: now, by: "admin", uid: req.adminPayload.uid, before: scheduleSnapshot(before), after: scheduleSnapshot(after) };
      if (moved) {
        tx.update(ref, { status: "rescheduled", updatedAt: now, rescheduledTo: newId });
        tx.create(newRef, { ...after, status: "active", calendarGeneration: generation, rescheduledFrom: id, capabilitySourceId: before.capabilitySourceId || id, createdAt: now, created_at: now, originalCreatedAt: before.originalCreatedAt || before.createdAt, accessTokenHash: before.accessTokenHash || null });
        tx.create(newRef.collection("audit").doc(), event);
      } else {
        tx.update(ref, after);
      }
      tx.create(ref.collection("audit").doc(), event);
      tx.set(doc(db, "tenants", tenantId, "booking_days", before.appointment_date), { updatedAt: now });
      tx.set(doc(db, "tenants", tenantId, "booking_days", after.appointment_date), { updatedAt: now });
      tx.update(tenantRef, { calendarRevision: Number(tenant.data()?.calendarRevision || 0) + 1 });
    });
    invalidateTenantCaches(tenantId);
    res.json({ success: true, id: moved ? newId : id });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});
app.post("/api/admin/appointments/audit", requireAdmin, async (req, res) => {
  try {
    if (!validId(req.body.appointmentId)) throw new Error("\u05DE\u05D6\u05D4\u05D4 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF");
    const snap = await getTenantAppointmentDoc(req.tenantId, req.body.appointmentId).collection("audit").orderBy("at").get();
    res.json({ success: true, events: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});
async function recentPasswordAuth(req) {
  const raw = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const token = await (0, import_auth.getAuth)().verifyIdToken(raw, true);
  if (token.firebase?.sign_in_provider !== "password" || Date.now() / 1e3 - token.auth_time > 120) throw new Error("\u05D9\u05E9 \u05DC\u05D0\u05DE\u05EA \u05DE\u05D7\u05D3\u05E9 \u05D0\u05EA \u05E1\u05D9\u05E1\u05DE\u05EA \u05D4\u05DE\u05E0\u05D4\u05DC \u05DC\u05E4\u05E0\u05D9 \u05D4\u05D0\u05D9\u05E4\u05D5\u05E1");
}
async function exportCalendar(req, res) {
  try {
    const forReset = req.path === "/api/super-admin/calendar/export";
    if (forReset) await recentPasswordAuth(req);
    const tenantId = forReset ? String(req.body?.tenantId || "").trim() : req.tenantId;
    if (!validId(tenantId)) throw new Error("\u05D9\u05E9 \u05DC\u05D1\u05D7\u05D5\u05E8 \u05E2\u05E1\u05E7 \u05EA\u05E7\u05D9\u05DF");
    if (forReset) await assertSuperAdminPrivacyAccess(req, tenantId);
    const tenant = await getTenantDoc(tenantId).get();
    if (!tenant.exists) throw new Error("\u05D4\u05E2\u05E1\u05E7 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0");
    const revision = Number(tenant.data()?.calendarRevision || 0);
    const rows = await getTenantAppointmentsRef(tenantId).get();
    const appointments = new Array(rows.docs.length);
    await runBounded(rows.docs.map((d, index) => ({ d, index })), 20, async ({ d, index }) => {
      const audit = await d.ref.collection("audit").orderBy("at").get();
      const { accessTokenHash, ...data } = normalizeAppointment({ ...d.data(), id: d.id });
      appointments[index] = { ...data, audit: audit.docs.map((e) => ({ id: e.id, ...e.data() })) };
    });
    const resetRecords = await collection(db, "tenants", tenantId, "calendar_resets").get();
    const latest = await getTenantDoc(tenantId).get();
    if (Number(latest.data()?.calendarRevision || 0) !== revision) throw new Error("\u05D4\u05D9\u05D5\u05DE\u05DF \u05D4\u05E9\u05EA\u05E0\u05D4 \u05D1\u05DE\u05D4\u05DC\u05DA \u05D4\u05D9\u05D9\u05E6\u05D5\u05D0; \u05D9\u05E9 \u05DC\u05E0\u05E1\u05D5\u05EA \u05E9\u05D5\u05D1");
    const exportId = (0, import_node_crypto4.randomUUID)(), backup = { schemaVersion: 43, tenantId, exportedAt: (/* @__PURE__ */ new Date()).toISOString(), calendarGeneration: tenant.data()?.calendarGeneration || "initial", appointments, resetHistory: resetRecords.docs.map((d) => ({ id: d.id, ...d.data() })) };
    if (!forReset) return res.json({ success: true, backup });
    const digest = hash(JSON.stringify(backup));
    await doc(db, "tenants", tenantId, "calendar_exports", exportId).create({ revision, digest, uid: req.adminPayload.uid, createdAt: Date.now(), used: false, count: appointments.length });
    await writePrivacyAudit(privacyAuditEntry({ type: "calendar_export", tenantId, actorUid: req.adminPayload.uid, actorRole: "super_admin", mode: req.privacyAccess?.mode, meta: { count: appointments.length } }));
    res.json({ success: true, exportId, digest, backup });
  } catch (err) {
    res.status(err?.code === "PRIVACY_ACCESS_REQUIRED" ? 403 : 400).json({ success: false, code: err?.code, error: err.message });
  }
}
app.post("/api/admin/calendar/export", requireAdmin, exportCalendar);
app.post("/api/super-admin/calendar/export", requireSuperAdmin, exportCalendar);
async function exportTenantActivity(req, res) {
  try {
    const tenantId = req.tenantId;
    const { start, end, period } = activityRange(req.body);
    const tenant = await getTenantDoc(tenantId).get();
    if (!tenant.exists) throw new Error("\u05D4\u05E2\u05E1\u05E7 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0");
    const rows = await getTenantAppointmentsRef(tenantId).where("appointment_date", ">=", start).where("appointment_date", "<", end).get();
    const appointments = new Array(rows.docs.length);
    await runBounded(rows.docs.map((d, index) => ({ d, index })), 20, async ({ d, index }) => {
      const audit = await d.ref.collection("audit").orderBy("at").get();
      const { accessTokenHash, ...data } = normalizeAppointment({ ...d.data(), id: d.id });
      const tenantData = tenant.data() || {};
      appointments[index] = { ...data, ...(data.calendarGeneration || "initial") !== (tenantData.calendarGeneration || "initial") ? { archivedAt: tenantData.calendarResetAt || "archived" } : {}, audit: audit.docs.map((e) => ({ id: e.id, ...e.data() })) };
    });
    res.json({ success: true, tenant: { id: tenantId, name: tenant.data()?.name || tenantId }, period, start, end, appointments });
  } catch (err) {
    const quotaExceeded = noteFirestoreQuota(err, "super admin activity export");
    res.status(quotaExceeded ? 503 : 400).json({ success: false, error: quotaExceeded ? "\u05DE\u05DB\u05E1\u05EA \u05DE\u05E1\u05D3 \u05D4\u05E0\u05EA\u05D5\u05E0\u05D9\u05DD \u05DE\u05DC\u05D0\u05D4 \u05D6\u05DE\u05E0\u05D9\u05EA" : "\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05D9\u05D9\u05E6\u05D0 \u05D0\u05EA \u05D3\u05D5\u05D7 \u05D4\u05E4\u05E2\u05D9\u05DC\u05D5\u05EA" });
  }
}
app.post("/api/admin/tenant-activity/export", requireAdmin, exportTenantActivity);
app.post("/api/super-admin/tenant-activity/export", requireSuperAdmin, requireAdmin, exportTenantActivity);
app.post("/api/admin/business-export", requireAdmin, async (req, res) => {
  try {
    const tenantId = req.tenantId, { start, end, period } = activityRange(req.body);
    const tenantRef = getTenantDoc(tenantId), [tenant, config, customersSnap, appointmentsSnap, logsSnap] = await Promise.all([
      tenantRef.get(),
      getTenantSettingsDoc(tenantId).get(),
      collection(db, "tenants", tenantId, "customers").get(),
      getTenantAppointmentsRef(tenantId).where("appointment_date", ">=", start).where("appointment_date", "<", end).get(),
      collection(db, "tenants", tenantId, "sms_logs").where("appointmentDate", ">=", start).where("appointmentDate", "<", end).get()
    ]);
    if (!tenant.exists) throw new Error("\u05D4\u05E2\u05E1\u05E7 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0");
    const appointments = new Array(appointmentsSnap.docs.length);
    await runBounded(appointmentsSnap.docs.map((d, index) => ({ d, index })), 20, async ({ d, index }) => {
      const audit = await d.ref.collection("audit").orderBy("at").get();
      const { accessTokenHash, ...data } = normalizeAppointment({ ...d.data(), id: d.id });
      appointments[index] = { ...data, audit: audit.docs.map((e) => ({ id: e.id, ...e.data() })) };
    });
    const publicTenant = {};
    for (const key of ["id", "name", "appShortName", "tagline", "ownerName", "phone", "email", "city", "address", "primaryColor", "secondaryColor", "plan", "status", "customDomain"]) if (tenant.data()?.[key] !== void 0) publicTenant[key] = tenant.data()[key];
    const settings = safeExport({ config: config.data() || {}, smsSettings: (await getTenantSettingsDoc(tenantId, "sms_reminders").get()).data() || {} });
    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, period, start, end, tenant: publicTenant, settings, customers: customersSnap.docs.map((d) => ({ id: d.id, ...d.data() })), appointments, smsLogs: logsSnap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch (err) {
    res.status(400).json({ success: false, error: err?.message || "\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05D4\u05DB\u05D9\u05DF \u05D0\u05EA \u05E7\u05D5\u05D1\u05E5 \u05D4\u05E2\u05E1\u05E7" });
  }
});
app.get("/api/super-admin/customers/export.csv", requireSuperAdmin, async (_req, res) => {
  return res.status(410).json({ success: false, code: "PRIVACY_EXPORT_REMOVED", error: "\u05D9\u05D9\u05E6\u05D5\u05D0 \u05DC\u05E7\u05D5\u05D7\u05D5\u05EA \u05DE\u05DB\u05DC \u05D4\u05E2\u05E1\u05E7\u05D9\u05DD \u05D4\u05D5\u05E1\u05E8 \u05DE\u05D8\u05E2\u05DE\u05D9 \u05E4\u05E8\u05D8\u05D9\u05D5\u05EA. \u05DB\u05DC \u05D1\u05E2\u05DC \u05E2\u05E1\u05E7 \u05D9\u05DB\u05D5\u05DC \u05DC\u05D9\u05D9\u05E6\u05D0 \u05D0\u05EA \u05DC\u05E7\u05D5\u05D7\u05D5\u05EA\u05D9\u05D5 \u05DE\u05D4\u05DC\u05D5\u05D7 \u05E9\u05DC\u05D5." });
});
function safeExport(value) {
  return JSON.parse(JSON.stringify(value, (key, v) => /password|secret|token|apiKey|credential|recoveryCode|codeHash/i.test(key) ? void 0 : v));
}
async function legacyBusinessRows(tenantId, read = (operation) => operation()) {
  const names = ["appointments", "customers", "reminder_locks", "sms_logs", "whatsapp_logs", "settings"];
  const results = new Array(names.length);
  await runBounded(names.map((name, index) => ({ name, index })), 6, async ({ name, index }) => {
    const ref = collection(db, name);
    const rows = await read(() => (tenantId === PRIMARY_TENANT_ID ? ref : ref.where("tenantId", "==", tenantId)).get());
    results[index] = rows.docs.filter((d) => {
      const data = d.data(), matches = data?.tenantId === tenantId || tenantId === PRIMARY_TENANT_ID && !data?.tenantId && (["appointments", "customers", "reminder_locks", "settings", "whatsapp_logs"].includes(name) || d.id.startsWith("sms_alex_beauty_"));
      return matches;
    });
  });
  return results.flat();
}
app.post("/api/super-admin/tenants/:tenantId/export", requireSuperAdmin, async (req, res) => {
  try {
    const tenantId = req.params.tenantId;
    await assertSuperAdminPrivacyAccess(req, tenantId);
    const ref = getTenantDoc(tenantId), tenant = await ref.get();
    if (!tenant.exists) return res.status(404).json({ success: false, error: "\u05D4\u05E2\u05E1\u05E7 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0" });
    if (tenant.data()?.status === "deleting" || tenant.data()?.dataCleanupPending) throw new Error("\u05DE\u05D7\u05D9\u05E7\u05D4 \u05D0\u05D5 \u05E0\u05D9\u05E7\u05D5\u05D9 \u05DB\u05D1\u05E8 \u05D4\u05D7\u05DC\u05D5; \u05D9\u05E9 \u05DC\u05D4\u05E9\u05DC\u05D9\u05DD \u05D0\u05EA \u05D4\u05E4\u05E2\u05D5\u05DC\u05D4 \u05DC\u05E4\u05E0\u05D9 \u05D9\u05D9\u05E6\u05D5\u05D0 \u05D7\u05D3\u05E9");
    const exporter = createBusinessTreeExporter(db), related = {};
    const relatedNames = [SCHEDULE_COLLECTION, DELIVERY_JOBS, "domains", "sms_logs", "reminder_locks", "super_admin_data_wipe_exports", "adminUsers", "tenantAdminIcons"];
    const [tree] = await Promise.all([
      exporter.tree(ref, tenant),
      runBounded(relatedNames, 6, async (name) => {
        const rows = await exporter.read(() => collection(db, name).where("tenantId", "==", tenantId).get());
        const docs = new Array(rows.docs.length);
        await runBounded(rows.docs.map((d, index) => ({ d, index })), 6, async ({ d, index }) => {
          docs[index] = { id: d.id, ...await exporter.tree(d.ref, d) };
        });
        related[name] = docs;
      }),
      (async () => {
        const rows = await legacyBusinessRows(tenantId, exporter.read), docs = new Array(rows.length);
        await runBounded(rows.map((d, index) => ({ d, index })), 6, async ({ d, index }) => {
          docs[index] = { path: d.ref.path, ...await exporter.tree(d.ref, d) };
        });
        related.legacy = docs;
      })()
    ]);
    const appointments = (tree.collections.appointments || []).map((a) => ({ ...a.data, id: a.id, archivedAt: (a.data.calendarGeneration || "initial") !== (tree.data.calendarGeneration || "initial") ? "archived" : null, audit: (a.collections.audit || []).map((e) => ({ ...e.data, id: e.id })) }));
    const backup = safeExport({ activityCsv: activityCsv(tree.data.name || tenantId, appointments), schemaVersion: 51, tenantId, exportedAt: (/* @__PURE__ */ new Date()).toISOString(), tenant: tree, related });
    const exportId = (0, import_node_crypto4.randomUUID)();
    await ref.collection("lifecycle_exports").doc(exportId).create({ uid: req.adminPayload.uid, createdAt: Date.now(), tenantId, stateUpdatedAt: tenant.data()?.updatedAt || null, calendarRevision: Number(tenant.data()?.calendarRevision || 0), purpose: req.body?.purpose === "cleanup" ? "cleanup" : "backup" });
    await writePrivacyAudit(privacyAuditEntry({ type: "tenant_export", tenantId, actorUid: req.adminPayload.uid, actorRole: "super_admin", mode: req.privacyAccess?.mode, meta: { purpose: req.body?.purpose === "cleanup" ? "cleanup" : "backup" } }));
    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, backup, exportId });
  } catch (err) {
    res.status(err?.code === "PRIVACY_ACCESS_REQUIRED" ? 403 : 400).json({ success: false, code: err?.code, error: err.message });
  }
});
app.post("/api/super-admin/tenants/:tenantId/status", requireSuperAdmin, async (req, res) => {
  try {
    await recentPasswordAuth(req);
    const tenantId = req.params.tenantId, suspended = req.body?.suspended;
    if (typeof suspended !== "boolean") throw new Error("\u05D9\u05E9 \u05DC\u05D1\u05D7\u05D5\u05E8 \u05D4\u05E9\u05D1\u05EA\u05D4 \u05D0\u05D5 \u05D4\u05E4\u05E2\u05DC\u05D4");
    if (suspended && req.body?.confirmation !== tenantId) throw new Error("\u05D9\u05E9 \u05DC\u05D4\u05E7\u05DC\u05D9\u05D3 \u05D0\u05EA \u05DE\u05D6\u05D4\u05D4 \u05D4\u05E2\u05E1\u05E7 \u05DC\u05D0\u05D9\u05E9\u05D5\u05E8 \u05D4\u05D4\u05E9\u05D1\u05EA\u05D4");
    await db.runTransaction(async (tx) => {
      const ref = getTenantDoc(tenantId), snap = await tx.get(ref), data = snap.data();
      if (!snap.exists || ["deleted", "deleting"].includes(data?.status)) throw new Error("\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05E9\u05E0\u05D5\u05EA \u05E2\u05E1\u05E7 \u05E9\u05E0\u05DE\u05D7\u05E7");
      if (data?.dataCleanupPending) throw new Error("\u05D9\u05E9 \u05DC\u05D4\u05E9\u05DC\u05D9\u05DD \u05D0\u05EA \u05E0\u05D9\u05E7\u05D5\u05D9 \u05D4\u05D9\u05D5\u05DE\u05DF \u05D5\u05D4\u05DC\u05E7\u05D5\u05D7\u05D5\u05EA \u05DC\u05E4\u05E0\u05D9 \u05E9\u05D9\u05E0\u05D5\u05D9 \u05DE\u05E6\u05D1 \u05D4\u05E2\u05E1\u05E7");
      if (suspended && data?.status === "suspended") return;
      if (!suspended && data?.status !== "suspended") return;
      const refs = ["today", "1day"].map((t) => doc(db, SCHEDULE_COLLECTION, scheduleId(tenantId, t)));
      const schedules = await Promise.all(refs.map((r) => tx.get(r)));
      refs.forEach((r, i) => {
        const patch = schedulePatch(tenantId, i === 0 ? "today" : "1day", schedules[i].data()?.settings || {}, !suspended, schedules[i].data(), Date.now());
        if (patch) tx.set(r, patch, { merge: true });
      });
      tx.update(ref, { status: suspended ? "suspended" : data?.statusBeforeSuspension === "trial" ? "trial" : "active", ...suspended ? { statusBeforeSuspension: data?.status, suspendedAt: Date.now() } : {}, updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
    });
    invalidateTenantCaches(tenantId);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});
app.post("/api/super-admin/tenants/:tenantId/activity/clear", requireSuperAdmin, async (req, res) => {
  const tenantId = req.params.tenantId, ref = getTenantDoc(tenantId), token = (0, import_node_crypto4.randomUUID)();
  let started = false;
  try {
    await recentPasswordAuth(req);
    await assertSuperAdminPrivacyAccess(req, tenantId);
    if (req.body?.confirmation !== tenantId || req.body?.downloadConfirmed !== true) throw new Error("\u05E0\u05D3\u05E8\u05E9 \u05DC\u05E9\u05DE\u05D5\u05E8 \u05D2\u05D9\u05D1\u05D5\u05D9 \u05D5\u05DC\u05D4\u05E7\u05DC\u05D9\u05D3 \u05D0\u05EA \u05DE\u05D6\u05D4\u05D4 \u05D4\u05E2\u05E1\u05E7 \u05DC\u05D0\u05D9\u05E9\u05D5\u05E8");
    await db.runTransaction(async (tx) => {
      const current = await tx.get(ref), data = current.data();
      if (!current.exists || data?.status !== "suspended") throw new Error("\u05D9\u05E9 \u05DC\u05D4\u05E9\u05D1\u05D9\u05EA \u05D0\u05EA \u05D4\u05E2\u05E1\u05E7 \u05D5\u05DC\u05D4\u05D5\u05E8\u05D9\u05D3 \u05D2\u05D9\u05D1\u05D5\u05D9 \u05DC\u05E4\u05E0\u05D9 \u05D4\u05E0\u05D9\u05E7\u05D5\u05D9");
      if (data.dataCleanupPending) {
        if (data.dataCleanupRequestedBy !== req.adminPayload.uid) throw new Error("\u05D4\u05E0\u05D9\u05E7\u05D5\u05D9 \u05E9\u05D9\u05D9\u05DA \u05DC\u05DE\u05E0\u05D4\u05DC \u05D0\u05D7\u05E8");
        if (Number(data.dataCleanupLeaseUntil || 0) > Date.now()) throw new Error("\u05E4\u05E2\u05D5\u05DC\u05EA \u05D4\u05E0\u05D9\u05E7\u05D5\u05D9 \u05DB\u05D1\u05E8 \u05DE\u05EA\u05D1\u05E6\u05E2\u05EA; \u05D9\u05E9 \u05DC\u05D4\u05DE\u05EA\u05D9\u05DF");
      } else {
        const exportId = String(req.body?.exportId || "");
        if (!validId(exportId)) throw new Error("\u05D9\u05E9 \u05DC\u05D4\u05D5\u05E8\u05D9\u05D3 \u05D2\u05D9\u05D1\u05D5\u05D9 \u05DC\u05E4\u05E0\u05D9 \u05D4\u05E0\u05D9\u05E7\u05D5\u05D9");
        const exported = await tx.get(ref.collection("lifecycle_exports").doc(exportId)), backup = exported.data();
        if (!exported.exists || backup?.purpose !== "cleanup" || backup.uid !== req.adminPayload.uid || backup.stateUpdatedAt !== (data.updatedAt || null) || backup.calendarRevision !== Number(data.calendarRevision || 0) || !Number.isFinite(backup.createdAt) || backup.createdAt < Number(data.suspendedAt || 0) || backup.createdAt < Date.now() - 24 * 60 * 6e4) throw new Error("\u05D4\u05D2\u05D9\u05D1\u05D5\u05D9 \u05D7\u05E1\u05E8 \u05D0\u05D5 \u05D0\u05D9\u05E0\u05D5 \u05E2\u05D3\u05DB\u05E0\u05D9; \u05D9\u05E9 \u05DC\u05D4\u05D5\u05E8\u05D9\u05D3 \u05D2\u05D9\u05D1\u05D5\u05D9 \u05D7\u05D3\u05E9");
      }
      tx.update(ref, { dataCleanupPending: true, dataCleanupRequestedBy: req.adminPayload.uid, dataCleanupToken: token, dataCleanupLeaseUntil: Date.now() + 10 * 6e4 });
    });
    started = true;
    invalidateTenantCaches(tenantId);
    const [locks, jobs] = await Promise.all([ref.collection("reminder_locks").get(), collection(db, DELIVERY_JOBS).where("tenantId", "==", tenantId).get()]);
    const inFlight = locks.docs.some((d) => {
      const v = d.data();
      return ["prepared", "sending"].includes(v.status) && Number(v.leaseUntil) > Date.now() || v.status === "in_progress" && Date.parse(v.claimedAt) > Date.now() - 12e4;
    }) || jobs.docs.some((d) => d.data().token && Number(d.data().nextCheckAt) > Date.now());
    if (inFlight) throw new Error("\u05D9\u05E9 \u05D4\u05D5\u05D3\u05E2\u05EA SMS \u05D1\u05EA\u05D4\u05DC\u05D9\u05DA \u05E9\u05DC\u05D9\u05D7\u05D4 \u05D0\u05D5 \u05D1\u05D3\u05D9\u05E7\u05EA \u05DE\u05E1\u05D9\u05E8\u05D4. \u05D9\u05E9 \u05DC\u05D4\u05DE\u05EA\u05D9\u05DF \u05E9\u05EA\u05D9 \u05D3\u05E7\u05D5\u05EA \u05D5\u05DC\u05E0\u05E1\u05D5\u05EA \u05E9\u05D5\u05D1");
    const activityCollections = ["appointments", "customers", "sms_logs", "whatsapp_logs", "reminder_locks", "booking_days", "customer_access", "customer_recovery", "calendar_resets", "calendar_exports", "lifecycle_exports", "support_grants"];
    await runBounded(activityCollections, 3, async (name) => {
      await db.recursiveDelete(ref.collection(name));
    });
    for (const name of [DELIVERY_JOBS, "sms_logs", "reminder_locks", "super_admin_data_wipe_exports"]) {
      const rows = await collection(db, name).where("tenantId", "==", tenantId).get();
      await runBounded(rows.docs, 3, async (d) => {
        await db.recursiveDelete(d.ref);
      });
    }
    const legacy = (await legacyBusinessRows(tenantId)).filter((d) => d.ref.path.split("/")[0] !== "settings");
    await runBounded(legacy, 3, async (d) => {
      await db.recursiveDelete(d.ref);
    });
    const readCleanupRemainders = async () => {
      const [appointments, customers, legacyRows] = await Promise.all([
        ref.collection("appointments").get(),
        ref.collection("customers").get(),
        legacyBusinessRows(tenantId)
      ]);
      return [
        ...appointments.docs,
        ...customers.docs,
        ...legacyRows.filter((d) => ["appointments", "customers"].includes(d.ref.path.split("/")[0]))
      ];
    };
    for (let pass = 0; pass < 3; pass++) {
      const remaining2 = await readCleanupRemainders();
      if (!remaining2.length) break;
      await runBounded(remaining2, 3, async (d) => {
        await db.recursiveDelete(d.ref);
      });
    }
    const remaining = await readCleanupRemainders();
    if (remaining.length) throw new Error(`\u05D4\u05E0\u05D9\u05E7\u05D5\u05D9 \u05DC\u05D0 \u05D4\u05D5\u05E9\u05DC\u05DD: \u05E0\u05D5\u05EA\u05E8\u05D5 ${remaining.length} \u05E8\u05E9\u05D5\u05DE\u05D5\u05EA \u05EA\u05D5\u05E8\u05D9\u05DD \u05D0\u05D5 \u05DC\u05E7\u05D5\u05D7\u05D5\u05EA; \u05D4\u05E2\u05E1\u05E7 \u05D9\u05D9\u05E9\u05D0\u05E8 \u05DE\u05D5\u05E9\u05D1\u05EA`);
    const schedules = await collection(db, SCHEDULE_COLLECTION).where("tenantId", "==", tenantId).get();
    await runBounded(schedules.docs, 3, async (d) => {
      await d.ref.update({ enabled: false, nextRunAt: null, processingToken: null, revision: (0, import_node_crypto4.randomUUID)(), attempts: 0, lastRun: null, lastAttention: null, attention: false, lastCompletedRunDate: null });
    });
    await db.runTransaction(async (tx) => {
      const current = await tx.get(ref);
      if (current.data()?.dataCleanupToken !== token) throw new Error("\u05E4\u05E2\u05D5\u05DC\u05EA \u05D4\u05E0\u05D9\u05E7\u05D5\u05D9 \u05D4\u05D5\u05D7\u05DC\u05E4\u05D4; \u05D9\u05E9 \u05DC\u05E8\u05E2\u05E0\u05DF");
      tx.update(ref, { dataCleanupPending: false, dataCleanupToken: null, dataCleanupLeaseUntil: 0, lastDataCleanupAt: (/* @__PURE__ */ new Date()).toISOString(), calendarGeneration: (0, import_node_crypto4.randomUUID)(), calendarResetAt: null, calendarRevision: Number(current.data()?.calendarRevision || 0) + 1, totalAppointments: 0, totalCustomers: 0, totalRevenue: 0, updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
    });
    recentSmsLogs = recentSmsLogs.filter((entry) => entry.tenantId !== tenantId);
    await writePrivacyAudit(privacyAuditEntry({ type: "activity_clear", tenantId, actorUid: req.adminPayload.uid, actorRole: "super_admin", mode: req.privacyAccess?.mode }));
    invalidateTenantCaches(tenantId);
    res.json({ success: true, status: "suspended" });
  } catch (err) {
    if (started) await db.runTransaction(async (tx) => {
      const current = await tx.get(ref);
      if (current.data()?.dataCleanupToken === token) tx.update(ref, { dataCleanupLeaseUntil: 0 });
    }).catch(() => {
    });
    invalidateTenantCaches(tenantId);
    res.status(400).json({ success: false, cleanupPending: started, error: err.message || "\u05D4\u05E0\u05D9\u05E7\u05D5\u05D9 \u05E0\u05E7\u05D8\u05E2; \u05E0\u05D9\u05EA\u05DF \u05DC\u05D4\u05E9\u05DC\u05D9\u05DD \u05D0\u05D5\u05EA\u05D5 \u05D1\u05DC\u05D7\u05D9\u05E6\u05D4 \u05E0\u05D5\u05E1\u05E4\u05EA" });
  }
});
app.post("/api/admin/settings/services", requireAdmin, async (req, res) => {
  try {
    const { services } = req.body;
    if (!Array.isArray(services) || services.length > 200 || services.some((x) => !x || typeof x.name !== "string" || !x.name.trim() || !Number.isFinite(x.price) || x.price < 0 || !Number.isInteger(x.duration_minutes) || x.duration_minutes < 5 || x.duration_minutes > 720)) {
      return res.status(400).json({ success: false, error: "Invalid services format" });
    }
    await setDoc(
      getTenantSettingsDoc(String(req.body?.tenantId || req.tenantId || "alex_beauty"), "config"),
      { services, updatedAt: (/* @__PURE__ */ new Date()).toISOString() },
      { merge: true }
    );
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
app.post("/api/admin/settings/schedule", requireAdmin, async (req, res) => {
  try {
    const { schedule } = req.body;
    if (!schedule || typeof schedule !== "object" || !validTime(schedule.businessOpen) || !validTime(schedule.businessClose) || schedule.businessOpen >= schedule.businessClose || !Number.isInteger(schedule.durationMinutes) || schedule.durationMinutes < 5 || schedule.durationMinutes > 720) {
      return res.status(400).json({ success: false, error: "Invalid schedule format" });
    }
    await setDoc(
      getTenantSettingsDoc(String(req.body?.tenantId || req.tenantId || "alex_beauty"), "config"),
      {
        scheduleSettings: {
          businessOpen: schedule.businessOpen,
          businessClose: schedule.businessClose,
          fridayOpen: schedule.fridayOpen || "09:20",
          fridayClose: schedule.fridayClose || "15:00",
          durationMinutes: Number(schedule.durationMinutes) || 90
        },
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      { merge: true }
    );
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
app.post("/api/admin/migrate-legacy-alex", requireSuperAdmin, async (req, res, next) => {
  try {
    await assertSuperAdminPrivacyAccess(req, PRIMARY_TENANT_ID);
    await ensurePrimaryTenant();
    await writePrivacyAudit(privacyAuditEntry({ type: "legacy_migration", tenantId: PRIMARY_TENANT_ID, actorUid: req.adminPayload.uid, actorRole: "super_admin", mode: req.privacyAccess?.mode }));
    res.json({ success: true, message: "Migration completed; source data preserved" });
  } catch (err) {
    if (err?.code === "PRIVACY_ACCESS_REQUIRED") return res.status(403).json({ success: false, code: err.code, error: err.message });
    next(err);
  }
});
app.post("/api/customers/upsert", requireAdmin, async (req, res) => {
  try {
    const { full_name, phone, notes } = req.body;
    const tenantId = String(req.body?.tenantId || req.tenantId || "alex_beauty");
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || cleanPhone.length < 7) {
      return res.status(400).json({ success: false, error: "\u05DE\u05E1\u05E4\u05E8 \u05D8\u05DC\u05E4\u05D5\u05DF \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF" });
    }
    const trimmedName = (full_name || "").trim();
    const docId = `cust_${cleanPhone}`;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const customerRef = doc(db, "tenants", tenantId, "customers", docId);
    const snap = await getDoc(customerRef);
    if (snap.exists) {
      const existing = snap.data();
      await setDoc(
        customerRef,
        {
          full_name: trimmedName || existing.full_name || "\u05DC\u05E7\u05D5\u05D7/\u05D4",
          phone: phone?.trim() || existing.phone,
          last_login_at: nowIso,
          ...notes !== void 0 ? { notes } : {}
        },
        { merge: true }
      );
    } else {
      await setDoc(customerRef, {
        full_name: trimmedName || "\u05DC\u05E7\u05D5\u05D7/\u05D4",
        phone: phone?.trim() || cleanPhone,
        created_at: nowIso,
        last_login_at: nowIso,
        notes: notes || ""
      });
    }
    superAdminTenantsCache = null;
    return res.json({ success: true });
  } catch (err) {
    console.error("[Customers Upsert] Error:", err);
    const quotaExceeded = noteFirestoreQuota(err, "customer upsert");
    return res.status(quotaExceeded ? 503 : 500).json({ success: false, error: quotaExceeded ? "Firestore quota temporarily exhausted" : err.message });
  }
});
app.get("/api/admin/customers", requireAdmin, async (req, res) => {
  try {
    const tenantId = String(req.query?.tenant || req.tenantId || "alex_beauty");
    const [custsSnap, appointmentRows] = await Promise.all([
      getDocs(collection(db, "tenants", tenantId, "customers")),
      cachedAppointmentRows(tenantId, true)
    ]);
    const appointmentsByPhone = {};
    appointmentRows.forEach((data) => {
      const phone = normalizePhone(data.customer_phone);
      if (!phone || phone.length < 7) return;
      if (data.customer_phone === "\u05D7\u05E1\u05D9\u05DE\u05EA \u05D9\u05D5\u05DE\u05DF" || data.customer_phone === "\u05E9\u05E8\u05D9\u05D5\u05DF \u05D9\u05D6\u05D5\u05DD" || data.customer_name && data.customer_name.includes("\u{1F512}")) {
        return;
      }
      if (!appointmentsByPhone[phone]) {
        appointmentsByPhone[phone] = {
          count: 0,
          lastDate: data.appointment_date || "",
          name: data.customer_name || ""
        };
      }
      if (data.status !== "cancelled") {
        appointmentsByPhone[phone].count += 1;
      }
      if (data.appointment_date && data.appointment_date > appointmentsByPhone[phone].lastDate) {
        appointmentsByPhone[phone].lastDate = data.appointment_date;
      }
    });
    const customersMap = /* @__PURE__ */ new Map();
    custsSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const clean = normalizePhone(data.phone) || docSnap.id.replace("cust_", "");
      const apptInfo = appointmentsByPhone[clean];
      customersMap.set(clean, {
        id: docSnap.id,
        full_name: data.full_name || apptInfo?.name || "\u05DC\u05E7\u05D5\u05D7/\u05D4",
        phone: data.phone || clean,
        created_at: data.created_at || (/* @__PURE__ */ new Date()).toISOString(),
        last_login_at: data.last_login_at || data.created_at || (/* @__PURE__ */ new Date()).toISOString(),
        notes: data.notes || "",
        totalAppointments: apptInfo ? apptInfo.count : 0,
        lastAppointmentDate: apptInfo ? apptInfo.lastDate : ""
      });
    });
    const customersList = Array.from(customersMap.values()).sort(
      (a, b) => (b.last_login_at || b.created_at || "").localeCompare(a.last_login_at || a.created_at || "")
    );
    return res.json({ success: true, customers: customersList });
  } catch (err) {
    console.error("[Admin Customers API] Error:", err);
    const quotaExceeded = noteFirestoreQuota(err, "admin customers");
    return res.status(quotaExceeded ? 503 : 500).json({ success: false, error: quotaExceeded ? "Firestore quota temporarily exhausted" : err.message });
  }
});
async function anonymizeAppointmentDocs(docs, nowIso, cancelFuture) {
  const clock = israelClock();
  let futureCancelled = 0;
  await runBounded(docs, 10, async (d) => {
    const data = d.data() || {};
    const future = cancelFuture && isFutureActiveAppointment(data, clock);
    if (future) futureCancelled++;
    await d.ref.update({
      ...anonymizedAppointmentPatch(nowIso),
      ...future ? { status: "cancelled", cancelledAt: nowIso, cancelledBy: "admin", cancellationReason: "\u05DE\u05D7\u05D9\u05E7\u05EA \u05E4\u05E8\u05D8\u05D9 \u05DC\u05E7\u05D5\u05D7" } : {}
    });
    const audit = await d.ref.collection("audit").get();
    await runBounded(audit.docs, 10, async (event) => {
      const e = event.data() || {};
      await event.ref.update({
        ...e.before ? { before: anonymizeAuditSnapshot(e.before) } : {},
        ...e.after ? { after: anonymizeAuditSnapshot(e.after) } : {},
        ...e.reason ? { reason: "" } : {}
      });
    });
  });
  return futureCancelled;
}
async function eraseCustomer(req, res) {
  try {
    const tenantId = req.tenantId;
    const id = String(req.params.id || "");
    if (!validId(id)) return res.status(400).json({ success: false, error: "\u05DE\u05D6\u05D4\u05D4 \u05DC\u05E7\u05D5\u05D7 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF" });
    const customerRef = doc(db, "tenants", tenantId, "customers", id);
    const customerSnap = await customerRef.get();
    const phone = phoneDigits(customerSnap.data()?.phone) || phoneDigits(id.replace(/^cust_/, "")) || phoneDigits(req.body?.phone);
    if (!customerSnap.exists && !phone) return res.status(404).json({ success: false, error: "\u05D4\u05DC\u05E7\u05D5\u05D7 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0" });
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const admin = req.adminPayload;
    const [appointmentsSnap, customersSnap, smsLogsSnap, accessSnap, locksSnap, jobsSnap] = await Promise.all([
      getTenantAppointmentsRef(tenantId).get(),
      collection(db, "tenants", tenantId, "customers").get(),
      collection(db, "tenants", tenantId, "sms_logs").get(),
      phone ? collection(db, "tenants", tenantId, "customer_access").where("phone", "==", phone).get() : Promise.resolve({ docs: [] }),
      collection(db, "tenants", tenantId, "reminder_locks").get(),
      collection(db, DELIVERY_JOBS).where("tenantId", "==", tenantId).get()
    ]);
    const matchesPhone = (value) => !!phone && phoneDigits(value) === phone;
    const appointmentDocs = appointmentsSnap.docs.filter((d) => matchesPhone(d.data()?.customer_phone) || phone && d.data()?.customer_phone_normalized === phone);
    const futureCancelled = await anonymizeAppointmentDocs(appointmentDocs, nowIso, true);
    let legacyAnonymized = 0;
    if (phone) {
      const [legacyAppointments, legacyCustomers] = await Promise.all([collection(db, "appointments").get(), collection(db, "customers").get()]);
      const owned = (d) => d.data()?.tenantId === tenantId || tenantId === PRIMARY_TENANT_ID && !d.data()?.tenantId;
      const legacyDocs = legacyAppointments.docs.filter((d) => owned(d) && matchesPhone(d.data()?.customer_phone));
      legacyAnonymized = legacyDocs.length;
      await anonymizeAppointmentDocs(legacyDocs, nowIso, true);
      await runBounded(legacyCustomers.docs.filter((d) => owned(d) && matchesPhone(d.data()?.phone)), 10, async (d) => {
        await d.ref.delete();
      });
    }
    await runBounded(customersSnap.docs.filter((d) => d.id === id || matchesPhone(d.data()?.phone)), 10, async (d) => {
      await d.ref.delete();
    });
    if (customerSnap.exists) await customerRef.delete().catch(() => {
    });
    await runBounded(smsLogsSnap.docs.filter((d) => matchesPhone(d.data()?.recipientPhone)), 10, async (d) => {
      await d.ref.delete();
    });
    await runBounded(accessSnap.docs, 10, async (d) => {
      await d.ref.delete();
    });
    if (phone) await doc(db, "tenants", tenantId, "customer_recovery", hash(phone)).delete().catch(() => {
    });
    await runBounded(locksSnap.docs.filter((d) => phone && d.id.includes(phone)), 10, async (d) => {
      await d.ref.delete();
    });
    await runBounded(jobsSnap.docs.filter((d) => matchesPhone(d.data()?.expectedPhone)), 10, async (d) => {
      await d.ref.delete();
    });
    await writePrivacyAudit(privacyAuditEntry({
      type: "customer_erased",
      tenantId,
      actorUid: admin.uid,
      actorRole: admin.role,
      mode: req.privacyAccess?.mode || null,
      meta: { appointments: appointmentDocs.length + legacyAnonymized, futureCancelled }
    }));
    invalidateTenantCaches(tenantId);
    return res.json({ success: true, anonymizedAppointments: appointmentDocs.length + legacyAnonymized, futureCancelled });
  } catch (err) {
    const quotaExceeded = noteFirestoreQuota(err, "customer erase");
    return res.status(quotaExceeded ? 503 : 500).json({ success: false, error: quotaExceeded ? "Firestore quota temporarily exhausted" : err.message });
  }
}
app.post("/api/admin/customers/:id/erase", requireAdmin, eraseCustomer);
app.delete("/api/admin/customers/:id", requireAdmin, eraseCustomer);
app.post("/api/admin/privacy/retention-anonymize", requireAdmin, async (req, res) => {
  try {
    if (req.body?.confirm !== true) return res.status(400).json({ success: false, error: "\u05E0\u05D3\u05E8\u05E9 \u05D0\u05D9\u05E9\u05D5\u05E8 \u05DE\u05E4\u05D5\u05E8\u05E9 \u05DC\u05D0\u05E0\u05D5\u05E0\u05D9\u05DE\u05D9\u05D6\u05E6\u05D9\u05D9\u05EA \u05EA\u05D5\u05E8\u05D9\u05DD \u05D9\u05E9\u05E0\u05D9\u05DD" });
    const tenantId = req.tenantId;
    const months = [6, 12, 24, 36, 60].includes(Number(req.body?.months)) ? Number(req.body.months) : 24;
    const cutoff = retentionCutoffDate(months, israelClock().dateIso);
    const snap = await getTenantAppointmentsRef(tenantId).where("appointment_date", "<", cutoff).get();
    const docs = snap.docs.filter((d) => !d.data()?.anonymizedAt && d.data()?.recordType !== "calendar_block");
    await anonymizeAppointmentDocs(docs, (/* @__PURE__ */ new Date()).toISOString(), false);
    const admin = req.adminPayload;
    await writePrivacyAudit(privacyAuditEntry({
      type: "retention_anonymize",
      tenantId,
      actorUid: admin.uid,
      actorRole: admin.role,
      mode: req.privacyAccess?.mode || null,
      meta: { months, cutoff, appointments: docs.length }
    }));
    invalidateTenantCaches(tenantId);
    return res.json({ success: true, cutoff, anonymizedAppointments: docs.length });
  } catch (err) {
    return res.status(400).json({ success: false, error: err?.message || "\u05D4\u05D0\u05E0\u05D5\u05E0\u05D9\u05DE\u05D9\u05D6\u05E6\u05D9\u05D4 \u05E0\u05DB\u05E9\u05DC\u05D4" });
  }
});
async function registerCustomer(req, res) {
  const name = String(req.body?.full_name ?? req.body?.name ?? "").trim();
  const phone = phoneDigits(req.body?.phone);
  const signature = String(req.body?.signatureDataUrl || "");
  const acceptedTerms = req.body?.acceptedTerms === true;
  if (!name || name.length > 100 || !phone || !acceptedTerms || signature.length > 25e4 || signature && !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(signature)) {
    return res.status(400).json({ success: false, error: "\u05E4\u05E8\u05D8\u05D9 \u05D4\u05E8\u05E9\u05DE\u05D4 \u05D0\u05D5 \u05D0\u05D9\u05E9\u05D5\u05E8 \u05EA\u05E7\u05E0\u05D5\u05DF \u05D0\u05D9\u05E0\u05DD \u05EA\u05E7\u05D9\u05E0\u05D9\u05DD" });
  }
  try {
    const tenantId = req.tenantId;
    await activeTenant(tenantId);
    const ref = doc(db, "tenants", tenantId, "customers", `cust_${phone}`);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const existing = await getDoc(ref);
    const current = existing.data() || {};
    await setDoc(ref, {
      full_name: name,
      phone: String(req.body.phone).trim(),
      ...current.created_at ? {} : { created_at: now },
      last_login_at: now,
      termsConsent: { accepted: true, version: "2026-10-12-v1", acceptedAt: now },
      ...signature ? { signatureDataUrl: signature } : {}
    }, { merge: true });
    return res.json({ success: true });
  } catch (err) {
    const quotaExceeded = noteFirestoreQuota(err, "customer registration");
    return res.status(quotaExceeded ? 503 : 500).json({ success: false, error: quotaExceeded ? "Firestore quota temporarily exhausted" : err?.message || "\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05E9\u05DE\u05D5\u05E8 \u05D4\u05E8\u05E9\u05DE\u05D4 \u05DB\u05E2\u05EA" });
  }
}
app.post("/api/customer/register", registerCustomer);
var PRIMARY_SUPER_ADMIN_EMAIL = "bmatan200@gmail.com";
var APP_VERSION = "58.0.0";
function getSuperAdminEmails() {
  return [PRIMARY_SUPER_ADMIN_EMAIL];
}
async function decodeAdmin(req) {
  if (!adminSdkReady) return null;
  const token = req.headers["authorization"]?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const decoded = await (0, import_auth.getAuth)().verifyIdToken(token, true);
  const currentUser = await (0, import_auth.getAuth)().getUser(decoded.uid);
  if (currentUser.disabled) return null;
  const claims = currentUser.customClaims || {};
  const email = String(currentUser.email || decoded.email || "").trim().toLowerCase();
  if (email === PRIMARY_SUPER_ADMIN_EMAIL) {
    if (claims.role !== "super_admin" || claims.tenantId) {
      const { tenantId: _legacyTenantId, ...restClaims } = claims;
      await (0, import_auth.getAuth)().setCustomUserClaims(decoded.uid, { ...restClaims, role: "super_admin" });
    }
    return { uid: decoded.uid, email: currentUser.email || decoded.email, role: "super_admin" };
  }
  const binding = await getDoc(doc(db, "adminUsers", decoded.uid));
  const bindingData = binding.exists ? binding.data() || {} : {};
  const tenantId = validId(bindingData?.tenantId) ? String(bindingData.tenantId) : validId(claims.tenantId) ? String(claims.tenantId) : "";
  if (bindingData?.disabled === true || !tenantId || bindingData.role && bindingData.role !== "business_admin") return null;
  const tenant = await getDoc(getTenantDoc(tenantId));
  if (!tenant.exists || !["active", "trial"].includes(tenant.data()?.status) || tenant.data()?.ownerAuthUid !== decoded.uid) return null;
  if (claims.role !== "business_admin" || claims.tenantId !== tenantId) {
    const { role: _legacyRole, tenantId: _legacyTenantId, ...restClaims } = claims;
    await (0, import_auth.getAuth)().setCustomUserClaims(decoded.uid, { ...restClaims, role: "business_admin", tenantId });
  }
  return { uid: decoded.uid, email: currentUser.email || decoded.email, role: "business_admin", tenantId };
}
async function requireIdentity(req, res, next) {
  try {
    const admin = await decodeAdmin(req);
    if (!admin) return res.status(403).json({ success: false, error: "\u05DC\u05D7\u05E9\u05D1\u05D5\u05DF \u05D0\u05D9\u05DF \u05D4\u05E8\u05E9\u05D0\u05EA \u05E0\u05D9\u05D4\u05D5\u05DC" });
    req.adminPayload = admin;
    return next();
  } catch (err) {
    console.warn("[Auth] token verification failed:", err?.message);
    return res.status(401).json({ success: false, error: "\u05D4\u05D4\u05EA\u05D7\u05D1\u05E8\u05D5\u05EA \u05E4\u05D2\u05D4, \u05D9\u05E9 \u05DC\u05D4\u05EA\u05D7\u05D1\u05E8 \u05DE\u05D7\u05D3\u05E9" });
  }
}
async function requireAdmin(req, res, next) {
  try {
    const admin = await decodeAdmin(req);
    if (!admin) return res.status(403).json({ success: false, error: "\u05DC\u05D7\u05E9\u05D1\u05D5\u05DF \u05D0\u05D9\u05DF \u05D4\u05E8\u05E9\u05D0\u05EA \u05E0\u05D9\u05D4\u05D5\u05DC" });
    req.tenantId = authorizeTenant(admin, [req.body?.tenantId, req.query.tenant, req.headers["x-tenant-id"]], req.tenantId || "alex_beauty");
    const tenant = await getTenantDoc(req.tenantId).get();
    if (!tenant.exists || !["active", "trial"].includes(tenant.data()?.status)) return res.status(403).json({ success: false, error: "\u05D4\u05E2\u05E1\u05E7 \u05DE\u05D5\u05E9\u05D1\u05EA \u05D0\u05D5 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0" });
    req.adminPayload = admin;
    if (admin.role === "super_admin" && !PRIVACY_EXEMPT_ADMIN_PATHS.has(req.path)) {
      try {
        await assertSuperAdminPrivacyAccess(req, req.tenantId);
      } catch (privacyErr) {
        return res.status(403).json({ success: false, code: "PRIVACY_ACCESS_REQUIRED", error: privacyErr.message });
      }
    }
    return next();
  } catch (err) {
    console.warn("[Auth] token verification failed:", err?.message);
    return res.status(401).json({ success: false, error: "\u05D4\u05D4\u05EA\u05D7\u05D1\u05E8\u05D5\u05EA \u05E4\u05D2\u05D4, \u05D9\u05E9 \u05DC\u05D4\u05EA\u05D7\u05D1\u05E8 \u05DE\u05D7\u05D3\u05E9" });
  }
}
async function requireSuperAdmin(req, res, next) {
  try {
    const admin = await decodeAdmin(req);
    if (!admin || admin.role !== "super_admin") {
      return res.status(403).json({ success: false, error: "\u05E0\u05D3\u05E8\u05E9\u05EA \u05D4\u05E8\u05E9\u05D0\u05EA Super Admin" });
    }
    req.adminPayload = admin;
    return next();
  } catch {
    return res.status(401).json({ success: false, error: "\u05D4\u05D4\u05EA\u05D7\u05D1\u05E8\u05D5\u05EA \u05E4\u05D2\u05D4, \u05D9\u05E9 \u05DC\u05D4\u05EA\u05D7\u05D1\u05E8 \u05DE\u05D7\u05D3\u05E9" });
  }
}
var PRIVACY_EXEMPT_ADMIN_PATHS = /* @__PURE__ */ new Set([
  "/api/admin/settings/services",
  "/api/admin/settings/schedule",
  "/api/admin/support-access",
  "/api/sms/settings",
  "/api/whatsapp/settings",
  "/api/whatsapp/sync-settings",
  "/api/whatsapp/diagnose",
  "/api/whatsapp/sync-appointments"
]);
async function writePrivacyAudit(entry) {
  await doc(db, "privacy_audit", (0, import_node_crypto4.randomUUID)()).set(entry);
}
async function verifySuperAdminGrant(req, tenantId) {
  const admin = req.adminPayload;
  const grantId = String(req.headers["x-support-grant"] || req.body?.supportGrantId || "");
  if (!admin || admin.role !== "super_admin" || !validId(grantId)) {
    return decideSuperAdminAccess({ grant: null, approval: null, uid: admin?.uid || "", tenantId });
  }
  const [grantSnap, tenantSnap] = await Promise.all([
    doc(db, "tenants", tenantId, "support_grants", grantId).get(),
    getTenantDoc(tenantId).get()
  ]);
  return decideSuperAdminAccess({
    grant: grantSnap.exists ? grantSnap.data() : null,
    approval: tenantSnap.data()?.supportAccess,
    uid: admin.uid,
    tenantId
  });
}
async function assertSuperAdminPrivacyAccess(req, tenantId) {
  const decision = await verifySuperAdminGrant(req, tenantId);
  if (!decision.allowed) {
    throw Object.assign(new Error(decision.error || "\u05E0\u05D3\u05E8\u05E9 \u05D0\u05D9\u05E9\u05D5\u05E8 \u05D2\u05D9\u05E9\u05EA \u05EA\u05DE\u05D9\u05DB\u05D4 \u05DE\u05D1\u05E2\u05DC \u05D4\u05E2\u05E1\u05E7 \u05D0\u05D5 \u05D2\u05D9\u05E9\u05EA \u05D7\u05D9\u05E8\u05D5\u05DD \u05E2\u05DD \u05E1\u05D9\u05D1\u05D4"), { status: 403, code: "PRIVACY_ACCESS_REQUIRED" });
  }
  req.privacyAccess = { mode: decision.mode, grantId: String(req.headers["x-support-grant"] || req.body?.supportGrantId || "") };
  return decision;
}
async function adminCanManageTenant(req, admin, tenantId) {
  if (!admin || authorizeTenant(admin, [tenantId], tenantId) !== tenantId) return false;
  if (admin.role !== "super_admin") return true;
  req.adminPayload = admin;
  return (await verifySuperAdminGrant(req, tenantId)).allowed;
}
function publicSupportAccess(tenantData) {
  const state = supportApprovalState(tenantData?.supportAccess);
  return { supportAccessActive: state.active, supportAccessExpiresAt: state.expiresAt };
}
async function privacyAuditForTenant(tenantId, limit = 50) {
  const snap = await collection(db, "privacy_audit").where("tenantId", "==", tenantId).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, limit);
}
app.post("/api/admin/support-access", requireAdmin, async (req, res) => {
  try {
    const admin = req.adminPayload;
    if (admin.role !== "business_admin") return res.status(403).json({ success: false, error: "\u05E8\u05E7 \u05D1\u05E2\u05DC \u05D4\u05E2\u05E1\u05E7 \u05D9\u05DB\u05D5\u05DC \u05DC\u05D0\u05E9\u05E8 \u05D2\u05D9\u05E9\u05EA \u05EA\u05DE\u05D9\u05DB\u05D4" });
    const tenantId = req.tenantId;
    const action = req.body?.action;
    const now = /* @__PURE__ */ new Date();
    if (action === "approve") {
      const hours = clampApprovalHours(req.body?.hours);
      const expiresAt = new Date(now.getTime() + hours * 60 * 6e4).toISOString();
      await getTenantDoc(tenantId).update({ supportAccess: { approvedByUid: admin.uid, approvedAt: now.toISOString(), expiresAt, revokedAt: null } });
      await writePrivacyAudit(privacyAuditEntry({ type: "support_approved", tenantId, actorUid: admin.uid, actorRole: "business_admin", meta: { hours, expiresAt } }));
      invalidateTenantCaches(tenantId);
      return res.json({ success: true, supportAccess: { active: true, approvedAt: now.toISOString(), expiresAt } });
    }
    if (action === "revoke") {
      const tenant = await getTenantDoc(tenantId).get();
      const current = tenant.data()?.supportAccess || {};
      await getTenantDoc(tenantId).update({ supportAccess: { ...current, revokedAt: now.toISOString() } });
      await writePrivacyAudit(privacyAuditEntry({ type: "support_revoked", tenantId, actorUid: admin.uid, actorRole: "business_admin" }));
      invalidateTenantCaches(tenantId);
      return res.json({ success: true, supportAccess: { active: false, approvedAt: current.approvedAt || null, expiresAt: null } });
    }
    return res.status(400).json({ success: false, error: "\u05E4\u05E2\u05D5\u05DC\u05D4 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05E0\u05D4" });
  } catch (err) {
    return res.status(400).json({ success: false, error: err?.message || "\u05D4\u05E4\u05E2\u05D5\u05DC\u05D4 \u05E0\u05DB\u05E9\u05DC\u05D4" });
  }
});
app.get("/api/admin/support-access", requireAdmin, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const tenant = await getTenantDoc(tenantId).get();
    const state = supportApprovalState(tenant.data()?.supportAccess);
    const audit = await privacyAuditForTenant(tenantId);
    return res.json({ success: true, supportAccess: state, audit });
  } catch (err) {
    return res.status(400).json({ success: false, error: err?.message || "\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05D8\u05E2\u05D5\u05DF \u05D0\u05EA \u05DE\u05E6\u05D1 \u05D2\u05D9\u05E9\u05EA \u05D4\u05EA\u05DE\u05D9\u05DB\u05D4" });
  }
});
app.post("/api/super-admin/tenants/:tenantId/support-access/enter", requireSuperAdmin, async (req, res) => {
  try {
    const tenantId = req.params.tenantId;
    const admin = req.adminPayload;
    const mode = req.body?.mode === "emergency" ? "emergency" : "approval";
    const tenant = await getTenantDoc(tenantId).get();
    if (!tenant.exists) return res.status(404).json({ success: false, error: "\u05D4\u05E2\u05E1\u05E7 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0" });
    const approval = tenant.data()?.supportAccess;
    let reason = "";
    if (mode === "emergency") reason = validateEmergencyReason(req.body?.reason);
    else if (!supportApprovalState(approval).active) {
      return res.status(403).json({ success: false, code: "PRIVACY_ACCESS_REQUIRED", error: "\u05D0\u05D9\u05DF \u05D0\u05D9\u05E9\u05D5\u05E8 \u05D2\u05D9\u05E9\u05EA \u05EA\u05DE\u05D9\u05DB\u05D4 \u05E4\u05E2\u05D9\u05DC \u05DE\u05D1\u05E2\u05DC \u05D4\u05E2\u05E1\u05E7. \u05D0\u05E4\u05E9\u05E8 \u05DC\u05D1\u05E7\u05E9 \u05D0\u05D9\u05E9\u05D5\u05E8 \u05D0\u05D5 \u05DC\u05D4\u05D9\u05DB\u05E0\u05E1 \u05D1\u05D2\u05D9\u05E9\u05EA \u05D7\u05D9\u05E8\u05D5\u05DD \u05E2\u05DD \u05E1\u05D9\u05D1\u05D4." });
    }
    const grantId = (0, import_node_crypto4.randomUUID)();
    const expiresAt = grantExpiry(mode, approval);
    await doc(db, "tenants", tenantId, "support_grants", grantId).set({
      uid: admin.uid,
      tenantId,
      mode,
      reason,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      expiresAt
    });
    await writePrivacyAudit(privacyAuditEntry({ type: "super_admin_access", tenantId, actorUid: admin.uid, actorRole: "super_admin", mode, reason, meta: { expiresAt } }));
    return res.json({ success: true, grantId, mode, expiresAt });
  } catch (err) {
    return res.status(400).json({ success: false, error: err?.message || "\u05DB\u05E0\u05D9\u05E1\u05EA \u05D4\u05EA\u05DE\u05D9\u05DB\u05D4 \u05E0\u05DB\u05E9\u05DC\u05D4" });
  }
});
app.get("/api/super-admin/privacy-audit", requireSuperAdmin, async (_req, res) => {
  try {
    const snap = await collection(db, "privacy_audit").get();
    const audit = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 100);
    return res.json({ success: true, audit });
  } catch (err) {
    return res.status(400).json({ success: false, error: err?.message || "\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05D8\u05E2\u05D5\u05DF \u05D0\u05EA \u05D9\u05D5\u05DE\u05DF \u05D4\u05D1\u05D9\u05E7\u05D5\u05E8\u05EA" });
  }
});
function safeSecretEquals(provided, expected) {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return (0, import_node_crypto4.timingSafeEqual)(a, b);
}
function requireCronSecret(req, res, next) {
  const expected = String(process.env.CRON_SECRET || "").trim();
  if (expected.length < 24) {
    return res.status(503).json({ success: false, error: "CRON_SECRET is not configured. Set a random secret of at least 24 characters in Render." });
  }
  const authHeader = String(req.headers.authorization || "");
  const bearer = authHeader.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() || "";
  const headerSecret = String(req.headers["x-cron-secret"] || "").trim();
  const querySecret = typeof req.query.key === "string" ? req.query.key.trim() : "";
  const provided = headerSecret || bearer || querySecret;
  if (!provided || !safeSecretEquals(provided, expected)) {
    return res.status(401).json({ success: false, error: "Invalid cron secret" });
  }
  return next();
}
app.get("/api/auth/me", requireIdentity, (req, res) => {
  const admin = req.adminPayload;
  res.json({ success: true, user: admin });
});
var recentSmsLogs = [];
var DEFAULT_SMS_SETTINGS = {
  enabled: true,
  autoSendEnabled: true,
  notifyCustomerToday: true,
  morningReminderTime: "08:00",
  // 08:00 AM (Asia/Jerusalem)
  notifyCustomer1DayBefore: true,
  eveningReminderTime: "20:00",
  // 20:00 PM (Asia/Jerusalem)
  morningTemplate: `\u05D4\u05D9\u05D9 {customer_name} \u{1F338}
\u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05DC\u05EA\u05D5\u05E8 \u05E9\u05DC\u05DA \u05DC\u05D4\u05D9\u05D5\u05DD ({appointment_date}) \u05D1\u05E9\u05E2\u05D4 {start_time} \u05DC\u05D8\u05D9\u05E4\u05D5\u05DC {service_name} \u2728
\u05DC\u05D1\u05D9\u05E8\u05D5\u05E8 \u05D0\u05D5 \u05E9\u05D9\u05E0\u05D5\u05D9: {phone}
\u05E0\u05EA\u05E8\u05D0\u05D4! \u{1F496}`,
  eveningTemplate: `\u05D4\u05D9\u05D9 {customer_name} \u{1F338}
\u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05DC\u05EA\u05D5\u05E8 \u05E9\u05DC\u05DA \u05DC\u05DE\u05D7\u05E8 ({appointment_date}) \u05D1\u05E9\u05E2\u05D4 {start_time} \u05DC\u05D8\u05D9\u05E4\u05D5\u05DC {service_name} \u2728
\u05DC\u05E9\u05D9\u05E0\u05D5\u05D9 \u05D0\u05D5 \u05D1\u05D9\u05E8\u05D5\u05E8: {phone}
\u05DE\u05D7\u05DB\u05D9\u05DD \u05DC\u05E8\u05D0\u05D5\u05EA\u05DA! \u{1F496}`,
  bookingConfirmationTemplate: `\u05D4\u05D9\u05D9 {customer_name} \u{1F338}
\u05D4\u05EA\u05D5\u05E8 \u05E9\u05DC\u05DA \u05E0\u05E7\u05D1\u05E2 \u05D1\u05D4\u05E6\u05DC\u05D7\u05D4 \u05DC\u05D8\u05D9\u05E4\u05D5\u05DC {service_name}! \u2728
\u05EA\u05D0\u05E8\u05D9\u05DA: {appointment_date} \u05D1\u05E9\u05E2\u05D4 {start_time}
\u05DC\u05D1\u05D9\u05E8\u05D5\u05E8\u05D9\u05DD: {phone}
\u05E0\u05EA\u05E8\u05D0\u05D4! \u{1F496}`,
  customerTodayTemplate: `\u05D4\u05D9\u05D9 {customer_name} \u{1F338}
\u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05DC\u05EA\u05D5\u05E8 \u05E9\u05DC\u05DA \u05DC\u05D4\u05D9\u05D5\u05DD ({appointment_date}) \u05D1\u05E9\u05E2\u05D4 {start_time} \u05DC\u05D8\u05D9\u05E4\u05D5\u05DC {service_name} \u2728
\u05DC\u05D1\u05D9\u05E8\u05D5\u05E8 \u05D0\u05D5 \u05E9\u05D9\u05E0\u05D5\u05D9: {phone}
\u05E0\u05EA\u05E8\u05D0\u05D4! \u{1F496}`,
  customer1DayTemplate: `\u05D4\u05D9\u05D9 {customer_name} \u{1F338}
\u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05DC\u05EA\u05D5\u05E8 \u05E9\u05DC\u05DA \u05DC\u05DE\u05D7\u05E8 ({appointment_date}) \u05D1\u05E9\u05E2\u05D4 {start_time} \u05DC\u05D8\u05D9\u05E4\u05D5\u05DC {service_name} \u2728
\u05DC\u05E9\u05D9\u05E0\u05D5\u05D9 \u05D0\u05D5 \u05D1\u05D9\u05E8\u05D5\u05E8: {phone}
\u05DE\u05D7\u05DB\u05D9\u05DD \u05DC\u05E8\u05D0\u05D5\u05EA\u05DA! \u{1F496}`,
  provider: "telnyx"
};
var dispatchRateLimits = {};
function isDispatchRateLimited(ip) {
  const now = Date.now();
  if (Object.keys(dispatchRateLimits).length > 1e4) {
    for (const key of Object.keys(dispatchRateLimits)) if (!dispatchRateLimits[key].some((t) => now - t < 6e4)) delete dispatchRateLimits[key];
  }
  const timestamps = dispatchRateLimits[ip] || [];
  const recent = timestamps.filter((t) => now - t < 6e4);
  if (recent.length >= 30) return true;
  recent.push(now);
  dispatchRateLimits[ip] = recent;
  return false;
}
function formatIsraeliPhoneToE164(phone) {
  if (!phone) return "";
  let cleaned = String(phone).replace(/\D/g, "");
  if (cleaned.startsWith("00972")) {
    cleaned = "972" + cleaned.slice(5);
  } else if (cleaned.startsWith("9720")) {
    cleaned = "972" + cleaned.slice(4);
  } else if (cleaned.startsWith("0")) {
    cleaned = "972" + cleaned.slice(1);
  } else if (!cleaned.startsWith("972") && (cleaned.length === 9 || cleaned.length === 8)) {
    cleaned = "972" + cleaned;
  }
  return "+" + cleaned;
}
function cleanPhoneDigits(phone) {
  return formatIsraeliPhoneToE164(phone).replace(/\D/g, "");
}
function getIsraelDateString(daysOffset = 0) {
  const date = /* @__PURE__ */ new Date(israelClock().dateIso + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}
var getIsraelTime = israelClock;
function sharedSmsProviderAllowed(tenantId) {
  return tenantId === PRIMARY_TENANT_ID || process.env.ALLOW_SHARED_SMS_PROVIDER !== "false";
}
var smsPacer = new SmsPacer(clampMs(process.env.SMS_SEND_INTERVAL_MS, 50, 50, 6e4));
var smsConcurrency = Math.floor(clampMs(process.env.SMS_SEND_CONCURRENCY, 20, 1, 20));
var smsProviderCache = /* @__PURE__ */ new Map();
async function getSmsProvider(tenantId, originalProvider) {
  let cached = smsProviderCache.get(tenantId);
  if (!cached || cached.expiresAt < Date.now()) {
    const snapshot = await getDoc(doc(db, "tenants", tenantId, "private_settings", "sms_provider"));
    cached = { expiresAt: Date.now() + 6e4, value: snapshot.data() || {} };
    if (smsProviderCache.size > 1e3) smsProviderCache.clear();
    smsProviderCache.set(tenantId, cached);
  }
  const id = originalProvider || String(cached.value.provider || process.env.SMS_PROVIDER || "telnyx");
  return createSmsProvider(id, cached.value, sharedSmsProviderAllowed(tenantId));
}
async function sendSmsViaProvider(to, message, tenantId, deadline = Infinity, begin) {
  if (process.env.SMS_SENDING_ENABLED === "false") return { success: false, deferred: true, error: "\u05E9\u05DC\u05D9\u05D7\u05EA SMS \u05DE\u05D5\u05E9\u05D1\u05EA\u05EA \u05D6\u05DE\u05E0\u05D9\u05EA" };
  const digits = phoneDigits(to);
  if (!digits) return { success: false, error: "\u05DE\u05E1\u05E4\u05E8 \u05D8\u05DC\u05E4\u05D5\u05DF \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF" };
  const provider = await getSmsProvider(tenantId);
  const launched = await smsPacer.launch(async () => {
    if (Date.now() < smsPacer.cooldownUntil) return { result: { success: false, deferred: true, error: "\u05D4\u05E1\u05E4\u05E7 \u05D4\u05D2\u05D1\u05D9\u05DC \u05D0\u05EA \u05D4\u05E7\u05E6\u05D1. \u05D4\u05E9\u05DC\u05D9\u05D7\u05D4 \u05DE\u05D5\u05E9\u05D4\u05D9\u05EA \u05D6\u05DE\u05E0\u05D9\u05EA" } };
    if (Date.now() >= deadline) return { result: { success: false, deferred: true, error: "\u05EA\u05E7\u05E6\u05D9\u05D1 \u05D6\u05DE\u05DF \u05D4\u05E1\u05D1\u05D1 \u05D4\u05E1\u05EA\u05D9\u05D9\u05DD; \u05D4\u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05EA\u05DE\u05E9\u05D9\u05DA \u05D1\u05E1\u05D1\u05D1 \u05D4\u05D1\u05D0" } };
    if (process.env.SMS_SENDING_ENABLED === "false") return { result: { success: false, deferred: true, error: "\u05E9\u05DC\u05D9\u05D7\u05EA SMS \u05DE\u05D5\u05E9\u05D1\u05EA\u05EA \u05D6\u05DE\u05E0\u05D9\u05EA" } };
    if (begin && !await begin()) return { result: { success: false, lostClaim: true, error: "\u05D4\u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05D4\u05E9\u05EA\u05E0\u05EA\u05D4 \u05DC\u05E4\u05E0\u05D9 \u05D4\u05E9\u05DC\u05D9\u05D7\u05D4" } };
    return { response: provider.send("+" + digits, message) };
  });
  if (launched.result) return launched.result;
  const result = await launched.response;
  if (result.retryAfterMs && result.rateLimited) smsPacer.pause(result.retryAfterMs);
  if (result.success) console.log(`[SMS Gateway] \u05D4\u05EA\u05E7\u05D1\u05DC \u05D0\u05E6\u05DC ${provider.id}; delivery=${result.data?.status}; messageId=${result.data?.id}`);
  else console.warn(`[SMS Gateway] ${provider.id}: ${result.error}`);
  return result;
}
function formatMessageTemplate(template, appt, brand = PRIMARY_TENANT_PROFILE) {
  const [y, m, d] = (appt.appointment_date || "").split("-");
  const israeliDate = y && m && d ? `${d}/${m}/${y}` : appt.appointment_date || "";
  return (template || "").replace(/{customer_name}/g, appt.customer_name || "").replace(/{service_name}/g, appt.service_name || "\u05DC\u05E7 \u05D2'\u05DC").replace(/{start_time}/g, appt.start_time || "").replace(/{end_time}/g, appt.end_time || "").replace(/{appointment_date}/g, israeliDate).replace(/{customer_phone}/g, appt.customer_phone || "").replace(/{salon_name}/g, brand?.name || "\u05D4\u05E2\u05E1\u05E7").replace(/{phone}/g, brand?.phone || "").replace(/{owner_name}/g, brand?.ownerName || brand?.name || "");
}
async function fetchAppointmentsForDate(targetDate, tenantId = "alex_beauty") {
  const tenant = await getTenantDoc(tenantId).get();
  const snap = await getTenantAppointmentsRef(tenantId).where("appointment_date", "==", targetDate).get();
  return snap.docs.map((d) => normalizeAppointment({ ...d.data(), id: d.id })).filter((a) => a.status === "active" && (a.calendarGeneration || "initial") === (tenant.data()?.calendarGeneration || "initial") && phoneDigits(a.customer_phone)).sort((a, b) => a.start_time.localeCompare(b.start_time));
}
async function tryClaimReminderLock(key, tenantId = "alex_beauty", legacyKeys = []) {
  const ref = doc(db, "tenants", tenantId, "reminder_locks", key);
  return claimOnce(db, ref, legacyKeys.flatMap((k) => [doc(db, "tenants", tenantId, "reminder_locks", k), ...tenantId === PRIMARY_TENANT_ID ? [doc(db, "reminder_locks", k)] : []]));
}
async function markReminderLockSuccess(key, tenantId = "alex_beauty", result) {
  const ref = doc(db, "tenants", tenantId, "reminder_locks", key);
  const data = result?.data;
  await db.runTransaction(async (tx) => {
    tx.set(ref, {
      status: "sent",
      sentAt: (/* @__PURE__ */ new Date()).toISOString(),
      providerMessageId: data?.id || null,
      provider: data?.provider || null,
      deliveryStatus: data?.status || "unknown",
      deliveryAttention: data?.status === "failed",
      deliveryAttentionReason: data?.status === "failed" ? data.errorMessage || "\u05DB\u05D9\u05E9\u05DC\u05D5\u05DF \u05DE\u05E1\u05D9\u05E8\u05D4 \u05D0\u05E6\u05DC \u05D4\u05E1\u05E4\u05E7" : null
    }, { merge: true });
    if (data?.id) tx.set(deliveryTracker.jobRef(tenantId, key, data.id), deliveryTracker.acceptedJob(tenantId, key, data));
  });
}
async function retainReminderFailure(key, tenantId, result, scheduledAttempts = 0) {
  const retryAt = scheduledRetryAt(result, scheduledAttempts, MAX_MESSAGE_ATTEMPTS, Date.now()) || null;
  const retry = retryAt !== null;
  await setDoc(doc(db, "tenants", tenantId, "reminder_locks", key), {
    status: result.uncertain ? "unknown" : retry ? "retry_pending" : "failed",
    retryAt,
    error: result.error || "Unknown failure",
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  }, { merge: true });
  return retryAt;
}
async function recordLogEntry(entry, tenantId) {
  try {
    const sanitizedEntry = {
      tenantId,
      id: entry.id || (0, import_node_crypto4.randomUUID)(),
      recipientName: entry.recipientName || "",
      recipientPhone: entry.recipientPhone || "",
      messageText: entry.messageText || "",
      channel: entry.channel || "sms",
      status: entry.status || "unknown",
      provider: entry.provider || null,
      providerMessageId: entry.providerMessageId || null,
      providerStatus: entry.providerStatus || null,
      reminderLockKey: entry.reminderLockKey || null,
      deliveryCheckedAt: entry.deliveryCheckedAt || null,
      deliveryAttention: entry.status === "failed" || entry.status === "unknown" && !entry.providerMessageId,
      deliveryAttentionReason: entry.status === "failed" ? entry.errorMessage || "\u05E9\u05DC\u05D9\u05D7\u05D4 \u05E0\u05DB\u05E9\u05DC\u05D4; \u05E0\u05D3\u05E8\u05E9 \u05D8\u05D9\u05E4\u05D5\u05DC" : entry.status === "unknown" && !entry.providerMessageId ? "\u05DC\u05D0 \u05D4\u05EA\u05E7\u05D1\u05DC\u05D4 \u05EA\u05D5\u05E6\u05D0\u05D4 \u05D5\u05D3\u05D0\u05D9\u05EA \u05D5\u05D0\u05D9\u05DF \u05DE\u05D6\u05D4\u05D4 \u05E1\u05E4\u05E7; \u05D1\u05D3\u05D5\u05E7 \u05DC\u05E4\u05E0\u05D9 \u05E9\u05DC\u05D9\u05D7\u05D4 \u05D7\u05D5\u05D6\u05E8\u05EA" : null,
      reminderType: entry.reminderType || "manual_single",
      appointmentDate: entry.appointmentDate || null,
      startTime: entry.startTime || null,
      sentAt: entry.sentAt || (/* @__PURE__ */ new Date()).toISOString(),
      errorMessage: entry.errorMessage ? String(entry.errorMessage) : null
    };
    recentSmsLogs.unshift(sanitizedEntry);
    if (recentSmsLogs.length > 100) recentSmsLogs.pop();
    if (db) {
      try {
        await setDoc(doc(db, "tenants", tenantId, "sms_logs", sanitizedEntry.id), sanitizedEntry, { merge: true });
        if (entry.providerMessageId && entry.reminderLockKey) await deliveryTracker.attachLog(tenantId, entry.reminderLockKey, entry.providerMessageId, sanitizedEntry.id);
      } catch (innerErr) {
        console.warn("[SMS Logs] setDoc catch block warning:", innerErr?.message);
      }
    }
  } catch (err) {
    console.warn("[SMS Logs] \u26A0\uFE0F Safe error recording log entry:", err?.message);
  }
}
async function getTenantSmsSettings(tenantId, tx) {
  const ref = getTenantSettingsDoc(tenantId, "sms_reminders");
  const snap = tx ? await tx.get(ref) : await getDoc(ref);
  return { ...DEFAULT_SMS_SETTINGS, ...publicSettings(snap.exists ? snap.data() : {}), ...snap.exists ? {} : { enabled: false, autoSendEnabled: false } };
}
async function getTenantBrand(tenantId) {
  const snap = await getDoc(getTenantDoc(tenantId));
  if (!snap.exists) throw new Error("Tenant not found");
  return { ...snap.data(), id: snap.id };
}
function israelLocalStamp(iso) {
  if (!iso) return "";
  const d = new Date(typeof iso?.toDate === "function" ? iso.toDate() : iso);
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(d).reduce((a, p) => {
    a[p.type] = p.value;
    return a;
  }, {});
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}
function previousIsoDate(dateIso) {
  const [y, m, d] = dateIso.split("-").map(Number);
  const x = new Date(Date.UTC(y, m - 1, d - 1));
  return x.toISOString().slice(0, 10);
}
async function sendRemindersForDate(targetDate, reminderType, tenantId = PRIMARY_TENANT_ID, tenantSettings, options = {}) {
  if (process.env.SMS_SENDING_ENABLED === "false") return { success: true, sentCount: 0, skipped: true, reason: "sending_disabled" };
  const smsSettings = tenantSettings || await getTenantSmsSettings(tenantId);
  const brand = await getTenantBrand(tenantId);
  if (!["active", "trial"].includes(brand?.status) || smsSettings.enabled === false || smsSettings.autoSendEnabled === false) return { success: true, sentCount: 0, skipped: true };
  const isMorning = reminderType === "today";
  const typeLabel = isMorning ? "\u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05D1\u05D5\u05E7\u05E8 (\u05D9\u05D5\u05DD \u05D4\u05EA\u05D5\u05E8)" : "\u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05E2\u05E8\u05D1 (\u05D9\u05D5\u05DD \u05DC\u05E4\u05E0\u05D9 \u05D4\u05EA\u05D5\u05E8)";
  const currentIsraelTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("he-IL", { timeZone: "Asia/Jerusalem" });
  console.log(`
======================================================`);
  console.log(`[SMS Scheduler] \u{1F680} \u05DE\u05EA\u05D7\u05D9\u05DC \u05E8\u05D9\u05E6\u05EA ${typeLabel}`);
  console.log(`[SMS Scheduler] \u05EA\u05D0\u05E8\u05D9\u05DA \u05D9\u05E2\u05D3: ${targetDate} | \u05E9\u05E2\u05D4 \u05D1\u05D9\u05E9\u05E8\u05D0\u05DC: ${currentIsraelTime}`);
  console.log(`======================================================`);
  if (isMorning && smsSettings?.notifyCustomerToday === false) {
    console.log("[SMS Scheduler] \u23F8\uFE0F \u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05D1\u05D5\u05E7\u05E8 \u05DE\u05D1\u05D5\u05D8\u05DC\u05EA \u05D1\u05D4\u05D2\u05D3\u05E8\u05D5\u05EA");
    return { success: true, count: 0, sentCount: 0, skipped: true };
  }
  if (!isMorning && smsSettings?.notifyCustomer1DayBefore === false) {
    console.log("[SMS Scheduler] \u23F8\uFE0F \u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05E2\u05E8\u05D1 \u05DE\u05D1\u05D5\u05D8\u05DC\u05EA \u05D1\u05D4\u05D2\u05D3\u05E8\u05D5\u05EA");
    return { success: true, count: 0, sentCount: 0, skipped: true };
  }
  try {
    let appointments = await fetchAppointmentsForDate(targetDate, tenantId);
    const cutoffDate = isMorning ? targetDate : previousIsoDate(targetDate);
    const cutoffTime = isMorning ? String(smsSettings.morningReminderTime || "08:00") : String(smsSettings.eveningReminderTime || "20:00");
    const cutoffStamp = `${cutoffDate} ${cutoffTime}:00`;
    appointments = appointments.filter((a) => (!a.created_at || israelLocalStamp(a.created_at) && israelLocalStamp(a.created_at) <= cutoffStamp) && (!isMorning || targetDate > getIsraelTime().dateIso || targetDate === getIsraelTime().dateIso && a.start_time > getIsraelTime().timeStr));
    console.log(`[SMS Scheduler] \u05E0\u05DE\u05E6\u05D0\u05D5 ${appointments.length} \u05EA\u05D5\u05E8\u05D9\u05DD \u05DE\u05EA\u05D0\u05D9\u05DE\u05D9\u05DD \u05DC\u05EA\u05D0\u05E8\u05D9\u05DA ${targetDate}`);
    if (appointments.length === 0) {
      return { success: true, count: 0, sentCount: 0, message: "\u05D0\u05D9\u05DF \u05EA\u05D5\u05E8\u05D9\u05DD \u05DE\u05EA\u05D5\u05DB\u05E0\u05E0\u05D9\u05DD" };
    }
    const customerGroups = {};
    for (const appt of appointments) {
      const phoneKey = cleanPhoneDigits(appt.customer_phone || "");
      if (!phoneKey) continue;
      if (!customerGroups[phoneKey]) customerGroups[phoneKey] = [];
      customerGroups[phoneKey].push(appt);
    }
    const previousLogs = await collection(db, "tenants", tenantId, "sms_logs").where("appointmentDate", "==", targetDate).get();
    const acceptedPhones = new Set(previousLogs.docs.filter((d) => ["sent", "queued"].includes(d.data().status) && d.data().reminderType === (isMorning ? "morning_today" : "evening_1day")).map((d) => phoneDigits(d.data().recipientPhone)));
    let successCount = 0;
    let failedCount = 0;
    let pendingCount = 0;
    let attention = false;
    let retryAt = Infinity;
    const results = [];
    await runBounded(Object.entries(customerGroups), options.scheduled ? smsConcurrency : 1, async ([phoneKey, appts]) => {
      if (options.scheduled && Date.now() >= (options.deadline || Infinity)) {
        pendingCount++;
        return;
      }
      if (acceptedPhones.has(phoneKey)) return;
      const currentTenant = await getTenantDoc(tenantId).get();
      if (!currentTenant.exists || !["active", "trial"].includes(currentTenant.data()?.status)) return;
      const currentGeneration = currentTenant.data()?.calendarGeneration || "initial";
      const fresh = options.scheduled ? (await db.getAll(...appts.map((a) => getTenantAppointmentDoc(tenantId, String(a.id))))).filter((s) => s.exists).map((s) => ({ ...s.data(), id: s.id })).filter((a) => normalizeAppointment(a).status === "active" && (a.calendarGeneration || "initial") === currentGeneration && a.appointment_date === targetDate && cleanPhoneDigits(a.customer_phone) === phoneKey && (!isMorning || a.start_time > getIsraelTime().timeStr)) : appts;
      if (!fresh.length) return;
      const firstAppt = fresh[0];
      const lockKey = reminderKey(reminderType, phoneKey, targetDate);
      const legacyKeys = appts.map((a) => `${isMorning ? "morning" : "evening"}_${a.id}_${targetDate}`);
      const lockRef = doc(db, "tenants", tenantId, "reminder_locks", lockKey);
      const claim = options.scheduled ? await claimScheduledMessage(
        db,
        lockRef,
        legacyKeys.flatMap((k) => [doc(db, "tenants", tenantId, "reminder_locks", k), ...tenantId === PRIMARY_TENANT_ID ? [doc(db, "reminder_locks", k)] : []])
      ) : null;
      if (claim?.decision === "wait") {
        pendingCount++;
        retryAt = Math.min(retryAt, claim.retryAt || Date.now() + 12e4);
        return;
      }
      if (claim?.decision === "attention") {
        attention = true;
        return;
      }
      const claimed = options.scheduled ? claim?.decision === "claim" : await tryClaimReminderLock(lockKey, tenantId, legacyKeys);
      if (!claimed) {
        console.log(`[SMS Scheduler] \u23ED\uFE0F \u05D3\u05D9\u05DC\u05D5\u05D2 \u05E2\u05DC \u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05E9\u05DB\u05D1\u05E8 \u05E0\u05E9\u05DC\u05D7\u05D4: tenant=${tenantId} date=${targetDate} type=${reminderType}`);
        return;
      }
      let messageText = "";
      if (fresh.length === 1) {
        const rawTemplate = isMorning ? smsSettings?.morningTemplate || smsSettings?.customerTodayTemplate || DEFAULT_SMS_SETTINGS.morningTemplate : smsSettings?.eveningTemplate || smsSettings?.customer1DayTemplate || DEFAULT_SMS_SETTINGS.eveningTemplate;
        messageText = formatMessageTemplate(rawTemplate, firstAppt, brand);
      } else {
        const [y, m, d] = targetDate.split("-");
        const israeliDate = `${d}/${m}/${y}`;
        const appointmentsList = fresh.map((a) => `\u2728 \u05D1\u05E9\u05E2\u05D4 ${a.start_time} - ${a.service_name}`).join("\n");
        messageText = isMorning ? `\u05D4\u05D9\u05D9 ${firstAppt.customer_name} \u{1F338}
\u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05DC\u05EA\u05D5\u05E8\u05D9\u05DD \u05E9\u05DC\u05DA \u05DC\u05D4\u05D9\u05D5\u05DD (${israeliDate}):
${appointmentsList}
\u05DC\u05D1\u05D9\u05E8\u05D5\u05E8: ${brand?.phone || ""}
\u05E0\u05EA\u05E8\u05D0\u05D4! \u{1F496}` : `\u05D4\u05D9\u05D9 ${firstAppt.customer_name} \u{1F338}
\u05EA\u05D6\u05DB\u05D5\u05E8\u05EA \u05DC\u05EA\u05D5\u05E8\u05D9\u05DD \u05E9\u05DC\u05DA \u05DC\u05DE\u05D7\u05E8 (${israeliDate}):
${appointmentsList}
\u05DC\u05D1\u05D9\u05E8\u05D5\u05E8: ${brand?.phone || ""}
\u05DE\u05D7\u05DB\u05D9\u05DD \u05DC\u05E8\u05D0\u05D5\u05EA\u05DA! \u{1F496}`;
      }
      const res = await sendSmsViaProvider(
        firstAppt.customer_phone,
        messageText,
        tenantId,
        options.deadline,
        options.scheduled ? () => beginScheduledSend(db, lockRef, claim.token, Date.now(), options.guard) : void 0
      );
      if (options.scheduled && (res.deferred || res.lostClaim)) {
        await db.runTransaction(async (tx) => {
          const current = await tx.get(lockRef);
          if (current.data()?.token === claim.token && current.data()?.status === "prepared") tx.update(lockRef, { status: "retry_pending", retryAt: Date.now() + 1e3 });
        });
        pendingCount++;
        retryAt = Math.min(retryAt, Math.max(Date.now() + 1e3, smsPacer.cooldownUntil));
        return;
      }
      if (res.success) await markReminderLockSuccess(lockKey, tenantId, res);
      else {
        const nextRetry = await retainReminderFailure(lockKey, tenantId, res, options.scheduled ? (claim.attempts || 0) + 1 : 0);
        if (nextRetry) {
          pendingCount++;
          retryAt = Math.min(retryAt, nextRetry);
        } else attention = true;
      }
      const logEntry = {
        id: `sms_${tenantId}_${Date.now()}_${firstAppt.id}`,
        recipientName: firstAppt.customer_name,
        recipientPhone: firstAppt.customer_phone,
        messageText,
        channel: "sms",
        status: res.data?.status || (res.uncertain ? "unknown" : "failed"),
        provider: res.data?.provider,
        providerMessageId: res.data?.id,
        providerStatus: res.data?.providerStatus,
        reminderLockKey: lockKey,
        reminderType: isMorning ? "morning_today" : "evening_1day",
        appointmentDate: targetDate,
        startTime: firstAppt.start_time,
        sentAt: (/* @__PURE__ */ new Date()).toISOString(),
        errorMessage: res.error || res.data?.errorMessage || void 0
      };
      await recordLogEntry(logEntry, tenantId);
      if (res.success) {
        if (res.data?.status === "failed") attention = true;
        successCount += 1;
        results.push({ customer: firstAppt.customer_name, phone: firstAppt.customer_phone, success: true });
      } else {
        failedCount += 1;
        results.push({ customer: firstAppt.customer_name, phone: firstAppt.customer_phone, success: false, error: res.error });
      }
    });
    console.log(`[SMS Scheduler] \u05E1\u05D9\u05DB\u05D5\u05DD \u05E8\u05D9\u05E6\u05D4: ${successCount} \u05D4\u05EA\u05E7\u05D1\u05DC\u05D5 \u05D0\u05E6\u05DC \u05D4\u05E1\u05E4\u05E7 (\u05DC\u05D0 \u05D0\u05D9\u05E9\u05D5\u05E8 \u05DE\u05E1\u05D9\u05E8\u05D4) | ${failedCount} \u05D1\u05E7\u05E9\u05D5\u05EA \u05E0\u05DB\u05E9\u05DC\u05D5`);
    return {
      success: failedCount === 0 && !attention,
      count: appointments.length,
      sentCount: successCount,
      failedCount,
      pending: pendingCount > 0,
      retryAt: Number.isFinite(retryAt) ? retryAt : void 0,
      attention,
      results,
      message: `\u05D4\u05EA\u05E7\u05D1\u05DC\u05D5 \u05D0\u05E6\u05DC \u05E1\u05E4\u05E7 \u05D4\u05BESMS ${successCount} \u05EA\u05D6\u05DB\u05D5\u05E8\u05D5\u05EA; \u05D8\u05E8\u05DD \u05D0\u05D5\u05DE\u05EA\u05D4 \u05DE\u05E1\u05D9\u05E8\u05D4`
    };
  } catch (error) {
    const quotaExceeded = noteFirestoreQuota(error, `SMS reminder ${tenantId}/${reminderType}/${targetDate}`);
    console.error(`[SMS Scheduler] \u274C \u05E9\u05D2\u05D9\u05D0\u05D4 \u05DB\u05DC\u05DC\u05D9\u05EA:`, error);
    return { success: false, quotaExceeded, retryable: isRetryableFirestoreError(error), error: error?.message };
  }
}
var SMS_SCHEDULER_INTERVAL_MS = clampMs(process.env.SMS_SCHEDULER_INTERVAL_MS, 6e4, 6e4, 30 * 6e4);
var isDispatchingDueReminders = false;
var smsEngineInitialized = false;
var reminderScheduler = new DurableReminderScheduler(
  db,
  getTenantSmsSettings,
  (date, type, tenantId, settings, deadline, guard) => sendRemindersForDate(date, type, tenantId, settings, { scheduled: true, deadline, guard })
);
var deliveryTracker = new DeliveryTracker(db, getSmsProvider);
async function checkPendingSmsDeliveries() {
  if (Date.now() < firestoreQuotaBackoffUntil) return { checked: 0, skipped: true };
  try {
    const result = await deliveryTracker.run();
    if (result.checked) console.log(`[SMS Delivery] checked=${result.checked}; lookupErrors=${result.failures || 0}; no SMS sent by delivery checks`);
    return result;
  } catch (error) {
    noteFirestoreQuota(error, "SMS delivery checks");
    console.error("[SMS Delivery]", error?.message || "Delivery worker failed");
    return { checked: 0, error: "Delivery checks paused; send locks preserved" };
  }
}
async function checkAndDispatchDueReminders() {
  if (process.env.SMS_SENDING_ENABLED === "false") return { success: true, skipped: true, reason: "sending_disabled" };
  if (isDispatchingDueReminders) return { success: true, skipped: true, reason: "dispatch_in_progress" };
  if (Date.now() < firestoreQuotaBackoffUntil) return { success: false, skipped: true, reason: "firestore_quota_backoff", retryAfter: new Date(firestoreQuotaBackoffUntil).toISOString() };
  isDispatchingDueReminders = true;
  try {
    const result = await reminderScheduler.run({ limit: 20, budgetMs: 45e3 });
    if (result.results.some((x) => x.quotaExceeded)) noteFirestoreQuota({ code: 8, message: "Firestore quota exceeded" }, "SMS scheduler");
    return result;
  } catch (err) {
    const quotaExceeded = noteFirestoreQuota(err, "SMS scheduler");
    console.error("[SMS Scheduler]", err?.message || err);
    return { success: false, quotaExceeded, error: err?.message, checkedAt: (/* @__PURE__ */ new Date()).toISOString() };
  } finally {
    isDispatchingDueReminders = false;
  }
}
async function initSmsEngine() {
  if (smsEngineInitialized) return;
  smsEngineInitialized = true;
  let followUp;
  const tick = async () => {
    const result = await checkAndDispatchDueReminders();
    await checkPendingSmsDeliveries();
    if (result.pending && !followUp) {
      followUp = setTimeout(() => {
        followUp = void 0;
        void tick();
      }, 1e3);
      followUp.unref?.();
    }
  };
  console.log(`[SMS Engine] durable scheduler active; interval=${SMS_SCHEDULER_INTERVAL_MS}ms`);
  const initial = setTimeout(() => void tick(), 15e3);
  initial.unref?.();
  const interval = setInterval(() => void tick(), SMS_SCHEDULER_INTERVAL_MS);
  interval.unref?.();
}
app.all(["/api/sms/check-due", "/api/reminders/heartbeat"], requireSuperAdmin, async (_req, res) => {
  try {
    const result = await checkAndDispatchDueReminders();
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});
app.get("/api/super-admin/sms-scheduler", requireSuperAdmin, async (_req, res, next) => {
  try {
    const [control, attention, deliveryAttention] = await Promise.all([
      db.doc("sms_scheduler_control/discovery").get(),
      db.collection(SCHEDULE_COLLECTION).where("attention", "==", true).limit(50).get(),
      db.collection(DELIVERY_JOBS).where("attention", "==", true).limit(50).get()
    ]);
    res.json({ success: true, discovery: control.data() || null, deliveryAttention: deliveryAttention.docs.map((d) => {
      const j = d.data();
      return { tenantId: j.tenantId, provider: j.provider, status: j.delivery?.status, reason: j.attentionReason, lastCheckedAt: j.lastCheckedAt };
    }), attention: attention.docs.map((d) => {
      const s = d.data();
      return { tenantId: s.tenantId, type: s.type, nextRunAt: s.nextRunAt, lastRun: s.lastRun, lastAttention: s.lastAttention || null };
    }) });
  } catch (err) {
    next(err);
  }
});
app.all("/api/cron/heartbeat", requireCronSecret, async (_req, res) => {
  try {
    const result = await checkAndDispatchDueReminders();
    const delivery = await checkPendingSmsDeliveries();
    return res.status(200).json({ success: result?.success !== false, cron: true, scheduler: result, delivery, checkedAt: (/* @__PURE__ */ new Date()).toISOString() });
  } catch (err) {
    console.error("[Cron] heartbeat failed:", err?.message || err);
    return res.status(500).json({ success: false, cron: true, error: err?.message || "Cron heartbeat failed" });
  }
});
app.get(["/api/sms/settings", "/api/whatsapp/settings"], requireAdmin, async (req, res, next) => {
  try {
    res.json({ success: true, settings: await getTenantSmsSettings(req.tenantId) });
  } catch (err) {
    next(err);
  }
});
app.get("/api/whatsapp/diagnose", requireAdmin, async (req, res, next) => {
  try {
    const tenantId = req.tenantId, config = (await getDoc(doc(db, "tenants", tenantId, "private_settings", "sms_provider"))).data() || {};
    const shared = sharedSmsProviderAllowed(tenantId);
    const from = config.telnyxFromNumber || config.telnyxFrom || (shared ? process.env.TELNYX_FROM_NUMBER || process.env.TELNYX_FROM : "") || "";
    const hasCredentials = !!(config.telnyxApiKey || shared && process.env.TELNYX_API_KEY);
    const hasProfile = !!(config.telnyxProfileId || shared && process.env.TELNYX_PROFILE_ID);
    res.json({ success: true, tenantId, telnyx: { hasCredentials: hasCredentials && hasProfile && !!from, fromNumber: from, errorSummary: hasCredentials && hasProfile && from ? "" : "\u05D7\u05E1\u05E8\u05D5\u05EA \u05D4\u05D2\u05D3\u05E8\u05D5\u05EA \u05E1\u05E4\u05E7 \u05D1\u05E9\u05E8\u05EA" }, settings: await getTenantSmsSettings(tenantId) });
  } catch (err) {
    next(err);
  }
});
app.post(["/api/sms/settings", "/api/whatsapp/sync-settings"], requireAdmin, async (req, res, next) => {
  try {
    const raw = req.body?.settings;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return res.status(400).json({ success: false, error: "Expected settings" });
    const tenantId = req.tenantId;
    const current = await getTenantSmsSettings(tenantId);
    const settings = { ...current, ...publicSettings(raw), provider: "telnyx" };
    for (const k of ["morningReminderTime", "eveningReminderTime"]) if (!validTime(settings[k])) return res.status(400).json({ success: false, error: "Invalid reminder time" });
    for (const k of ["enabled", "autoSendEnabled", "notifyCustomerToday", "notifyCustomer1DayBefore"]) if (typeof settings[k] !== "boolean") return res.status(400).json({ success: false, error: "Invalid reminder flag" });
    const morning = raw.morningTemplate || raw.customerTodayTemplate || current.morningTemplate;
    const evening = raw.eveningTemplate || raw.customer1DayTemplate || current.eveningTemplate;
    Object.assign(settings, { morningTemplate: morning, customerTodayTemplate: morning, eveningTemplate: evening, customer1DayTemplate: evening });
    const providerFields = ["telnyxApiKey", "telnyxFromNumber", "telnyxFrom", "telnyxProfileId"];
    const provider = Object.fromEntries(providerFields.filter((k) => typeof raw[k] === "string" && raw[k].trim()).map((k) => [k, raw[k].trim()]));
    for (const k of providerFields) delete settings[k];
    if (Object.keys(provider).length && req.adminPayload.role !== "super_admin") return res.status(403).json({ success: false, error: "Only Super Admin may configure SMS credentials" });
    await db.runTransaction(async (tx) => {
      const tenant = await tx.get(getTenantDoc(tenantId));
      const refs = ["today", "1day"].map((type) => doc(db, SCHEDULE_COLLECTION, scheduleId(tenantId, type)));
      const snapshots = await Promise.all(refs.map((ref) => tx.get(ref)));
      tx.set(getTenantSettingsDoc(tenantId, "sms_reminders"), settings);
      if (Object.keys(provider).length) tx.set(doc(db, "tenants", tenantId, "private_settings", "sms_provider"), provider, { merge: true });
      refs.forEach((ref, index) => {
        const patch = schedulePatch(tenantId, index === 0 ? "today" : "1day", settings, ["active", "trial"].includes(tenant.data()?.status), snapshots[index].data(), Date.now());
        if (patch) tx.set(ref, patch, { merge: true });
      });
    });
    smsProviderCache.delete(tenantId);
    res.json({ success: true, settings });
  } catch (err) {
    next(err);
  }
});
app.post(["/api/sms/send-batch", "/api/whatsapp/trigger-morning", "/api/whatsapp/test-today-morning"], requireAdmin, async (req, res) => {
  if (process.env.SMS_SENDING_ENABLED === "false") return res.status(503).json({ success: false, error: "\u05E9\u05DC\u05D9\u05D7\u05EA SMS \u05DE\u05D5\u05E9\u05D1\u05EA\u05EA \u05D6\u05DE\u05E0\u05D9\u05EA \u05DC\u05E6\u05D5\u05E8\u05DA \u05EA\u05D7\u05D6\u05D5\u05E7\u05D4" });
  const reqType = req.body?.type || (req.path.includes("morning") || req.path.includes("today") ? "today" : "1day");
  const { dateIso, tomorrowIso } = getIsraelTime();
  const targetDate = reqType === "today" ? dateIso : tomorrowIso;
  if (!["today", "1day"].includes(reqType)) return res.status(400).json({ success: false, error: "Invalid reminder type" });
  try {
    return res.json(await sendRemindersForDate(targetDate, reqType, req.tenantId));
  } catch (err) {
    return res.status(500).json({ success: false, error: "Reminder dispatch failed" });
  }
});
app.post(["/api/whatsapp/trigger-evening", "/api/whatsapp/test-1day-evening"], requireAdmin, async (req, res) => {
  if (process.env.SMS_SENDING_ENABLED === "false") return res.status(503).json({ success: false, error: "\u05E9\u05DC\u05D9\u05D7\u05EA SMS \u05DE\u05D5\u05E9\u05D1\u05EA\u05EA \u05D6\u05DE\u05E0\u05D9\u05EA \u05DC\u05E6\u05D5\u05E8\u05DA \u05EA\u05D7\u05D6\u05D5\u05E7\u05D4" });
  const { tomorrowIso } = getIsraelTime();
  try {
    return res.json(await sendRemindersForDate(tomorrowIso, "1day", req.tenantId));
  } catch (err) {
    return res.status(500).json({ success: false, error: "Reminder dispatch failed" });
  }
});
app.post(["/api/sms/send-single", "/api/whatsapp/send"], requireAdmin, async (req, res) => {
  if (process.env.SMS_SENDING_ENABLED === "false") return res.status(503).json({ success: false, error: "\u05E9\u05DC\u05D9\u05D7\u05EA SMS \u05DE\u05D5\u05E9\u05D1\u05EA\u05EA \u05D6\u05DE\u05E0\u05D9\u05EA \u05DC\u05E6\u05D5\u05E8\u05DA \u05EA\u05D7\u05D6\u05D5\u05E7\u05D4" });
  try {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    if (isDispatchRateLimited(clientIp)) {
      return res.status(429).json({ success: false, error: "\u05E7\u05E6\u05D1 \u05D4\u05D1\u05E7\u05E9\u05D5\u05EA \u05DE\u05D4\u05D9\u05E8 \u05DE\u05D3\u05D9. \u05E0\u05D0 \u05DC\u05D4\u05DE\u05EA\u05D9\u05DF \u05E8\u05D2\u05E2." });
    }
    const { phone, message, customerName, reminderType } = req.body;
    if (!phoneDigits(phone) || typeof message !== "string" || !message.trim() || message.length > 1600) {
      return res.status(400).json({ success: false, error: "Phone and message are required" });
    }
    const tenantId = req.tenantId;
    const currentTenant = await activeTenant(tenantId);
    const type = req.body.reminderType;
    const appointmentId = req.body.appointmentId || req.body.appointment?.id;
    const manualOperation = !type || ["manual", "manual_single", "test"].includes(type);
    if (manualOperation && req.body.requestId !== void 0 && !validId(req.body.requestId)) return res.status(400).json({ success: false, error: "\u05DE\u05D6\u05D4\u05D4 \u05E9\u05DC\u05D9\u05D7\u05D4 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF" });
    let lockKey = manualSmsLockKey(phone, message, getIsraelDateString(), manualOperation ? req.body.requestId : void 0);
    let legacyKeys = [];
    if (["booking", "2hours"].includes(type) && validId(String(appointmentId || ""))) lockKey = type + "_" + hash(JSON.stringify([String(appointmentId), phoneDigits(phone)]));
    if (["today", "1day"].includes(type)) {
      if (!validId(String(appointmentId || ""))) return res.status(400).json({ success: false, error: "Appointment ID required" });
      const appt = await getDoc(getTenantAppointmentDoc(tenantId, String(appointmentId)));
      if (!appt.exists || normalizeAppointment(appt.data() || {}).status !== "active" || (appt.data()?.calendarGeneration || "initial") !== ((await activeTenant(tenantId))?.calendarGeneration || "initial") || phoneDigits(appt.data()?.customer_phone) !== phoneDigits(phone)) return res.status(400).json({ success: false, error: "Appointment/recipient mismatch" });
      lockKey = reminderKey(type, phone, appt.data()?.appointment_date);
      const peers = await getTenantAppointmentsRef(tenantId).where("appointment_date", "==", appt.data()?.appointment_date).get();
      legacyKeys = peers.docs.filter((d) => phoneDigits(d.data().customer_phone) === phoneDigits(phone)).map((d) => `${type === "today" ? "morning" : "evening"}_${d.id}_${appt.data()?.appointment_date}`);
    }
    if (!await tryClaimReminderLock(lockKey, tenantId, legacyKeys)) return res.status(409).json({ success: false, error: "\u05D4\u05D5\u05D3\u05E2\u05D4 \u05D6\u05D5 \u05DB\u05D1\u05E8 \u05E0\u05E9\u05DC\u05D7\u05D4 \u05D0\u05D5 \u05DE\u05DE\u05EA\u05D9\u05E0\u05D4 \u05DC\u05D1\u05D3\u05D9\u05E7\u05EA \u05EA\u05D5\u05E6\u05D0\u05D4" });
    const resSend = await sendSmsViaProvider(phone, message, tenantId);
    if (resSend.success) await markReminderLockSuccess(lockKey, tenantId, resSend);
    else await retainReminderFailure(lockKey, tenantId, resSend);
    const logEntry = {
      id: (0, import_node_crypto4.randomUUID)(),
      recipientName: customerName || "\u05DC\u05E7\u05D5\u05D7/\u05D4",
      recipientPhone: phone,
      messageText: message,
      channel: "sms",
      status: resSend.data?.status || (resSend.uncertain ? "unknown" : "failed"),
      provider: resSend.data?.provider,
      providerMessageId: resSend.data?.id,
      providerStatus: resSend.data?.providerStatus,
      reminderLockKey: lockKey,
      reminderType: reminderType || "manual_single",
      sentAt: (/* @__PURE__ */ new Date()).toISOString(),
      errorMessage: resSend.error || resSend.data?.errorMessage || null
    };
    await recordLogEntry(logEntry, tenantId);
    if (!resSend.success) {
      return res.status(400).json(resSend);
    }
    return res.json(resSend);
  } catch (err) {
    console.error("[SMS Endpoint] \u274C \u05E9\u05D2\u05D9\u05D0\u05D4 \u05D1\u05E9\u05DC\u05D9\u05D7\u05EA SMS \u05D1\u05D5\u05D3\u05D3:", err?.message);
    return res.status(500).json({ success: false, error: err?.message || "\u05E9\u05D2\u05D9\u05D0\u05D4 \u05E4\u05E0\u05D9\u05DE\u05D9\u05EA \u05D1\u05E9\u05DC\u05D9\u05D7\u05EA SMS" });
  }
});
app.post("/api/sms/test", requireAdmin, async (req, res) => {
  if (process.env.SMS_SENDING_ENABLED === "false") return res.status(503).json({ success: false, error: "\u05E9\u05DC\u05D9\u05D7\u05EA SMS \u05DE\u05D5\u05E9\u05D1\u05EA\u05EA \u05D6\u05DE\u05E0\u05D9\u05EA \u05DC\u05E6\u05D5\u05E8\u05DA \u05EA\u05D7\u05D6\u05D5\u05E7\u05D4" });
  try {
    if (isDispatchRateLimited(req.adminPayload.uid)) return res.status(429).json({ success: false, error: "Rate limit" });
    const { phone, message } = req.body;
    if (!phoneDigits(phone) || typeof message !== "string" || !message.trim() || message.length > 1600) {
      return res.status(400).json({ success: false, error: "\u05E0\u05D0 \u05DC\u05D4\u05D6\u05D9\u05DF \u05D8\u05DC\u05E4\u05D5\u05DF \u05D5\u05D4\u05D5\u05D3\u05E2\u05D4" });
    }
    const tenantId = req.tenantId;
    const currentTenant = await activeTenant(tenantId);
    const type = req.body.reminderType;
    const appointmentId = req.body.appointmentId || req.body.appointment?.id;
    const manualOperation = !type || ["manual", "manual_single", "test"].includes(type);
    if (manualOperation && req.body.requestId !== void 0 && !validId(req.body.requestId)) return res.status(400).json({ success: false, error: "\u05DE\u05D6\u05D4\u05D4 \u05E9\u05DC\u05D9\u05D7\u05D4 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF" });
    let lockKey = manualSmsLockKey(phone, message, getIsraelDateString(), manualOperation ? req.body.requestId : void 0);
    let legacyKeys = [];
    if (["booking", "2hours"].includes(type) && validId(String(appointmentId || ""))) lockKey = type + "_" + hash(JSON.stringify([String(appointmentId), phoneDigits(phone)]));
    if (["today", "1day"].includes(type)) {
      if (!validId(String(appointmentId || ""))) return res.status(400).json({ success: false, error: "Appointment ID required" });
      const appt = await getDoc(getTenantAppointmentDoc(tenantId, String(appointmentId)));
      if (!appt.exists || normalizeAppointment(appt.data() || {}).status !== "active" || (appt.data()?.calendarGeneration || "initial") !== ((await activeTenant(tenantId))?.calendarGeneration || "initial") || phoneDigits(appt.data()?.customer_phone) !== phoneDigits(phone)) return res.status(400).json({ success: false, error: "Appointment/recipient mismatch" });
      lockKey = reminderKey(type, phone, appt.data()?.appointment_date);
      const peers = await getTenantAppointmentsRef(tenantId).where("appointment_date", "==", appt.data()?.appointment_date).get();
      legacyKeys = peers.docs.filter((d) => phoneDigits(d.data().customer_phone) === phoneDigits(phone)).map((d) => `${type === "today" ? "morning" : "evening"}_${d.id}_${appt.data()?.appointment_date}`);
    }
    if (!await tryClaimReminderLock(lockKey, tenantId, legacyKeys)) return res.status(409).json({ success: false, error: "\u05D4\u05D5\u05D3\u05E2\u05D4 \u05D6\u05D5 \u05DB\u05D1\u05E8 \u05E0\u05E9\u05DC\u05D7\u05D4 \u05D0\u05D5 \u05DE\u05DE\u05EA\u05D9\u05E0\u05D4 \u05DC\u05D1\u05D3\u05D9\u05E7\u05EA \u05EA\u05D5\u05E6\u05D0\u05D4" });
    const resSend = await sendSmsViaProvider(phone, message, tenantId);
    if (resSend.success) await markReminderLockSuccess(lockKey, tenantId, resSend);
    else await retainReminderFailure(lockKey, tenantId, resSend);
    const logEntry = {
      id: (0, import_node_crypto4.randomUUID)(),
      recipientName: "\u05D1\u05D3\u05D9\u05E7\u05EA \u05DE\u05E0\u05D4\u05DC\u05EA",
      recipientPhone: phone,
      messageText: message,
      channel: "sms",
      status: resSend.data?.status || (resSend.uncertain ? "unknown" : "failed"),
      provider: resSend.data?.provider,
      providerMessageId: resSend.data?.id,
      providerStatus: resSend.data?.providerStatus,
      reminderLockKey: lockKey,
      reminderType: "test",
      sentAt: (/* @__PURE__ */ new Date()).toISOString(),
      errorMessage: resSend.error || resSend.data?.errorMessage || null
    };
    await recordLogEntry(logEntry, tenantId);
    if (!resSend.success) {
      return res.status(400).json(resSend);
    }
    return res.json(resSend);
  } catch (err) {
    console.error("[SMS Endpoint] \u274C \u05E9\u05D2\u05D9\u05D0\u05D4 \u05D1\u05E9\u05DC\u05D9\u05D7\u05EA SMS \u05D1\u05D3\u05D9\u05E7\u05D4:", err?.message);
    return res.status(500).json({ success: false, error: err?.message || "\u05E9\u05D2\u05D9\u05D0\u05D4 \u05E4\u05E0\u05D9\u05DE\u05D9\u05EA \u05D1\u05E9\u05DC\u05D9\u05D7\u05EA SMS \u05D1\u05D3\u05D9\u05E7\u05D4" });
  }
});
app.get("/api/sms/logs", requireAdmin, async (req, res, next) => {
  try {
    const snap = await collection(db, "tenants", req.tenantId, "sms_logs").orderBy("sentAt", "desc").limit(100).get();
    res.json({ success: true, logs: snap.docs.map((d) => d.data()) });
  } catch (err) {
    next(err);
  }
});
var deliveryChecksInFlight = /* @__PURE__ */ new Set();
app.post("/api/sms/logs/:logId/check-delivery", requireAdmin, async (req, res) => {
  const tenantId = req.tenantId;
  const logId = String(req.params.logId);
  if (!validId(logId)) return res.status(400).json({ success: false, error: "\u05DE\u05D6\u05D4\u05D4 \u05E8\u05D9\u05E9\u05D5\u05DD \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF" });
  const requestKey = tenantId + ":" + logId;
  if (deliveryChecksInFlight.has(requestKey)) return res.status(429).json({ success: false, error: "\u05D1\u05D3\u05D9\u05E7\u05D4 \u05E9\u05DC \u05D4\u05D5\u05D3\u05E2\u05D4 \u05D6\u05D5 \u05DB\u05D1\u05E8 \u05DE\u05EA\u05D1\u05E6\u05E2\u05EA" });
  if (isDispatchRateLimited("delivery:" + req.adminPayload.uid)) return res.status(429).json({ success: false, error: "\u05E0\u05D0 \u05DC\u05D4\u05DE\u05EA\u05D9\u05DF \u05DC\u05E4\u05E0\u05D9 \u05D1\u05D3\u05D9\u05E7\u05D4 \u05E0\u05D5\u05E1\u05E4\u05EA" });
  deliveryChecksInFlight.add(requestKey);
  try {
    const ref = doc(db, "tenants", tenantId, "sms_logs", logId);
    const snapshot = await getDoc(ref);
    if (!snapshot.exists) return res.status(404).json({ success: false, error: "\u05D4\u05D4\u05D5\u05D3\u05E2\u05D4 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0\u05D4 \u05D1\u05D9\u05D5\u05DE\u05DF \u05D4\u05E2\u05E1\u05E7" });
    const log = snapshot.data();
    if (log.deliveryCheckedAt && Date.now() - Date.parse(log.deliveryCheckedAt) < 1e4) return res.json({ success: true, log: { ...log, id: logId }, cached: true });
    let messageId = log.providerMessageId;
    let providerId = log.provider;
    const key = legacyLogLockKey(log);
    if (!messageId && key) {
      const lock = await getDoc(doc(db, "tenants", tenantId, "reminder_locks", key));
      messageId = lock.data()?.providerMessageId;
      providerId = lock.data()?.provider || providerId;
    }
    if (!messageId) return res.status(409).json({ success: false, error: "\u05DC\u05D0 \u05E0\u05E9\u05DE\u05E8 \u05DE\u05D6\u05D4\u05D4 \u05E1\u05E4\u05E7 \u05DC\u05D4\u05D5\u05D3\u05E2\u05D4 \u05D6\u05D5 \u05D5\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05E9\u05D7\u05D6\u05E8\u05D5. \u05D0\u05D9\u05DF \u05D0\u05D9\u05E9\u05D5\u05E8 \u05DE\u05E1\u05D9\u05E8\u05D4; \u05D1\u05D3\u05D9\u05E7\u05D4 \u05D6\u05D5 \u05DC\u05D0 \u05E9\u05DC\u05D7\u05D4 \u05D4\u05D5\u05D3\u05E2\u05D4 \u05D7\u05D3\u05E9\u05D4" });
    providerId = providerId || "telnyx";
    const provider = await getSmsProvider(tenantId, providerId);
    const delivery = await provider.lookup(messageId, log.recipientPhone);
    const update = { ...delivery, provider: providerId, providerMessageId: messageId, deliveryCheckedAt: (/* @__PURE__ */ new Date()).toISOString() };
    const saved = key ? await deliveryTracker.recordResult(tenantId, key, messageId, providerId, delivery, logId) : await db.runTransaction(async (tx) => {
      const latest = await tx.get(ref);
      if (!latest.exists) throw new Error("Log removed during check");
      const merged = mergeDeliveryResult(latest.data(), update);
      tx.update(ref, merged);
      return { ...latest.data(), ...merged, id: logId };
    });
    return res.json({ success: true, log: saved });
  } catch (error) {
    const known = error instanceof SmsProviderError;
    return res.status(known ? error.statusCode : 500).json({ success: false, error: known ? error.message : "\u05D1\u05D3\u05D9\u05E7\u05EA \u05D4\u05DE\u05E1\u05D9\u05E8\u05D4 \u05DC\u05D0 \u05D4\u05D5\u05E9\u05DC\u05DE\u05D4. \u05D4\u05E1\u05D8\u05D8\u05D5\u05E1 \u05D4\u05E7\u05D5\u05D3\u05DD \u05E0\u05E9\u05DE\u05E8; \u05DC\u05D0 \u05E0\u05E9\u05DC\u05D7\u05D4 \u05D4\u05D5\u05D3\u05E2\u05D4 \u05D7\u05D3\u05E9\u05D4" });
  } finally {
    deliveryChecksInFlight.delete(requestKey);
  }
});
var PRIMARY_TENANT_ID = "alex_beauty";
var PRIMARY_TENANT_PROFILE = {
  id: PRIMARY_TENANT_ID,
  tenantSlug: PRIMARY_TENANT_ID,
  name: "Alex \u05D8\u05D9\u05E4\u05D5\u05D7 \u05D5\u05D9\u05D5\u05E4\u05D9",
  tagline: "\u05DE\u05E0\u05D9\u05E7\u05D5\u05E8 \u05DE\u05E7\u05E6\u05D5\u05E2\u05D9 \u05D5\u05DC\u05E7 \u05D2\u05F3\u05DC",
  ownerName: "\u05D0\u05DC\u05DB\u05E1\u05E0\u05D3\u05E8\u05D4 \u05D1\u05D9\u05D8\u05D5\u05DF",
  phone: "054-6307114",
  email: "alex@beauty.co.il",
  address: "\u05D4\u05E0\u05E8\u05D9 \u05E7\u05E0\u05D3\u05DC 12",
  city: "\u05D1\u05D0\u05E8 \u05E9\u05D1\u05E2",
  primaryColor: "#9333ea",
  secondaryColor: "#c4b5fd",
  status: "active",
  plan: "pro",
  createdAt: "2024-01-15",
  isPrimary: true
};
var PRIMARY_MIGRATION_MARKER_ID = "alex_primary_tenant_v18";
async function ensurePrimaryTenant(options = {}) {
  const markerRef = doc(db, "system_migrations", PRIMARY_MIGRATION_MARKER_ID);
  const [markerBefore, primaryBefore] = await Promise.all([
    getDoc(markerRef),
    getDoc(getTenantDoc(PRIMARY_TENANT_ID))
  ]);
  if (!options.force && markerBefore.exists && markerBefore.data()?.status === "completed" && primaryBefore.exists) {
    return { skipped: true, migrated: false };
  }
  if (markerBefore.data()?.permanentlyDeleted) return { skipped: true, migrated: false };
  const previousImport = !!primaryBefore.data()?.migratedAt;
  const migrate = async (sourceCollection, targetCollection, transform = (x) => x) => {
    const snap = await collection(db, sourceCollection).get();
    for (const item of snap.docs) {
      const target = doc(db, "tenants", PRIMARY_TENANT_ID, targetCollection, item.id);
      const receipt = doc(db, "migration_receipts", hash(sourceCollection + "/" + item.id));
      if (sourceCollection === "appointments" && previousImport && process.env.IMPORT_MISSING_LEGACY_APPOINTMENTS !== "true" && !(await getDoc(target)).exists) {
        console.warn("[Migration] Missing previously imported appointment retained only in legacy source:", item.id);
        continue;
      }
      await copyOnce(db, item.data(), target, receipt, transform);
    }
  };
  try {
    await getTenantDoc(PRIMARY_TENANT_ID).create(PRIMARY_TENANT_PROFILE);
  } catch (err) {
    if (err.code !== 6 && err.code !== "already-exists") throw err;
  }
  const configRef = getTenantSettingsDoc(PRIMARY_TENANT_ID);
  const [services, schedule] = await Promise.all([getDoc(doc(db, "settings", "services_config")), getDoc(doc(db, "settings", "schedule_settings"))]);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(configRef);
    const current = snap.data() || {};
    const patch = {};
    if (!("services" in current)) patch.services = services.data()?.services || [{ id: 1, name: "\u05DC\u05E7 \u05D2\u05F3\u05DC", duration_minutes: 90, price: 150, category: "nails" }];
    if (!("scheduleSettings" in current)) patch.scheduleSettings = schedule.data() || { businessOpen: "09:20", businessClose: "20:30", fridayOpen: "09:20", fridayClose: "15:00", durationMinutes: 90 };
    if (Object.keys(patch).length) tx.set(configRef, patch, { merge: true });
  });
  await migrate("appointments", "appointments", (x) => ({ ...x, tenantId: PRIMARY_TENANT_ID }));
  await migrate("customers", "customers", (x) => ({ ...x, tenantId: PRIMARY_TENANT_ID }));
  await migrate("reminder_locks", "reminder_locks");
  const legacyLogs = await collection(db, "sms_logs").get();
  for (const item of legacyLogs.docs) {
    const explicit = item.data().tenantId;
    const inferred = item.id.startsWith("sms_alex_beauty_") ? PRIMARY_TENANT_ID : null;
    const targetTenant = validId(explicit) ? explicit : inferred;
    if (!targetTenant) continue;
    await copyOnce(db, { ...item.data(), tenantId: targetTenant }, doc(db, "tenants", targetTenant, "sms_logs", item.id), doc(db, "migration_receipts", hash("sms_logs/" + item.id)));
  }
  const legacySms = await getDoc(doc(db, "settings", "sms_reminders"));
  const oldSms = legacySms.exists ? legacySms : await getDoc(doc(db, "settings", "reminders"));
  if (oldSms.exists) await copyOnce(db, oldSms.data(), getTenantSettingsDoc(PRIMARY_TENANT_ID, "sms_reminders"), doc(db, "migration_receipts", "alex_sms_settings"), publicSettings);
  const tenants = await collection(db, "tenants").get();
  for (const tenant of tenants.docs) {
    const smsRef = getTenantSettingsDoc(tenant.id, "sms_reminders"), cfgRef = getTenantSettingsDoc(tenant.id);
    const privateRef = doc(db, "tenants", tenant.id, "private_settings", "sms_provider");
    await db.runTransaction(async (tx) => {
      const [sms, cfg, priv] = await Promise.all([tx.get(smsRef), tx.get(cfgRef), tx.get(privateRef)]);
      const source = { ...tenant.id === PRIMARY_TENANT_ID ? oldSms.data() : {}, ...cfg.data(), ...sms.data() };
      const secret = Object.fromEntries(["telnyxApiKey", "telnyxFromNumber", "telnyxFrom", "telnyxProfileId"].filter((k) => source[k] && !priv.data()?.[k]).map((k) => [k, source[k]]));
      if (Object.keys(secret).length) tx.set(privateRef, secret, { merge: true });
      if (sms.exists) {
        const clean = publicSettings(sms.data());
        for (const k of ["telnyxFromNumber", "telnyxFrom", "telnyxProfileId"]) delete clean[k];
        tx.set(smsRef, clean);
      }
      if (cfg.exists) {
        const clean = publicSettings(cfg.data());
        if (clean.smsSettings) clean.smsSettings = publicSettings(clean.smsSettings);
        for (const k of ["telnyxFromNumber", "telnyxFrom", "telnyxProfileId"]) delete clean[k];
        tx.set(cfgRef, clean);
      }
    });
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await Promise.all([
    setDoc(getTenantDoc(PRIMARY_TENANT_ID), { migratedAt: primaryBefore.data()?.migratedAt || now, migrationVersion: 18, updatedAt: now }, { merge: true }),
    setDoc(markerRef, { status: "completed", version: 18, tenantId: PRIMARY_TENANT_ID, completedAt: now }, { merge: true })
  ]);
  invalidateTenantCaches(PRIMARY_TENANT_ID);
  return { skipped: false, migrated: true };
}
app.get("/api/tenants", requireSuperAdmin, async (_req, res) => {
  try {
    if (superAdminTenantsCache && superAdminTenantsCache.expiresAt > Date.now()) {
      return res.json({ success: true, tenants: superAdminTenantsCache.tenants, cached: true });
    }
    if (firestoreQuotaBackoffActive()) {
      if (superAdminTenantsCache) {
        return res.json({ success: true, tenants: superAdminTenantsCache.tenants, cached: true, stale: true, warning: "Firestore quota temporarily exhausted" });
      }
      throw quotaBackoffError("Super Admin tenant list");
    }
    const snap = await getDocs(collection(db, "tenants"));
    const baseTenants = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((t) => t.status !== "deleted");
    const assignedIcons = await Promise.all(baseTenants.map((tenant) => tenant.status === "deleting" ? Promise.resolve(tenant.adminIcon || "") : ensureTenantAdminIcon(tenant.id)));
    baseTenants.forEach((tenant, index) => {
      tenant.adminIcon = assignedIcons[index];
    });
    const tenants = await Promise.all(baseTenants.map(async (tenant) => {
      try {
        const [appointmentsAgg, customersAgg] = await Promise.all([
          getTenantAppointmentsRef(tenant.id).count().get(),
          collection(db, "tenants", tenant.id, "customers").count().get()
        ]);
        const { supportAccess: _supportAccess, ...tenantPublic } = tenant;
        return {
          ...tenantPublic,
          ...publicSupportAccess(tenant),
          totalAppointments: Number(appointmentsAgg.data().count || 0),
          totalCustomers: Number(customersAgg.data().count || 0),
          totalRevenue: Number(tenant.totalRevenue || 0)
        };
      } catch (countErr) {
        if (isFirestoreQuotaError(countErr)) throw countErr;
        console.warn(`[Tenants API] count warning for ${tenant.id}:`, countErr?.message || countErr);
        const { supportAccess: _supportAccess, ...tenantPublic } = tenant;
        return { ...tenantPublic, ...publicSupportAccess(tenant), totalRevenue: Number(tenant.totalRevenue || 0) };
      }
    }));
    superAdminTenantsCache = { expiresAt: Date.now() + SUPER_ADMIN_CACHE_TTL_MS, tenants };
    return res.json({ success: true, tenants });
  } catch (err) {
    const quotaExceeded = noteFirestoreQuota(err, "Super Admin tenant list");
    console.error("[Tenants API] Failed:", err);
    if (quotaExceeded && superAdminTenantsCache) {
      return res.json({ success: true, tenants: superAdminTenantsCache.tenants, cached: true, stale: true, warning: "Firestore quota temporarily exhausted" });
    }
    return res.status(quotaExceeded ? 503 : 500).json({ success: false, error: quotaExceeded ? "Firestore quota temporarily exhausted; try again after reset" : err?.message || "Failed to load tenants" });
  }
});
app.get("/api/tenant/current", async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const profile = await activeTenant(tenantId);
    const config = await getDoc(getTenantSettingsDoc(tenantId));
    const tenant = {
      id: tenantId,
      name: String(profile.name || ""),
      appShortName: String(profile.appShortName || ""),
      tagline: String(profile.tagline || ""),
      ownerName: String(profile.ownerName || profile.name || ""),
      phone: String(profile.phone || ""),
      address: String(profile.address || ""),
      city: String(profile.city || ""),
      primaryColor: String(profile.primaryColor || "#9333ea"),
      secondaryColor: String(profile.secondaryColor || "#c4b5fd"),
      adminIcon: isBusinessAdminIconId(profile.adminIcon) ? profile.adminIcon : null,
      coverImage: typeof profile.coverImage === "string" ? profile.coverImage : "",
      status: profile.status,
      plan: profile.plan,
      customDomain: String(profile.customDomain || ""),
      createdAt: profile.createdAt
    };
    const rawConfig = config.data() || {};
    const services = Array.isArray(rawConfig.services) ? rawConfig.services.map((service) => ({
      id: service.id,
      name: service.name,
      duration_minutes: service.duration_minutes,
      price: service.price,
      ...service.category !== void 0 ? { category: service.category } : {},
      ...service.description !== void 0 ? { description: service.description } : {}
    })) : [];
    const rawSchedule = rawConfig.scheduleSettings || {};
    const scheduleSettings = { businessOpen: rawSchedule.businessOpen || "", businessClose: rawSchedule.businessClose || "", fridayOpen: rawSchedule.fridayOpen || "", fridayClose: rawSchedule.fridayClose || "", durationMinutes: Number(rawSchedule.durationMinutes) || 60 };
    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, tenantId, tenant, config: { services, scheduleSettings } });
  } catch (err) {
    next(err);
  }
});
function normalizedDomain(value) {
  const domain = String(value || "").trim().toLowerCase();
  if (domain && !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) throw new Error("Invalid custom domain");
  return domain;
}
async function saveTenant(tenantId, profile, config, create) {
  if (!validId(tenantId)) throw new Error("Invalid tenant ID");
  const domain = normalizedDomain(profile.customDomain);
  await db.runTransaction(async (tx) => {
    const ref = getTenantDoc(tenantId), existing = await tx.get(ref);
    if (create && existing.exists) throw new Error("Tenant ID already exists");
    if (!create && !existing.exists) throw new Error("Tenant not found");
    if (existing.data()?.dataCleanupPending) throw new Error("\u05D9\u05E9 \u05DC\u05D4\u05E9\u05DC\u05D9\u05DD \u05D0\u05EA \u05D4\u05E0\u05D9\u05E7\u05D5\u05D9 \u05DC\u05E4\u05E0\u05D9 \u05E2\u05E8\u05D9\u05DB\u05EA \u05D4\u05E2\u05E1\u05E7");
    if (existing.data()?.status === "deleted") throw new Error("Deleted tenant ID cannot be reused");
    const previousAdminIcon = existing.data()?.adminIcon;
    const explicitlyNoIcon = profile.adminIcon === null;
    const requestedAdminIcon = isBusinessAdminIconId(profile.adminIcon) ? profile.adminIcon : !explicitlyNoIcon && !create && isBusinessAdminIconId(previousAdminIcon) ? previousAdminIcon : "";
    const allocationStart = parseInt(hash(tenantId).slice(0, 8), 16) % BUSINESS_ADMIN_ICON_IDS.length;
    const candidates = explicitlyNoIcon ? [] : requestedAdminIcon ? [requestedAdminIcon] : [...BUSINESS_ADMIN_ICON_IDS.slice(allocationStart), ...BUSINESS_ADMIN_ICON_IDS.slice(0, allocationStart)];
    let selectedAdminIcon = explicitlyNoIcon ? null : "";
    for (const iconId of candidates) {
      const assignment = await tx.get(doc(db, "tenantAdminIcons", iconId));
      if (assignment.exists && assignment.data()?.tenantId !== tenantId) {
        if (requestedAdminIcon) throw new Error("BUSINESS_ADMIN_ICON_TAKEN");
        continue;
      }
      selectedAdminIcon = iconId;
      break;
    }
    if (!explicitlyNoIcon && !selectedAdminIcon) throw new Error("BUSINESS_ADMIN_ICONS_EXHAUSTED");
    profile.adminIcon = selectedAdminIcon;
    const selectedIconRef = selectedAdminIcon ? doc(db, "tenantAdminIcons", selectedAdminIcon) : null;
    const previousIconRef = isBusinessAdminIconId(previousAdminIcon) && previousAdminIcon !== selectedAdminIcon ? doc(db, "tenantAdminIcons", previousAdminIcon) : null;
    const previousAssignment = previousIconRef ? await tx.get(previousIconRef) : null;
    const oldDomain = existing.data()?.customDomain;
    const mapping = domain ? await tx.get(doc(db, "domains", domain)) : null;
    const oldMapping = oldDomain && oldDomain !== domain ? await tx.get(doc(db, "domains", oldDomain)) : null;
    if (mapping?.exists && mapping.data()?.tenantId !== tenantId) throw new Error("Domain belongs to another tenant");
    const smsConfig = await tx.get(getTenantSettingsDoc(tenantId, "sms_reminders"));
    const scheduleRefs = ["today", "1day"].map((type) => doc(db, SCHEDULE_COLLECTION, scheduleId(tenantId, type)));
    const scheduleSnapshots = await Promise.all(scheduleRefs.map((r) => tx.get(r)));
    const smsSettings = { ...DEFAULT_SMS_SETTINGS, ...publicSettings(smsConfig.data() || {}), ...smsConfig.exists ? {} : { enabled: false, autoSendEnabled: false } };
    scheduleRefs.forEach((r, index) => {
      const patch = schedulePatch(tenantId, index === 0 ? "today" : "1day", smsSettings, ["active", "trial"].includes(profile.status || existing.data()?.status), scheduleSnapshots[index].data(), Date.now());
      if (patch) tx.set(r, patch, { merge: true });
    });
    tx.set(ref, { ...profile, adminIcon: selectedAdminIcon, customDomain: domain }, { merge: !create });
    if (selectedIconRef) tx.set(selectedIconRef, { tenantId, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, { merge: true });
    if (previousIconRef && previousAssignment?.data()?.tenantId === tenantId) tx.delete(previousIconRef);
    tx.set(getTenantSettingsDoc(tenantId), config, { merge: !create });
    if (domain) tx.set(doc(db, "domains", domain), { tenantId, hostname: domain });
    if (oldMapping?.data()?.tenantId === tenantId) tx.delete(oldMapping.ref);
  });
  invalidateTenantCaches(tenantId);
  domainTenantCache.clear();
}
async function ensureTenantAdminIcon(tenantId) {
  const cached = tenantAdminIconCache.get(tenantId);
  if (cached && cached.expiresAt > Date.now()) return cached.iconId;
  const start = parseInt(hash(tenantId).slice(0, 8), 16) % BUSINESS_ADMIN_ICON_IDS.length;
  const iconId = await db.runTransaction(async (tx) => {
    const tenantRef = getTenantDoc(tenantId);
    const tenantSnap = await tx.get(tenantRef);
    if (!tenantSnap.exists || tenantSnap.data()?.status === "deleted") throw new Error("Tenant not found");
    const currentIcon = tenantSnap.data()?.adminIcon;
    if (currentIcon === null) return "";
    if (isBusinessAdminIconId(currentIcon)) {
      const currentRef = doc(db, "tenantAdminIcons", currentIcon);
      const currentAssignment = await tx.get(currentRef);
      if (!currentAssignment.exists || currentAssignment.data()?.tenantId === tenantId) {
        if (!currentAssignment.exists) tx.set(currentRef, { tenantId, updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
        return currentIcon;
      }
    }
    for (let offset = 0; offset < BUSINESS_ADMIN_ICON_IDS.length; offset++) {
      const iconId2 = BUSINESS_ADMIN_ICON_IDS[(start + offset) % BUSINESS_ADMIN_ICON_IDS.length];
      const assignmentRef = doc(db, "tenantAdminIcons", iconId2);
      const assignment = await tx.get(assignmentRef);
      if (assignment.exists && assignment.data()?.tenantId !== tenantId) continue;
      tx.set(tenantRef, { adminIcon: iconId2, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, { merge: true });
      tx.set(assignmentRef, { tenantId, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, { merge: true });
      return iconId2;
    }
    throw new Error("BUSINESS_ADMIN_ICONS_EXHAUSTED");
  });
  tenantAdminIconCache.set(tenantId, { iconId, expiresAt: Date.now() + 5 * 6e4 });
  return iconId;
}
app.post("/api/super-admin/tenants", requireSuperAdmin, async (req, res) => {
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
      plan
    } = req.body;
    const tenantId = String(rawTenantId || name || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/_+/g, "_") || `tenant_${Date.now()}`;
    const sanitizedName = String(name || "").trim();
    const sanitizedPhone = String(phone || "").trim();
    if (!sanitizedName || !sanitizedPhone) {
      return res.status(400).json({ success: false, error: "Name and phone are required" });
    }
    const tenantProfile = {
      id: tenantId,
      name: sanitizedName,
      appShortName: shortBusinessName(req.body?.appShortName),
      tagline: String(tagline || "").trim(),
      ownerName: String(ownerName || sanitizedName).trim(),
      phone: sanitizedPhone,
      email: req.body?.email || `${tenantId}@beauty.co.il`,
      city: String(city || "").trim(),
      address: String(address || "").trim(),
      primaryColor: primaryColor || "#7c3aed",
      secondaryColor: secondaryColor || "#c4b5fd",
      adminIcon: req.body?.adminIcon === null ? null : isBusinessAdminIconId(requestedAdminIcon) ? requestedAdminIcon : "",
      customDomain: customDomain ? String(customDomain).trim().toLowerCase() : "",
      coverImage: String(coverImage || "").trim(),
      plan: plan || "pro",
      status: "active",
      createdAt: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const tenantConfig = {
      // New tenants start clean: never inherit Alex Beauty services or business hours.
      services: Array.isArray(services) ? services.filter((s) => String(s?.name || "").trim()) : [],
      scheduleSettings: scheduleSettings || {
        businessOpen: "",
        businessClose: "",
        fridayOpen: "",
        fridayClose: "",
        durationMinutes: 60
      },
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await saveTenant(tenantId, tenantProfile, tenantConfig, true);
    const publicBase = tenantProfile.customDomain ? "https://" + tenantProfile.customDomain : "";
    const testUrl = publicBase ? publicBase + "/" : `/?tenant=${tenantId}`;
    const adminUrl = publicBase ? publicBase + "/admin" : `/admin?tenant=${tenantId}`;
    return res.json({
      success: true,
      tenantId,
      tenant: tenantProfile,
      config: tenantConfig,
      testUrl,
      adminUrl,
      message: `Tenant ${tenantId} registered successfully`
    });
  } catch (err) {
    console.error("[Super Admin API] Error creating tenant:", err);
    return res.status(err?.message === "BUSINESS_ADMIN_ICON_TAKEN" ? 409 : 500).json({ success: false, error: err?.message === "BUSINESS_ADMIN_ICON_TAKEN" ? "\u05D4\u05D0\u05D9\u05D9\u05E7\u05D5\u05DF \u05DB\u05D1\u05E8 \u05D4\u05D5\u05E7\u05E6\u05D4 \u05DC\u05E2\u05E1\u05E7 \u05D0\u05D7\u05E8. \u05D9\u05E9 \u05DC\u05D1\u05D7\u05D5\u05E8 \u05D0\u05D9\u05D9\u05E7\u05D5\u05DF \u05D0\u05D7\u05E8." : err?.message === "BUSINESS_ADMIN_ICONS_EXHAUSTED" ? "\u05DB\u05DC \u05E9\u05D9\u05DC\u05D5\u05D1\u05D9 \u05D4\u05D0\u05D9\u05D9\u05E7\u05D5\u05E0\u05D9\u05DD \u05D1\u05E9\u05D9\u05DE\u05D5\u05E9. \u05D9\u05E9 \u05DC\u05D4\u05D5\u05E1\u05D9\u05E3 \u05D0\u05E4\u05E9\u05E8\u05D5\u05D9\u05D5\u05EA \u05E0\u05D5\u05E1\u05E4\u05D5\u05EA." : err?.message });
  }
});
app.get("/api/super-admin/tenants/:tenantId", requireSuperAdmin, async (req, res) => {
  try {
    const tenantId = String(req.params.tenantId || "").trim();
    if (!tenantId) return res.status(400).json({ success: false, error: "Tenant ID is required" });
    const [tenantSnap, configSnap] = await Promise.all([
      getDoc(getTenantDoc(tenantId)),
      getDoc(getTenantSettingsDoc(tenantId, "config"))
    ]);
    if (!tenantSnap.exists) return res.status(404).json({ success: false, error: "Tenant not found" });
    const adminIcon = await ensureTenantAdminIcon(tenantId);
    const { supportAccess: _supportAccess, ...tenantData } = tenantSnap.data() || {};
    return res.json({
      success: true,
      tenant: { id: tenantSnap.id, ...tenantData, ...publicSupportAccess(tenantSnap.data()), adminIcon },
      config: configSnap.exists ? configSnap.data() : { services: [], scheduleSettings: {} }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});
function shortBusinessName(value) {
  if (value === void 0 || value === null) return "";
  if (typeof value !== "string" || Array.from(value.trim()).length > 20) throw new Error("\u05E9\u05DD \u05E7\u05E6\u05E8 \u05DC\u05D0\u05D9\u05D9\u05E7\u05D5\u05DF \u05D7\u05D9\u05D9\u05D1 \u05DC\u05D4\u05DB\u05D9\u05DC \u05E2\u05D3 20 \u05EA\u05D5\u05D5\u05D9\u05DD");
  return value.trim();
}
app.put("/api/super-admin/tenants/:tenantId", requireSuperAdmin, async (req, res) => {
  try {
    const tenantId = String(req.params.tenantId || "").trim();
    if (!tenantId) return res.status(400).json({ success: false, error: "Tenant ID is required" });
    const existingSnap = await getDoc(getTenantDoc(tenantId));
    if (existingSnap.data()?.status === "deleting") return res.status(409).json({ success: false, error: "\u05D4\u05E2\u05E1\u05E7 \u05D1\u05EA\u05D4\u05DC\u05D9\u05DA \u05DE\u05D7\u05D9\u05E7\u05D4" });
    if (!existingSnap.exists) return res.status(404).json({ success: false, error: "Tenant not found" });
    const existing = existingSnap.data();
    const name = String(req.body?.name || "").trim();
    const phone = String(req.body?.phone || "").trim();
    if (!name || !phone) return res.status(400).json({ success: false, error: "Name and phone are required" });
    const customDomain = String(req.body?.customDomain || "").trim().toLowerCase();
    const tenantProfile = {
      name,
      appShortName: shortBusinessName(req.body?.appShortName ?? existing.appShortName),
      tagline: String(req.body?.tagline || "").trim(),
      ownerName: String(req.body?.ownerName || name).trim(),
      phone,
      email: String(req.body?.email || "").trim(),
      city: String(req.body?.city || "").trim(),
      address: String(req.body?.address || "").trim(),
      primaryColor: req.body?.primaryColor || existing.primaryColor || "#7c3aed",
      secondaryColor: req.body?.secondaryColor || existing.secondaryColor || "#c4b5fd",
      adminIcon: req.body?.adminIcon === null ? null : isBusinessAdminIconId(req.body?.adminIcon) ? req.body.adminIcon : "",
      customDomain,
      coverImage: String(req.body?.coverImage || "").trim(),
      plan: req.body?.plan || existing.plan || "pro",
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const tenantConfig = {
      services: Array.isArray(req.body?.services) ? req.body.services.filter((x) => String(x?.name || "").trim()) : [],
      scheduleSettings: req.body?.scheduleSettings || {},
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await saveTenant(tenantId, tenantProfile, tenantConfig, false);
    return res.json({
      success: true,
      tenantId,
      tenant: { id: tenantId, ...existing, ...tenantProfile },
      config: tenantConfig,
      testUrl: customDomain ? "https://" + customDomain + "/" : `/?tenant=${tenantId}`,
      adminUrl: customDomain ? "https://" + customDomain + "/admin" : `/admin?tenant=${tenantId}`
    });
  } catch (err) {
    console.error("[Super Admin API] Error updating tenant:", err);
    return res.status(err?.message === "BUSINESS_ADMIN_ICON_TAKEN" ? 409 : 500).json({ success: false, error: err?.message === "BUSINESS_ADMIN_ICON_TAKEN" ? "\u05D4\u05D0\u05D9\u05D9\u05E7\u05D5\u05DF \u05DB\u05D1\u05E8 \u05D4\u05D5\u05E7\u05E6\u05D4 \u05DC\u05E2\u05E1\u05E7 \u05D0\u05D7\u05E8. \u05D9\u05E9 \u05DC\u05D1\u05D7\u05D5\u05E8 \u05D0\u05D9\u05D9\u05E7\u05D5\u05DF \u05D0\u05D7\u05E8." : err?.message === "BUSINESS_ADMIN_ICONS_EXHAUSTED" ? "\u05DB\u05DC \u05E9\u05D9\u05DC\u05D5\u05D1\u05D9 \u05D4\u05D0\u05D9\u05D9\u05E7\u05D5\u05E0\u05D9\u05DD \u05D1\u05E9\u05D9\u05DE\u05D5\u05E9. \u05D9\u05E9 \u05DC\u05D4\u05D5\u05E1\u05D9\u05E3 \u05D0\u05E4\u05E9\u05E8\u05D5\u05D9\u05D5\u05EA \u05E0\u05D5\u05E1\u05E4\u05D5\u05EA." : err?.message });
  }
});
app.post("/api/super-admin/tenants/:tenantId/owner-account", requireSuperAdmin, async (req, res) => {
  try {
    const tenantId = String(req.params.tenantId || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const displayName = String(req.body?.displayName || "").trim();
    if (!tenantId || !email) return res.status(400).json({ success: false, error: "\u05D7\u05D5\u05D1\u05D4 \u05DC\u05D4\u05D6\u05D9\u05DF \u05E2\u05E1\u05E7 \u05D5\u05D0\u05D9\u05DE\u05D9\u05D9\u05DC" });
    if (password.length < 6) return res.status(400).json({ success: false, error: "\u05D4\u05E1\u05D9\u05E1\u05DE\u05D4 \u05D4\u05D6\u05DE\u05E0\u05D9\u05EA \u05D7\u05D9\u05D9\u05D1\u05EA \u05DC\u05D4\u05DB\u05D9\u05DC \u05DC\u05E4\u05D7\u05D5\u05EA 6 \u05EA\u05D5\u05D5\u05D9\u05DD" });
    const tenantSnap = await getDoc(getTenantDoc(tenantId));
    if (!tenantSnap.exists) return res.status(404).json({ success: false, error: "\u05D4\u05E2\u05E1\u05E7 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0" });
    if (["deleted", "deleting"].includes(tenantSnap.data()?.status)) return res.status(409).json({ success: false, error: "Tenant is deleted" });
    if (tenantSnap.data()?.ownerAuthEmail && tenantSnap.data()?.ownerAuthEmail !== email) return res.status(409).json({ success: false, error: "Use the existing owner email; reassignment requires an explicit migration" });
    let user;
    try {
      user = await (0, import_auth.getAuth)().getUserByEmail(email);
    } catch (err) {
      if (err.code !== "auth/user-not-found") throw err;
      user = await (0, import_auth.getAuth)().createUser({ email, password, displayName: displayName || void 0, emailVerified: false });
    }
    if (user.customClaims?.role === "super_admin" || getSuperAdminEmails().includes(email) || user.customClaims?.tenantId && user.customClaims.tenantId !== tenantId || tenantSnap.data()?.ownerAuthUid && tenantSnap.data()?.ownerAuthUid !== user.uid) return res.status(409).json({ success: false, error: "Account is already assigned; owner reassignment requires an explicit migration" });
    await db.runTransaction(async (tx) => {
      const ownerRef = doc(db, "adminUsers", user.uid), tenantRef = getTenantDoc(tenantId);
      const [binding, current] = await Promise.all([tx.get(ownerRef), tx.get(tenantRef)]);
      if (binding.exists && binding.data()?.tenantId !== tenantId || current.data()?.ownerAuthUid && current.data()?.ownerAuthUid !== user.uid) throw new Error("Account/tenant assignment conflict");
      tx.set(ownerRef, { uid: user.uid, email, role: "business_admin", tenantId, disabled: true }, { merge: true });
      tx.update(tenantRef, { ownerAuthUid: user.uid, ownerAuthEmail: email });
    });
    if (user.email === email) {
      await (0, import_auth.getAuth)().updateUser(user.uid, { password, displayName: displayName || user.displayName || void 0, disabled: false });
    }
    await (0, import_auth.getAuth)().setCustomUserClaims(user.uid, { ...user.customClaims, role: "business_admin", tenantId });
    await (0, import_auth.getAuth)().revokeRefreshTokens(user.uid);
    await setDoc(doc(db, "adminUsers", user.uid), {
      uid: user.uid,
      email,
      displayName,
      role: "business_admin",
      tenantId,
      disabled: false,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    }, { merge: true });
    await setDoc(getTenantDoc(tenantId), { ownerAuthUid: user.uid, ownerAuthEmail: email, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, { merge: true });
    invalidateTenantCaches(tenantId);
    return res.json({ success: true, account: { uid: user.uid, email, role: "business_admin", tenantId } });
  } catch (err) {
    console.error("[Owner account]", err);
    return res.status(500).json({ success: false, error: err?.message || "\u05E9\u05D2\u05D9\u05D0\u05D4 \u05D1\u05D9\u05E6\u05D9\u05E8\u05EA \u05D7\u05E9\u05D1\u05D5\u05DF \u05D1\u05E2\u05DC \u05D4\u05E2\u05E1\u05E7" });
  }
});
app.post("/api/super-admin/tenants/:tenantId/owner-account/disable", requireSuperAdmin, async (req, res) => {
  try {
    const tenantId = String(req.params.tenantId || "").trim();
    const tenantSnap = await getDoc(getTenantDoc(tenantId));
    const uid = String(tenantSnap.data()?.ownerAuthUid || "");
    if (!uid) return res.status(404).json({ success: false, error: "\u05DC\u05D0 \u05D4\u05D5\u05D2\u05D3\u05E8 \u05D7\u05E9\u05D1\u05D5\u05DF \u05D1\u05E2\u05DC\u05D9\u05DD \u05DC\u05E2\u05E1\u05E7" });
    const disabled = req.body?.disabled !== false;
    await (0, import_auth.getAuth)().updateUser(uid, { disabled });
    if (disabled) await (0, import_auth.getAuth)().revokeRefreshTokens(uid);
    await setDoc(doc(db, "adminUsers", uid), { disabled, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, { merge: true });
    return res.json({ success: true, disabled });
  } catch (err) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});
app.delete("/api/super-admin/tenants/:tenantId", requireSuperAdmin, async (req, res) => {
  const tenantId = req.params.tenantId;
  try {
    await recentPasswordAuth(req);
    if (req.body?.confirmation !== tenantId || req.body?.downloadConfirmed !== true) throw new Error("\u05E0\u05D3\u05E8\u05E9 \u05DC\u05D0\u05E9\u05E8 \u05E9\u05DE\u05D9\u05E8\u05EA \u05D2\u05D9\u05D1\u05D5\u05D9 \u05D5\u05DC\u05D4\u05E7\u05DC\u05D9\u05D3 \u05D0\u05EA \u05DE\u05D6\u05D4\u05D4 \u05D4\u05E2\u05E1\u05E7");
    const ref = getTenantDoc(tenantId), tenant = await ref.get();
    if (!tenant.exists) return res.status(404).json({ success: false, error: "\u05D4\u05E2\u05E1\u05E7 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0" });
    await db.runTransaction(async (tx) => {
      const current = await tx.get(ref);
      if (current.data()?.dataCleanupPending) throw new Error("\u05D9\u05E9 \u05DC\u05D4\u05E9\u05DC\u05D9\u05DD \u05D0\u05EA \u05E0\u05D9\u05E7\u05D5\u05D9 \u05D4\u05D9\u05D5\u05DE\u05DF \u05D5\u05D4\u05DC\u05E7\u05D5\u05D7\u05D5\u05EA \u05DC\u05E4\u05E0\u05D9 \u05DE\u05D7\u05D9\u05E7\u05EA \u05D4\u05E2\u05E1\u05E7");
      if (current.data()?.status === "deleting") return;
      const exportId = String(req.body?.exportId || "");
      if (!validId(exportId)) throw new Error("\u05D9\u05E9 \u05DC\u05D4\u05D5\u05E8\u05D9\u05D3 \u05D2\u05D9\u05D1\u05D5\u05D9 \u05E7\u05D5\u05D3\u05DD");
      const exported = await tx.get(ref.collection("lifecycle_exports").doc(exportId));
      if (current.data()?.status !== "suspended" || exported.data()?.uid !== req.adminPayload.uid || exported.data()?.stateUpdatedAt !== (current.data()?.updatedAt || null) || !exported.exists || !Number.isFinite(exported.data()?.createdAt) || exported.data().createdAt < Number(current.data()?.suspendedAt || 0) || exported.data().createdAt < Date.now() - 24 * 60 * 6e4) throw new Error("\u05D9\u05E9 \u05DC\u05D4\u05E9\u05D1\u05D9\u05EA \u05D0\u05EA \u05D4\u05E2\u05E1\u05E7 \u05D5\u05DC\u05D4\u05D5\u05E8\u05D9\u05D3 \u05D2\u05D9\u05D1\u05D5\u05D9 \u05DC\u05E4\u05E0\u05D9 \u05D4\u05DE\u05D7\u05D9\u05E7\u05D4");
      tx.update(ref, { status: "deleting" });
    });
    invalidateTenantCaches(tenantId);
    if (tenantId === PRIMARY_TENANT_ID) await doc(db, "system_migrations", PRIMARY_MIGRATION_MARKER_ID).set({ permanentlyDeleted: true }, { merge: true });
    const uid = tenant.data()?.ownerAuthUid;
    if (uid) {
      try {
        const user = await (0, import_auth.getAuth)().getUser(uid), binding = await doc(db, "adminUsers", uid).get();
        if (!getSuperAdminEmails().includes(String(user.email || "").toLowerCase()) && binding.data()?.tenantId === tenantId) {
          await (0, import_auth.getAuth)().deleteUser(uid);
          await db.recursiveDelete(binding.ref);
        }
      } catch (err) {
        if (err.code !== "auth/user-not-found") throw err;
        const binding = await doc(db, "adminUsers", uid).get();
        if (binding.data()?.tenantId === tenantId) await binding.ref.delete();
      }
    }
    for (const name of [SCHEDULE_COLLECTION, DELIVERY_JOBS, "domains", "sms_logs", "reminder_locks", "super_admin_data_wipe_exports", "adminUsers", "tenantAdminIcons"]) {
      const rows = await collection(db, name).where("tenantId", "==", tenantId).get();
      for (const d of rows.docs) await db.recursiveDelete(d.ref);
    }
    for (const d of await legacyBusinessRows(tenantId)) {
      await db.recursiveDelete(d.ref);
      await doc(db, "migration_receipts", hash(d.ref.path)).delete();
    }
    if (tenantId === PRIMARY_TENANT_ID) await doc(db, "migration_receipts", "alex_sms_settings").delete();
    await writePrivacyAudit(privacyAuditEntry({ type: "tenant_deleted", tenantId, actorUid: req.adminPayload.uid, actorRole: "super_admin", mode: req.privacyAccess?.mode || null }));
    await db.recursiveDelete(ref);
    invalidateTenantCaches(tenantId);
    domainTenantCache.clear();
    res.json({ success: true });
  } catch (err) {
    invalidateTenantCaches(tenantId);
    res.status(400).json({ success: false, error: err.message || "\u05D4\u05DE\u05D7\u05D9\u05E7\u05D4 \u05E0\u05DB\u05E9\u05DC\u05D4; \u05E0\u05D9\u05EA\u05DF \u05DC\u05E0\u05E1\u05D5\u05EA \u05E9\u05D5\u05D1" });
  }
});
app.get("/api/admin/tenant-data", requireAdmin, async (req, res) => {
  try {
    const tenantId = req.query.tenant || req.tenantId || "alex_beauty";
    const isDev = process.env.NODE_ENV !== "production";
    let tenantAppointments = [];
    try {
      tenantAppointments = await cachedAppointmentRows(tenantId, true);
    } catch (err) {
      throw err;
    }
    return res.json({
      success: true,
      tenantId,
      appointments: tenantAppointments,
      serverTime: getIsraelTime().timeStr,
      isDev
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});
app.post("/api/whatsapp/sync-appointments", requireAdmin, (_req, res) => res.json({ success: true, message: "Server reads confirmed appointments from Firestore" }));
app.post("/api/register-webhook", registerCustomer);
app.get("/api/health", (_req, res) => res.json({ success: true, service: "alex-multi-tenant", version: APP_VERSION }));
app.use("/api", (_req, res) => res.status(404).json({ success: false, error: "API route not found" }));
app.use((err, _req, res, _next) => {
  const quotaExceeded = noteFirestoreQuota(err, "API request");
  console.error("[API]", err?.message || err);
  if (quotaExceeded) return res.status(503).json({ success: false, error: "\u05DE\u05DB\u05E1\u05EA Firestore \u05D4\u05D9\u05D5\u05DE\u05D9\u05EA \u05E0\u05D5\u05E6\u05DC\u05D4 \u05D6\u05DE\u05E0\u05D9\u05EA. \u05D4\u05E9\u05D9\u05E8\u05D5\u05EA \u05D9\u05D9\u05E9\u05D0\u05E8 \u05E4\u05E2\u05D9\u05DC \u05D5\u05D9\u05D7\u05D6\u05D5\u05E8 \u05DC\u05E0\u05EA\u05D5\u05E0\u05D9\u05DD \u05DC\u05D0\u05D7\u05E8 \u05D0\u05D9\u05E4\u05D5\u05E1 \u05D4\u05DE\u05DB\u05E1\u05D4." });
  res.status(err.status || 500).json({ success: false, error: err.status === 423 ? "\u05D4\u05E2\u05E1\u05E7 \u05DE\u05D5\u05E9\u05D1\u05EA \u05D6\u05DE\u05E0\u05D9\u05EA. \u05E0\u05D9\u05EA\u05DF \u05DC\u05D4\u05E4\u05E2\u05D9\u05DC\u05D5 \u05DE\u05D7\u05D3\u05E9 \u05D1\u05E1\u05D5\u05E4\u05E8 \u05D0\u05D3\u05DE\u05D9\u05DF." : "\u05D4\u05E4\u05E2\u05D5\u05DC\u05D4 \u05E0\u05DB\u05E9\u05DC\u05D4. \u05D9\u05E9 \u05DC\u05E0\u05E1\u05D5\u05EA \u05E9\u05D5\u05D1 \u05D0\u05D5 \u05DC\u05E4\u05E0\u05D5\u05EA \u05DC\u05DE\u05E0\u05D4\u05DC\u05EA." });
});
var bootstrapRetryTimer = null;
async function runBootstrapMaintenance() {
  try {
    const result = await ensurePrimaryTenant();
    console.log(`[Tenant Bootstrap] \u2705 ${PRIMARY_TENANT_ID} migration=${result.skipped ? "already-complete" : "completed"}`);
  } catch (bootstrapErr) {
    const quotaExceeded = noteFirestoreQuota(bootstrapErr, "Tenant Bootstrap");
    if (quotaExceeded) {
      console.warn("[Tenant Bootstrap] \u26A0\uFE0F deferred because Firestore daily quota is exhausted. HTTP server remains online; retry scheduled.");
      if (!bootstrapRetryTimer) {
        bootstrapRetryTimer = setTimeout(() => {
          bootstrapRetryTimer = null;
          void runBootstrapMaintenance();
        }, Math.max(FIRESTORE_QUOTA_BACKOFF_MS, 30 * 6e4));
        bootstrapRetryTimer?.unref?.();
      }
      return;
    }
    console.error("[Tenant Bootstrap] \u274C maintenance failed (server kept online):", bootstrapErr?.message || bootstrapErr);
  }
}
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      const candidatePaths = [
        import_path.default.join(distPath, "index.html"),
        import_path.default.join(__dirname, "index.html"),
        import_path.default.join(__dirname, "dist", "index.html"),
        import_path.default.join(process.cwd(), "index.html")
      ];
      for (const p of candidatePaths) {
        if (import_fs.default.existsSync(p)) return res.sendFile(p);
      }
      return res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Alex Beauty Server v${APP_VERSION} running on http://0.0.0.0:${PORT} [Israel Time: ${getIsraelTime().timeStr}]`);
    const timer = setTimeout(() => void runBootstrapMaintenance(), 1e3);
    timer.unref?.();
    if (String(process.env.CRON_SECRET || "").trim().length >= 24) {
      console.log("[Cron] \u2705 secure heartbeat endpoint enabled at /api/cron/heartbeat");
    } else {
      console.warn("[Cron] \u26A0\uFE0F CRON_SECRET missing/too short; /api/cron/heartbeat will return 503");
    }
    if (process.env.SMS_SCHEDULER_ENABLED !== "false") void initSmsEngine();
  });
}
if (process.env.NODE_ENV !== "test") startServer().catch((err) => {
  console.error("[Startup]", err?.message || err);
  process.exitCode = 1;
});
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  app,
  checkAndDispatchDueReminders,
  checkPendingSmsDeliveries,
  db,
  ensurePrimaryTenant,
  getTenantAppointmentDoc,
  getTenantAppointmentsRef,
  getTenantDoc,
  getTenantSettingsDoc,
  sendRemindersForDate
});
//# sourceMappingURL=server.cjs.map
