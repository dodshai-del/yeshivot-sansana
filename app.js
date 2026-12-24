import { createStore, isDemo, INC, UNION } from './store.js?v=1798099162';
import { ADMIN_EMAIL_SHA256, MAPS_API_KEY, MAPS_MONTHLY_LIMIT, MAPS_ALERT_AT } from './firebase-config.js?v=1798099162';
import { validateShared } from './moderation.js?v=1798099162';
import { hebrewToIso, isoToHebrew } from './hebdate.js?v=1798099162';
import { SEED_YESHIVOT, SEED_EVENTS, NATIONAL_TIMELINE, NATIONAL_SOURCE, SANSANA, VERIFIED_AT, EXPANDED_AT, EXCLUDED } from './seed.js?v=1798099162';

// ================= אוצר מילים לבחירה (כל מה שמשותף נערך מתוך בחירה) =================
const V = {
  region: ['ירושלים והסביבה', 'גוש עציון', 'הר חברון', 'גוש דן', 'אזור מודיעין', 'רחובות והשפלה', 'אשדוד והסביבה', 'אשקלון וקריית מלאכי', 'לכיש', 'מערב הנגב', 'באר שבע והנגב', 'אילת', 'אחר'],
  network: ['בני עקיבא', 'צביה (נעם-צביה)', 'אמי"ת', 'אור תורה סטון', 'ללא רשת', 'אחר'],
  dorm: ['מלאה', 'חלקית', 'מלאה/חלקית'],
  grades: ['ז–יב', 'ט–יב', 'ט–יג', 'אחר'],
  classesPerGrade: ['כיתה אחת', '2 כיתות', '3 כיתות', '4 כיתות ומעלה'],
  bagrutLevel: ['בגרות מוגברת (מעל 30 יח"ל)', 'בגרות מלאה', 'בגרות בסיסית', 'בגרות מינימלית'],
  regStatus: ['טרם נפתחה', 'פתוחה', 'נסגרה'],
  style: ['תורנית (דגש קודש)', 'תיכונית קלאסית', 'מדעית-טכנולוגית', 'חקלאית/סביבתית', 'למחוננים', 'צבאית', 'ימית'],
  tracks: ['פיזיקה', 'ביולוגיה', 'כימיה', 'מדעי המחשב', 'סייבר', 'הנדסת תוכנה', 'רובוטיקה', 'חשמל ואלקטרוניקה', 'טכנולוגיה', 'ארץ ישראל', 'היסטוריה', 'מחשבת ישראל', 'ספרות', 'תקשורת', 'כלכלה וניהול', 'משפטים', 'רפואה', 'ערבית', 'ארכיאולוגיה', 'חקלאות', 'אקולוגיה/סביבה', 'ימאות', 'אמנות', 'מוזיקה', 'קולנוע', 'מגמה צבאית', 'גמרא מוגבר', 'תנ"ך מוגבר'],
  tags: ['דגש על גמרא', 'טיולים ושטח', 'התנדבות', 'יחס אישי', 'כיתה קטנה/מקדמת', 'ליווי רגשי', 'מצוינות', 'מחוננים', 'ספורט וכושר', 'אמנויות ומוזיקה', 'קליטת עולים', 'הסעות', 'מוסד קטן ומשפחתי', 'צמודה לישיבת הסדר', 'אווירה חסידית', 'ישיבה אזורית', 'ישיבה חדשה'],
  admission: ['מבחן גמרא', 'מבחן ידע כללי', 'ראיון אישי', 'יום מיון/היכרות', 'שבת היכרות', 'תעודות ז–ח'],
  eventType: ['יום חשיפה', 'שבת חשיפה', 'ערב הורים', 'מפגש זום', 'מבחן / יום מיון', 'ראיון', 'מועד אחרון', 'אחר'],
  audience: ['תלמידים', 'הורים', 'תלמידים והורים'],
  noteKind: ['סיכום ביקור', 'רשמים', 'הערה', 'שאלה לבדיקה'],
};
const REG_CLASS = { 'טרם נפתחה': 'warn', 'פתוחה': 'ok', 'נסגרה': 'bad' };
const DORM_COLOR = { 'מלאה': '#0f4c5c', 'חלקית': '#e36414', 'מלאה/חלקית': '#6a4c93' };
const HE_MONTHS = ['ינו׳', 'פבר׳', 'מרץ', 'אפר׳', 'מאי', 'יוני', 'יולי', 'אוג׳', 'ספט׳', 'אוק׳', 'נוב׳', 'דצמ׳'];
const DEFAULT_HOME = { name: 'סנסנה', lat: SANSANA.lat, lng: SANSANA.lng, isDefault: true };

// ================= מצב =================
const S = {
  store: null, user: null, me: null, hh: null, hhId: null, ready: false, blocked: false,
  yeshivot: [], events: [], log: [], notes: [], all: { users: [], households: [], blocked: [], feedback: [] }, isAdminFlag: false,
  tab: 'list', openId: null, editMode: false, editNoteId: null, showRemoved: false, modal: null,
  f: { q: '', dorm: '', region: '', maxCar: '', sort: 'car', mark: '', style: '' },
  unsub: [], map: null, timesBusy: false,
};
const $app = document.getElementById('app');

// ================= עזרים =================
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtMin = (m) => { if (m == null || m === '' || isNaN(m)) return '—'; m = Math.round(+m); if (m < 60) return `${m} דק׳`; const h = Math.floor(m / 60), r = m % 60; return r ? `${h}:${String(r).padStart(2, '0')} ש׳` : `${h} ש׳`; };
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }; // תאריך מקומי (לא UTC)
const fmtDate = (d) => { if (!d) return ''; const mm = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d)); return mm ? `${+mm[3]}.${+mm[2]}.${mm[1].slice(2)}` : ''; };
const fmtTs = (ts) => { if (!ts) return ''; const d = new Date(ts); return isNaN(d) ? '' : d.toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' }); };
const daysUntil = (d) => Math.ceil((new Date(d + 'T00:00:00') - new Date(todayStr() + 'T00:00:00')) / 86400000);
const dayName = (d) => ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'שבת'][new Date(d + 'T12:00:00').getDay()];
const telHref = (p) => 'tel:' + String(p).replace(/[^\d+]/g, '');
const safeUrl = (u) => { if (!u) return ''; const x = /^https?:\/\//i.test(u) ? u : 'https://' + u; return /^https?:\/\/[^\s<>"]+$/i.test(x) ? x : ''; };
const isAdmin = () => !!S.isAdminFlag;
const logName = () => (isAdmin() ? 'מנהל המערכת' : userName());
async function sha256(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
const userName = () => S.user?.displayName || S.user?.email || '';
const yName = (id) => S.yeshivot.find((y) => y.id === id)?.name || '';
const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
function ask(message, { okText = 'אישור', danger = false, noText = 'ביטול' } = {}) {
  return new Promise((resolve) => {
    const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.style.zIndex = 120;
    bg.innerHTML = `<div class="modal" style="max-width:420px"><div style="margin-bottom:12px;white-space:pre-wrap">${esc(message)}</div>
      <div class="actions"><button class="btn ${danger ? 'danger' : 'pri'}" data-k="ok">${esc(okText)}</button><button class="btn" data-k="no">${esc(noText)}</button></div></div>`;
    bg.addEventListener('click', (e) => { e.stopPropagation(); const k = e.target.closest('[data-k]')?.dataset.k; if (k === 'ok') { bg.remove(); resolve(true); } else if (k === 'no' || e.target === bg) { bg.remove(); resolve(false); } });
    document.body.appendChild(bg);
  });
}
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); }

// ---- יומן ----
function addHour(t) { const [h, m] = t.split(':').map(Number); return `${String(Math.min(h + 1, 23)).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
function gcalUrl({ title, date, endDate, startTime, endTime, details, location }) {
  const d = (s) => s.replace(/-/g, '');
  let dates;
  if (startTime) dates = `${d(date)}T${startTime.replace(':', '')}00/${d(endDate || date)}T${(endTime || addHour(startTime)).replace(':', '')}00`;
  else { const e = new Date((endDate || date) + 'T12:00:00'); e.setDate(e.getDate() + 1); dates = `${d(date)}/${e.toISOString().slice(0, 10).replace(/-/g, '')}`; }
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title, dates, ctz: 'Asia/Jerusalem', details: details || '', location: location || '' });
}
function icsDownload({ title, date, endDate, startTime, endTime, details, location }) {
  const d = (s) => s.replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  let dt;
  if (startTime) dt = `DTSTART;TZID=Asia/Jerusalem:${d(date)}T${startTime.replace(':', '')}00\nDTEND;TZID=Asia/Jerusalem:${d(endDate || date)}T${(endTime || addHour(startTime)).replace(':', '')}00`;
  else { const e = new Date((endDate || date) + 'T12:00:00'); e.setDate(e.getDate() + 1); dt = `DTSTART;VALUE=DATE:${d(date)}\nDTEND;VALUE=DATE:${e.toISOString().slice(0, 10).replace(/-/g, '')}`; }
  const c = (s) => String(s || '').replace(/\n/g, '\\n').replace(/,/g, '\\,');
  const ics = `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//yeshivot//HE\nBEGIN:VEVENT\nUID:${Date.now()}@yeshivot\nDTSTAMP:${stamp}\n${dt}\nSUMMARY:${c(title)}\nDESCRIPTION:${c(details)}\nLOCATION:${c(location)}\nBEGIN:VALARM\nTRIGGER:-P1D\nACTION:DISPLAY\nDESCRIPTION:תזכורת\nEND:VALARM\nEND:VEVENT\nEND:VCALENDAR`;
  download('event.ics', ics.replace(/\n/g, '\r\n'), 'text/calendar');
}
const calButtons = (ev) => `<a class="btn sm" target="_blank" rel="noopener" href="${esc(gcalUrl(ev))}">📅 ליומן גוגל</a><button class="btn sm ghost" data-act="ics" data-ev='${esc(JSON.stringify(ev))}'>⬇️ ICS</button>`;

// ================= משק בית: מגורים, סימונים, הסרות =================
const home = () => { const h = S.hh?.home; return h && num(h.lat) != null && num(h.lng) != null ? { ...h, name: str(h.name, 80) || 'הבית', lat: +h.lat, lng: +h.lng } : DEFAULT_HOME; };
const isSansanaHome = () => { const h = home(); return h.isDefault || (Math.abs(h.lat - SANSANA.lat) < 0.01 && Math.abs(h.lng - SANSANA.lng) < 0.01); };
const homeKey = () => `${home().lat.toFixed(4)},${home().lng.toFixed(4)}`;
const isRemoved = (y) => !!S.hh?.removed?.[y.id];
const isRemovedId = (id) => !!S.hh?.removed?.[id];
const mark = (y, k) => !!S.hh?.marks?.[y.id]?.[k];
function travel(y) {
  if (isSansanaHome()) return { car: y.carMin, transit: y.transitMin, basis: y.travelBasis || (y.carMin != null ? 'יציאה ביום חול אחה"צ' : '') };
  const t = S.hh?.homeTimes?.key === homeKey() ? S.hh.homeTimes.times?.[y.id] : null;
  return { car: t ?? null, transit: null, basis: 'הערכת רכב ללא עומסים (OSRM)', estimated: true };
}
async function osrmCar(from, list) {
  const out = {};
  for (let i = 0; i < list.length; i += 80) {
    const chunk = list.slice(i, i + 80);
    const coords = [[from.lng, from.lat], ...chunk.map((y) => [y.lng, y.lat])].map((c) => c.join(',')).join(';');
    const r = await fetch(`https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=duration`);
    const j = await r.json();
    if (j.code !== 'Ok') throw new Error(j.code);
    chunk.forEach((y, k) => { const s = j.durations[0][k + 1]; if (s != null) out[y.id] = Math.round((s / 60) * 1.1); });
  }
  return out;
}
async function ensureHomeTimes(force = false) {
  if (isSansanaHome() || S.timesBusy || !S.hhId) return;
  const have = S.hh?.homeTimes?.key === homeKey() ? S.hh.homeTimes.times || {} : {};
  const missing = S.yeshivot.filter((y) => y.lat != null && have[y.id] == null);
  if (!missing.length && !force) return;
  S.timesBusy = true;
  try {
    const add = await osrmCar(home(), force ? S.yeshivot.filter((y) => y.lat != null) : missing);
    await S.store.update(`households/${S.hhId}`, { homeTimes: { key: homeKey(), times: { ...(force ? {} : have), ...add }, at: S.store.now() } });
  } catch (e) { console.warn('osrm', e); toast('לא הצלחתי לחשב זמני נסיעה כרגע'); }
  S.timesBusy = false;
}

// ================= ניקוי נתונים נכנסים =================
// כל מה שמגיע ממסד הנתונים המשותף עובר נרמול: טיפוסים שגויים לא יפילו את התצוגה ולא יוזרקו לדף.
const str = (v, max = 400) => (typeof v === 'string' ? v.slice(0, max) : v == null ? '' : String(v).slice(0, max));
const num = (v) => (v === '' || v == null || isNaN(+v) ? null : +v);
const strArr = (v, max = 30) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, max).map((x) => x.slice(0, 120)) : []);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
function normY(y) {
  const o = { ...y };
  ['name', 'city', 'address', 'region', 'network', 'roshYeshiva', 'grades', 'dorm', 'email', 'website', 'regLink', 'hemedLink', 'regStatus', 'classesPerGrade', 'bagrutLevel', 'travelBasis', 'updatedBy', 'createdBy'].forEach((k) => { if (k in o) o[k] = str(o[k]); });
  ['features', 'bagrut', 'dormDetails', 'regNotes', 'admission', 'carNote'].forEach((k) => { if (k in o) o[k] = str(o[k], 3000); });
  ['phones', 'tracks', 'tags', 'style', 'admissionSteps', 'flags'].forEach((k) => { o[k] = strArr(o[k]); });
  ['lat', 'lng', 'carMin', 'transitMin', 'carFreeFlow'].forEach((k) => { o[k] = num(o[k]); });
  ['regOpen', 'regDeadline'].forEach((k) => { o[k] = ISO_DATE.test(o[k]) ? o[k] : ''; });
  o.name = o.name || '(ללא שם)';
  return o;
}
function normE(e) {
  if (!e || typeof e.yeshivaId !== 'string' || !ISO_DATE.test(e.date)) return null;
  const T = /^\d{2}:\d{2}$/;
  return { ...e, type: str(e.type, 40), audience: str(e.audience, 40), endDate: ISO_DATE.test(e.endDate) ? e.endDate : '', startTime: T.test(e.startTime) ? e.startTime : '', endTime: T.test(e.endTime) ? e.endTime : '', notes: str(e.notes, 600), link: str(e.link, 400), createdBy: str(e.createdBy, 80) };
}

// ================= כתיבה משותפת + יומן שינויים =================
async function sharedWrite(kind, path, data, summary, yeshivaId = '', before = null) {
  const meta = { updatedAt: S.store.now(), updatedBy: logName(), updatedByUid: S.user.uid };
  try {
    let id = null;
    if (kind === 'add') id = await S.store.add(path, { ...data, ...meta, createdAt: meta.updatedAt, createdBy: meta.updatedBy, createdByUid: S.user.uid });
    else if (kind === 'set') await S.store.set(path, { ...data, ...meta });
    else if (kind === 'update') await S.store.update(path, { ...data, ...meta });
    else if (kind === 'remove') await S.store.remove(path);
    if (summary) S.store.add('log', { at: meta.updatedAt, uid: S.user.uid, by: meta.updatedBy, action: kind, path, yeshivaId, summary, ...(before ? { before } : {}) }).catch(() => {});
    return id;
  } catch (e) { console.error(e); toast('שגיאה בשמירה: ' + (e.code || e.message)); throw e; }
}
const hhUpdate = (patch) => { if (!S.hhId || !S.hh) { toast('עוד רגע – הנתונים האישיים נטענים'); return Promise.resolve(); } return S.store.update(`households/${S.hhId}`, patch).catch((e) => { console.error(e); toast('שגיאה בשמירה'); }); };

// ================= אתחול וכניסה =================
// ================= טעינה בשלבים =================
// 1. שלד מיידי (או מסך כניסה) עוד לפני ש-Firebase נטען.
// 2. משתמש חוזר: מזהה משק הבית שמור במכשיר, ולכן הרשימה עולה מיד מהמטמון המקומי; האימות מול השרת רץ ברקע.
// 3. כניסה ראשונה במכשיר: רשימת הישיבות נטענת במקביל להקמת/איתור משק הבית, והנתונים האישיים מצטרפים כשהם מוכנים.
const pm = (k) => { (window.__perf = window.__perf || []).push([k, Math.round(performance.now())]); };
const lsGet = (k) => { try { return localStorage.getItem(`ysv:${k}`); } catch { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(`ysv:${k}`) : localStorage.setItem(`ysv:${k}`, v); } catch { /* אחסון חסום – ממשיכים בלי */ } };
const dropSubs = () => { S.unsub.forEach((f) => f && f()); S.unsub = []; S.ready = false; S.gotY = false; S.gotHH = false; };
function renderSkeleton() {
  $app.innerHTML = `<header class="top"><div style="font-size:22px">🏫</div><h1>ישיבות תשפ"ח</h1></header>
    <main><div class="sk" style="height:86px"></div><div class="sk" style="height:44px"></div>${'<div class="sk" style="height:132px"></div>'.repeat(4)}<div class="tiny muted" style="text-align:center;margin-top:8px">טוען את רשימת הישיבות…</div></main>`;
}
function showLoadError(e) {
  console.error(e); dropSubs();
  $app.innerHTML = `<div class="login"><div class="box"><h2>שגיאה בטעינה</h2><div class="muted small">לא הצלחנו להתחבר לשרת. בדקו את החיבור לאינטרנט ונסו שוב.</div><div class="tiny muted" dir="ltr">${esc(e?.code || e?.message || '')}</div><button class="gbtn" id="retry">ניסיון נוסף</button><button class="btn ghost sm" id="out" style="margin-top:8px">התנתקות</button></div></div>`;
  document.getElementById('retry').onclick = () => location.reload(); document.getElementById('out').onclick = () => S.store.signOut();
}
async function boot() {
  pm('boot');
  if (lsGet('seen')) renderSkeleton(); else renderLogin(true);
  S.store = await createStore();
  pm('store');
  S.store.onAuth(async (u) => {
    pm(u ? 'auth:user' : 'auth:none');
    dropSubs();
    S.user = u; S.me = null; S.hh = null; S.hhId = null; S.joinNotice = null; S.inviteBusy = false;
    if (!u) { lsSet('seen', null); return renderLogin(); }
    lsSet('seen', '1');
    try { await afterLogin(); } catch (e) { showLoadError(e); }
  });
}
async function afterLogin() {
  const u = S.user; const email = (u.email || '').toLowerCase();
  S.isAdminFlag = (await sha256(email)) === ADMIN_EMAIL_SHA256 || (isDemo && email === 'admin@demo.local');
  if (!document.getElementById('main')) renderSkeleton();
  const cached = lsGet(`hh:${u.uid}`);
  if (cached) {
    S.hhId = cached; S.waitHH = true;
    subscribeShared(); subscribePersonal();
    verifyUser(u, email).catch((e) => { console.warn('verify', e.code || e.message); if (!S.ready && S.user?.uid === u.uid && !S.hhId) showLoadError(e); }); // ברקע; במצב לא מקוון ממשיכים מהמטמון
    return;
  }
  await firstTimeOnDevice(u, email);
}
const blockedCheck = (email) => (isAdmin() ? Promise.resolve(null) : S.store.get(`blocked/${email}`).catch(() => null));
function touchUser(u, me) { S.store.update(`users/${u.uid}`, { lastSeen: S.store.now(), visits: INC(1), name: u.displayName || me.name || '', photo: u.photoURL || '' }).catch(() => {}); }
async function verifyUser(u, email) {
  const [bl, me] = await Promise.all([blockedCheck(email), S.store.get(`users/${u.uid}`)]);
  if (S.user?.uid !== u.uid) return;
  if (bl) { dropSubs(); return renderBlocked(); }
  if (!me?.householdId) { lsSet(`hh:${u.uid}`, null); dropSubs(); S.hh = null; S.hhId = null; renderSkeleton(); return firstTimeOnDevice(u, email); }
  if (me.householdId !== S.hhId) return switchHousehold(me.householdId);
  touchUser(u, me);
}
async function firstTimeOnDevice(u, email) {
  S.waitHH = false;
  subscribeShared(); // רשימת הישיבות לא תלויה במשק הבית – נטענת במקביל
  const now = S.store.now();
  const [bl, me0, inv] = await Promise.all([blockedCheck(email), S.store.get(`users/${u.uid}`), S.store.get(`invites/${email}`).catch(() => null)]);
  if (S.user?.uid !== u.uid) return;
  if (bl) { dropSubs(); return renderBlocked(); }
  let me = me0;
  if (!me) { await S.store.set(`users/${u.uid}`, { email, name: u.displayName || '', photo: u.photoURL || '', createdAt: now, lastSeen: now, visits: 1 }); me = { email }; }
  else touchUser(u, me);
  let hid = me.householdId;
  if (!hid) {
    // כניסה ראשונה: אם בן/בת הזוג כבר הזין את המייל הזה – מצרפים אוטומטית, בלי שאלות
    if (inv?.householdId) {
      try {
        await S.store.update(`households/${inv.householdId}`, { members: UNION(u.uid), memberInfo: { [u.uid]: { name: u.displayName || email, email } } });
        hid = inv.householdId;
        S.joinNotice = { name: str(inv.invitedByName, 60), email: str(inv.invitedByEmail, 80) };
        S.store.remove(`invites/${email}`).catch(() => {});
      } catch (e) { console.warn('auto-join', e); }
    }
    if (!hid) hid = await S.store.add('households', newHousehold(u, email, now));
    await S.store.update(`users/${u.uid}`, { householdId: hid });
  }
  if (S.user?.uid !== u.uid) return;
  lsSet(`hh:${u.uid}`, hid);
  S.hhId = hid;
  subscribePersonal();
}
const newHousehold = (u, email, now) => ({ members: [u.uid], memberInfo: { [u.uid]: { name: u.displayName || email, email } }, home: DEFAULT_HOME, marks: {}, removed: {}, notesCount: 0, notesByY: {}, invited: [], createdAt: now });
function switchHousehold(hid, msg) {
  if (S.user) lsSet(`hh:${S.user.uid}`, hid);
  if (!isDemo) return location.reload();
  dropSubs(); S.hh = null; S.notes = []; S.hhId = hid; S.waitHH = true; subscribeShared(); subscribePersonal(); if (msg) toast(msg);
}
// משתמש שכבר נכנס בעבר והוזמן ע"י בן/בת הזוג: בקשת סנכרון בלחיצה אחת (קופצת גם כשהאתר פתוח), ואז איחוד הנתונים של שניהם.
async function checkInvite(inv) {
  const u = S.user; const email = (u.email || '').toLowerCase();
  if (!inv?.householdId || S.inviteBusy) return;
  if (inv.householdId === S.hhId) { S.store.remove(`invites/${email}`).catch(() => {}); return; }
  S.inviteBusy = true;
  try {
    for (let i = 0; i < 40 && !S.ready; i++) await new Promise((r) => setTimeout(r, 250));
    if (S.user?.uid !== u.uid) return;
    const who = [str(inv.invitedByName, 60), str(inv.invitedByEmail, 80)].filter(Boolean).join(' · ') || 'הורה אחר';
    const ok = await ask(`בקשת סנכרון מבן/בת הזוג:\n${who}\n\nאחרי האישור תהיה לשניכם רשימה אישית אחת: הסימונים, ההסרות והרשמים של שניכם יתאחדו.`, { okText: 'סנכרון', noText: 'לא עכשיו' });
    if (!ok) { await S.store.remove(`invites/${email}`).catch(() => {}); return; }
    const old = S.hh || {}; const solo = (old.members || []).length <= 1; const myNotes = solo ? [...S.notes] : [];
    await S.store.update(`households/${inv.householdId}`, { members: UNION(u.uid), memberInfo: { [u.uid]: { name: u.displayName || email, email } } });
    await S.store.update(`users/${u.uid}`, { householdId: inv.householdId });
    await S.store.remove(`invites/${email}`).catch(() => {});
    if (solo) {
      // איחוד: סימונים חיוביים ורשמים של שניהם נשמרים; הסרה עוברת רק אם בן/בת הזוג לא סימן/ה את אותה ישיבה
      const target = (await S.store.get(`households/${inv.householdId}`).catch(() => null)) || {};
      const marks = {}; Object.entries(old.marks || {}).forEach(([yid, m]) => { const t = {}; if (m?.toCheck) t.toCheck = true; if (m?.checked) t.checked = true; if (Object.keys(t).length) marks[yid] = t; });
      const removed = {}; Object.entries(old.removed || {}).forEach(([yid, r]) => { const tm = target.marks?.[yid]; if (r && !target.removed?.[yid] && !tm?.toCheck && !tm?.checked && !marks[yid]) removed[yid] = { at: str(r.at, 40), by: str(r.by, 80) }; });
      const byY = {};
      for (const n of myNotes) { const { id: _id, ...rest } = n; await S.store.add(`households/${inv.householdId}/notes`, rest); byY[n.yeshivaId] = (byY[n.yeshivaId] || 0) + 1; }
      const patch = {}; if (Object.keys(marks).length) patch.marks = marks; if (Object.keys(removed).length) patch.removed = removed;
      if (myNotes.length) { patch.notesCount = INC(myNotes.length); patch.notesByY = Object.fromEntries(Object.entries(byY).map(([k, v]) => [k, INC(v)])); }
      if (Object.keys(patch).length) await S.store.update(`households/${inv.householdId}`, patch);
    }
    switchHousehold(inv.householdId, 'הרשימות סונכרנו');
  } finally { S.inviteBusy = false; }
}
async function leaveHousehold() {
  const u = S.user; const email = (u.email || '').toLowerCase(); const old = S.hhId; const hh = S.hh || {};
  if ((hh.members || []).length < 2) return;
  if (!(await ask('לצאת ממשק הבית המשותף?\nתקבלו רשימה אישית חדשה ונפרדת. הרשמים והסימונים שנאספו עד עכשיו יישארו אצל בן/בת הזוג.', { okText: 'יציאה', danger: true }))) return;
  const hid = await S.store.add('households', newHousehold(u, email, S.store.now()));
  await S.store.update(`users/${u.uid}`, { householdId: hid });
  await S.store.update(`households/${old}`, { members: (hh.members || []).filter((m) => m !== u.uid), memberInfo: { [u.uid]: null }, invited: arr(hh.invited).filter((e) => e !== email) });
  S.joinNotice = null;
  switchHousehold(hid, 'יצאת ממשק הבית');
}
// אירועים שנאספו אוטומטית מדפי הרישום של הישיבות (קובץ events-auto.json, מתעדכן כל 3 ימים)
async function loadAutoEvents() {
  try {
    const r = await fetch(`events-auto.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const j = await r.json();
    S.autoMeta = { scannedAt: j.scannedAt, scanned: j.scanned || [] };
    S.autoEvents = (j.events || []).map(normE).filter(Boolean).map((e, i) => ({ ...e, source: str(e.source, 400), id: `auto-${i}`, auto: true }));
    mergeEvents(); if (S.ready) scheduleRerender();
  } catch { /* הקובץ אינו חובה */ }
}
function scanLine(y) {
  const sc = S.autoMeta?.scanned?.find((x) => x.yeshivaId === y.id); if (!sc) return '';
  const when = S.autoMeta.scannedAt ? fmtDate(S.autoMeta.scannedAt.slice(0, 10)) : '';
  const txt = { ok: 'נסרק', 'no-dates': 'נבדק – לא פורסמו עדיין תאריכים', unreachable: 'אתר הישיבה לא היה זמין בסריקה האחרונה' }[sc.status] || 'נסרק';
  return `<div class="tiny muted" style="margin-top:8px;border-top:1px solid var(--line);padding-top:6px">🔄 ${txt}${sc.detail ? ` (${esc(sc.detail)})` : ''} · ${when} · <a href="${esc(safeUrl(sc.url) || '#')}" target="_blank" rel="noopener">לדף</a></div>`;
}
function mergeEvents() {
  const db = S.dbEvents || []; const auto = S.autoEvents || [];
  // אירוע שהורה כבר הזין (אותה ישיבה, תאריך וסוג) לא יוצג פעמיים
  const key = (e) => `${e.yeshivaId}|${e.date}|${e.type}`;
  const have = new Set(db.map(key));
  S.events = [...db, ...auto.filter((e) => !have.has(key(e)))];
}
function tryReady() {
  if (!S.ready && S.gotY && (S.gotHH || !S.waitHH)) { S.ready = true; pm('ready'); render(); if (S.yeshivot.length) ensureHomeTimes(); } else if (S.ready) scheduleRerender();
}
// נתונים משותפים: ישיבות, אירועים, יומן שינויים
function subscribeShared() {
  S.unsub.push(S.store.subscribe('yeshivot', (list) => { S.yeshivot = list.map(normY); S.gotY = true; tryReady(); }, () => { S.gotY = true; tryReady(); }));
  S.unsub.push(S.store.subscribe('log', (list) => { S.log = list.filter((l) => l && typeof l.at === 'string').map((l) => ({ ...l, by: str(l.by, 80), summary: str(l.summary, 300), yeshivaId: str(l.yeshivaId, 80), path: str(l.path, 120) })); tryReady(); }, () => {}));
  S.unsub.push(S.store.subscribe('events', (list) => { S.dbEvents = list.map(normE).filter(Boolean); mergeEvents(); tryReady(); }, () => {}));
  loadAutoEvents();
}
// נתונים אישיים של משק הבית (ולמנהל – נתוני הניהול)
function subscribePersonal() {
  S.unsub.push(S.store.subscribeDoc(`invites/${(S.user.email || '').toLowerCase()}`, (d) => { if (d?.householdId) checkInvite(d).catch((e) => console.warn('invite', e)); }, () => {}));
  S.unsub.push(S.store.subscribe(`households/${S.hhId}/notes`, (list) => { S.notes = list; tryReady(); }, () => {}));
  S.unsub.push(S.store.subscribeDoc(`households/${S.hhId}`, (d) => { const hk = S.hh?.home && homeKey(); S.hh = d; S.gotHH = true; tryReady(); if (S.ready && d && (hk !== homeKey() || !S.timesChecked)) { S.timesChecked = true; ensureHomeTimes(); } }, () => { S.gotHH = true; tryReady(); }));
  if (isAdmin()) {
    S.unsub.push(S.store.subscribe('users', (l) => { S.all.users = l; if (S.ready && S.tab === 'admin') scheduleRerender(); }));
    S.unsub.push(S.store.subscribe('households', (l) => { S.all.households = l; if (S.ready && S.tab === 'admin') scheduleRerender(); }));
    S.unsub.push(S.store.subscribe('blocked', (l) => { S.all.blocked = l; if (S.ready && S.tab === 'admin') scheduleRerender(); }));
    S.unsub.push(S.store.subscribeDoc(`stats/maps-${monthKey()}`, (d) => { S.mapsStat = d; if (S.ready && S.tab === 'admin') scheduleRerender(); }));
    S.unsub.push(S.store.subscribe('feedback', (l) => { S.all.feedback = l; if (S.ready) scheduleRerender(); }));
  }
}
function renderLogin(pending = false) {
  $app.innerHTML = `<div class="login"><div class="box">
    <div style="font-size:40px">🏫</div>
    <h2>ישיבות תיכוניות תשפ"ח</h2>
    <div class="muted">מעקב משותף להורים: ישיבות עם פנימייה, ימי חשיפה ורישום</div>
    <button class="gbtn" id="gsign" ${pending ? 'disabled style="opacity:.6"' : ''}><svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>כניסה עם חשבון Google</button>
    <div class="tiny muted" style="margin-top:14px">נכנסים עם חשבון הג'ימייל האישי. בן/בת זוג מצטרפים מתוך "משק הבית שלי".</div>
    ${/FBAN|FBAV|Instagram|Line\/|; wv\)/.test(navigator.userAgent) ? '<div class="tiny" style="margin-top:10px;background:var(--warn-soft);border-radius:10px;padding:8px">נראה שהקישור נפתח בתוך אפליקציה. Google לא מאפשרת כניסה משם – פתחו את הקישור בדפדפן (Chrome או Safari).</div>' : ''}
    ${isDemo ? '<div class="demo-flag" style="margin-top:12px;border-radius:10px">מצב הדגמה מקומי – הנתונים לא נשמרים</div>' : ''}
  </div></div>`;
  document.getElementById('gsign').onclick = async () => { try { await S.store.signIn(); } catch (e) { toast(e.code ? 'הכניסה נכשלה: ' + e.code : e.message); } };
}
function renderBlocked() {
  $app.innerHTML = `<div class="login"><div class="box"><div style="font-size:40px">🔒</div><h2>אין גישה</h2><div class="muted">הגישה של החשבון <b dir="ltr">${esc(S.user.email)}</b> הוגבלה ע"י מנהל המערכת.</div><button class="gbtn" id="out">התנתקות</button></div></div>`;
  document.getElementById('out').onclick = () => S.store.signOut();
}

// ================= מסגרת =================
const TABS = [['list', '📋', 'ישיבות'], ['map', '🗺️', 'מפה'], ['calendar', '📅', 'לוח זמנים'], ['home', '🏠', 'משק הבית שלי'], ['admin', '📊', 'ניהול']];
function render() {
  if (!S.ready) return;
  const initials = (userName() || '?').trim().slice(0, 1);
  $app.innerHTML = `
    ${isDemo ? '<div class="demo-flag">מצב הדגמה מקומי – הנתונים לא נשמרים (רענון מוחק הכול).</div>' : ''}
    <header class="top">
      <div style="font-size:22px">🏫</div>
      <h1>ישיבות תשפ"ח</h1>
      <button class="homechip" data-act="homeModal" title="מקום המגורים שממנו מחושבים זמני הנסיעה">📍 ${esc(home().name)} ▾</button>
      <button class="avatar" data-tab="home" title="${esc(S.user.email)}">${S.user.photoURL ? `<img src="${esc(S.user.photoURL)}" alt="" referrerpolicy="no-referrer">` : esc(initials)}</button>
    </header>
    <nav class="tabs">${TABS.filter(([k]) => k !== 'admin' || isAdmin()).map(([k, ic, t]) => `<button data-tab="${k}" class="${S.tab === k ? 'on' : ''}"><span class="ic">${ic}</span>${t}</button>`).join('')}</nav>
    <main id="main"></main>
    <div id="sheet"></div><div id="modal"></div>`;
  renderMain(); renderSheet(); renderModal();
}
function renderMain() {
  const m = document.getElementById('main'); if (!m) return;
  if (S.map) { S.map.remove(); S.map = null; }

  if (S.tab === 'list') m.innerHTML = viewList();
  else if (S.tab === 'map') { m.innerHTML = viewMap(); setTimeout(initMap, 0); }
  else if (S.tab === 'calendar') m.innerHTML = viewCalendar();
  else if (S.tab === 'home') m.innerHTML = viewHousehold();
  else if (S.tab === 'admin') m.innerHTML = isAdmin() ? viewAdmin() : '';
}
let rerenderTimer;
function scheduleRerender() {
  clearTimeout(rerenderTimer);
  rerenderTimer = setTimeout(() => {
    if (!document.getElementById('main')) return render();
    const ae = document.activeElement;
    const typing = ae && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName);
    const chip = document.querySelector('.homechip'); if (chip) chip.textContent = `📍 ${home().name} ▾`;
    if (S.tab !== 'map' && !(typing && ae.closest('main'))) renderMain();
    if (!(typing && ae.closest('.sheet')) && !S.editMode) { const sc = document.querySelector('.sheet')?.scrollTop; renderSheet(); const sh = document.querySelector('.sheet'); if (sh && sc) sh.scrollTop = sc; }
  }, 80);
}

// ================= רשימה =================
function nextEventFor(yid) { const t = todayStr(); return S.events.filter((e) => e.yeshivaId === yid && (e.endDate || e.date) >= t).sort((a, b) => a.date.localeCompare(b.date))[0]; }
const matchesQ = (y, q) => !q || `${y.name} ${y.city} ${y.region} ${arr(y.tracks).join(' ')} ${arr(y.tags).join(' ')} ${arr(y.style).join(' ')}`.includes(q);
// למפה: הישיבות שעוברות את הסינון + ישיבות שהוסרו מהרשימה האישית (יוצגו באפור)
function mapItems() {
  const q = S.f.q.trim();
  return [...S.yeshivot.filter((y) => isRemoved(y) && matchesQ(y, q)).map((y) => ({ y, removed: true })), ...filtered().map((y) => ({ y, removed: false }))].filter((x) => x.y.lat != null && x.y.lng != null);
}
const GRAY = '#b5babd';
function mapCountText() { const it = mapItems(); const a = it.filter((x) => !x.removed).length; const r = it.length - a; return `${a === 1 ? 'ישיבה אחת' : a + ' ישיבות'} במפה${r ? ` · ${r} שהסרתם (באפור)` : ''}${S.f.q.trim() ? ' · לפי החיפוש' : ''}`; }
function mapPopup(y, removed) { const tv = travel(y); return `<div dir="rtl" style="min-width:180px;font-family:Rubik,sans-serif"><b>${esc(y.name)}</b><div style="font-size:12px;color:#5f6f76">${esc(y.city)}</div>${removed ? '<div style="font-size:12px;color:#8a5a00;margin-top:2px">הוסרה מהרשימה שלכם</div>' : ''}<div style="margin:4px 0">🚗 ${fmtMin(tv.car)} · 🚌 ${fmtMin(tv.transit)}</div><button class="btn sm pri" style="margin-top:6px" data-open="${esc(y.id)}">לפרטים</button></div>`; }
function refreshMapMarkers(fit) {
  const c = document.getElementById('mapCount'); if (c) c.textContent = mapCountText();
  if (S.mapMode === 'google' && S.gmap) refreshGoogleMarkers(fit); else if (S.map) drawLeafletMarkers(fit);
}
function filtered() {
  const f = S.f; const q = f.q.trim();
  const list = S.yeshivot.filter((y) => {
    if (isRemoved(y)) return false;
    if (f.mark === 'toCheck' && !mark(y, 'toCheck')) return false;
    if (f.mark === 'checked' && !mark(y, 'checked')) return false;
    if (f.mark === 'none' && (mark(y, 'toCheck') || mark(y, 'checked'))) return false;
    if (!matchesQ(y, q)) return false;
    if (f.dorm === 'מלאה' && !String(y.dorm).includes('מלאה')) return false;
    if (f.dorm === 'חלקית' && !String(y.dorm).includes('חלקית')) return false;
    if (f.region && y.region !== f.region) return false;
    if (f.style && !arr(y.style).includes(f.style)) return false;
    if (f.maxCar) { const c = travel(y).car; if (c == null || c > +f.maxCar) return false; }
    return true;
  });
  const car = (y) => travel(y).car ?? 9999, tr = (y) => travel(y).transit ?? 9999;
  const by = { car: (a, b) => car(a) - car(b), transit: (a, b) => tr(a) - tr(b), name: (a, b) => a.name.localeCompare(b.name, 'he'), event: (a, b) => (nextEventFor(a.id)?.date || '9999').localeCompare(nextEventFor(b.id)?.date || '9999'), updated: (a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '') };
  const base = by[f.sort] || by.car;
  return list.sort((a, b) => (mark(b, 'toCheck') - mark(a, 'toCheck')) || base(a, b));
}
function nationalBanner() {
  const t = todayStr(); const nx = NATIONAL_TIMELINE.find((n) => n.date >= t); if (!nx) return '';
  const d = daysUntil(nx.date);
  const up = S.events.filter((e) => !isRemovedId(e.yeshivaId) && (e.endDate || e.date) >= t).sort((a, b) => a.date.localeCompare(b.date) || (a.startTime || '').localeCompare(b.startTime || '')).slice(0, 12);
  const yn = (id) => { const y = S.yeshivot.find((x) => x.id === id); return y ? y.name.replace(/^ישיבת\s+|^ישיבה תיכונית\s+|^ישיבה לצעירים\s+/, '').replace(/^בני עקיבא\s+/, 'בנ״ע ') : ''; };
  const chip = (e) => { const dd = daysUntil(e.date); return `<button class="upc" data-open="${esc(e.yeshivaId)}"><div class="ud">${dd <= 0 ? 'היום' : dd === 1 ? 'מחר' : `${fmtDate(e.date).slice(0, -3)}`}<span> · ${dayName(e.date)}${e.startTime ? ' ' + esc(e.startTime) : ''}</span></div><div class="ut">${esc(e.type)}</div><div class="uy">${esc(yn(e.yeshivaId))}</div></button>`; };
  return `<div class="banner col"><div class="row" style="gap:12px;width:100%"><div class="big">${d === 0 ? 'היום' : d}</div><div class="grow"><div class="tiny" style="opacity:.85">${d === 0 ? '' : 'ימים עד'} · ${fmtDate(nx.date)} (יום ${dayName(nx.date)})</div><div style="font-weight:600">${esc(nx.title)}</div></div></div>
    <div class="upwrap"><div class="row" style="justify-content:space-between;margin-bottom:6px"><b class="small">📅 קרוב בישיבות שלכם</b><a href="#" class="tiny" data-tab="calendar">ללוח הזמנים המלא ›</a></div>
    ${up.length ? `<div class="upstrip">${up.map(chip).join('')}</div>` : '<div class="tiny" style="opacity:.85">אין אירועים קרובים ברשימה שלכם</div>'}</div></div>`;
}
function viewList() {
  const f = S.f; const list = filtered();
  const sel = (key, opts, label) => `<select data-filter="${key}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${f[key] === v ? 'selected' : ''}>${esc(v === '' ? label : t)}</option>`).join('')}</select>`;
  const vis = S.yeshivot.filter((y) => !isRemoved(y));
  return `${S.joinNotice ? `<div class="card small" style="background:var(--pri-soft);display:flex;gap:8px;align-items:center;flex-wrap:wrap"><div class="grow">👫 צורפת למשק הבית של <b>${esc(S.joinNotice.name || 'בן/בת הזוג')}</b>${S.joinNotice.email ? ` <span class="tiny muted" dir="ltr">${esc(S.joinNotice.email)}</span>` : ''}. הרשימה האישית והרשמים משותפים לשניכם.</div><button class="btn ghost sm" data-act="leaveHH">לא בן/בת הזוג שלי – יציאה</button><button class="btn sm" data-act="dismissJoin">הבנתי</button></div>` : ''}${nationalBanner()}
  ${!isSansanaHome() && S.timesBusy ? '<div class="card small">⏳ מחשב זמני נסיעה מ' + esc(home().name) + '…</div>' : ''}
  <div class="toolbar">
    <div class="search"><span class="ic">🔍</span><input id="q" placeholder="חיפוש לפי שם, יישוב, מגמה, מאפיין…" value="${esc(f.q)}"></div>
    <div class="filters">
      ${sel('sort', [['car', 'מיון: זמן נסיעה ברכב'], ['transit', 'מיון: תחבורה ציבורית'], ['name', 'מיון: שם'], ['event', 'מיון: אירוע קרוב'], ['updated', 'מיון: עודכן לאחרונה']], '')}
      ${sel('mark', [['', ''], ['toCheck', '🔍 לבדיקה'], ['checked', '✓ נבדקו'], ['none', 'ללא סימון']], 'כל הסימונים')}
      ${sel('dorm', [['', ''], ['מלאה', 'פנימייה מלאה'], ['חלקית', 'פנימייה חלקית']], 'כל סוגי הפנימייה')}
      ${sel('maxCar', [['', ''], ['30', 'עד 30 דק׳'], ['45', 'עד 45 דק׳'], ['60', 'עד שעה'], ['75', 'עד 75 דק׳'], ['90', 'עד 90 דק׳']], 'כל המרחקים')}
      ${sel('style', [['', ''], ...V.style.map((r) => [r, r])], 'כל סוגי הישיבות')}
      ${sel('region', [['', ''], ...V.region.map((r) => [r, r])], 'כל האזורים')}
    </div>
    <div class="tiny muted">${list.length} ישיבות (המיועדות לבדיקה מוצגות ראשונות) · ${vis.filter((y) => mark(y, 'toCheck')).length} לבדיקה · ${vis.filter((y) => mark(y, 'checked')).length} נבדקו · זמני נסיעה מ${esc(home().name)}${!isSansanaHome() ? ' (הערכה ללא עומסים)' : ''}</div>
  </div>
  <div class="ycards">${list.map(yCard).join('') || '<div class="empty">לא נמצאו ישיבות לפי הסינון</div>'}</div>
  ${removedSection()}
  <div class="footer-note"><button class="btn ghost sm" data-act="feedback">📨 הצעה, בקשה או דיווח למנהל המערכת</button></div>
  <button class="fab" data-act="addY">＋ ישיבה</button>`;
}
function markButtons(y) {
  return `<button class="mark ${mark(y, 'toCheck') ? 'on tocheck' : ''}" data-act="toggleMark" data-mark="toCheck" data-id="${esc(y.id)}">🔍 ${mark(y, 'toCheck') ? 'מיועדת לבדיקה' : 'לבדיקה'}</button>
    <button class="mark ${mark(y, 'checked') ? 'on checked' : ''}" data-act="toggleMark" data-mark="checked" data-id="${esc(y.id)}">✓ ${mark(y, 'checked') ? 'נבדקה' : 'סימון נבדקה'}</button>`;
}
function yCard(y) {
  const nx = nextEventFor(y.id); const tv = travel(y);
  const nNotes = S.notes.filter((n) => n.yeshivaId === y.id).length;
  return `<div class="ycard ${mark(y, 'checked') ? 'is-checked' : ''} ${mark(y, 'toCheck') ? 'is-tocheck' : ''}" data-open="${esc(y.id)}">
    <div class="row" style="align-items:flex-start;flex-wrap:nowrap"><div class="grow"><div class="name">${esc(y.name)} ${arr(y.tags).includes('ישיבה חדשה') || y.isNew ? '<span class="chip acc">חדשה</span>' : ''}</div><div class="place">📍 ${esc(y.city)} · ${esc(y.region || '')}</div></div>
      <button class="xbtn" data-act="removeY" data-id="${esc(y.id)}" title="הסרה מהרשימה שלנו" aria-label="הסרה מהרשימה שלנו">✕</button></div>
    <div class="times"><span>🚗 <b>${fmtMin(tv.car)}</b></span><span>🚌 <b>${fmtMin(tv.transit)}</b></span></div>
    <div class="chips">
      <span class="chip" style="background:${DORM_COLOR[y.dorm] || '#888'}1a;color:${DORM_COLOR[y.dorm] || '#555'}">🛏️ פנימייה ${esc(y.dorm)}</span>
      <span class="chip ${REG_CLASS[y.regStatus] || ''}">הרשמה: ${esc(y.regStatus || '—')}</span>
      ${arr(y.style).slice(0, 2).map((s) => `<span class="chip">${esc(s)}</span>`).join('')}
      ${nx ? `<span class="chip pri">📅 ${esc(nx.type)} ${fmtDate(nx.date)}</span>` : ''}
      ${nNotes ? `<span class="chip">🔒 ${nNotes} רשמים שלנו</span>` : ''}
    </div>
    <div class="marks">${markButtons(y)}</div>
  </div>`;
}
function removedSection() {
  const rem = S.yeshivot.filter(isRemoved).sort((a, b) => (S.hh.removed[b.id]?.at || '').localeCompare(S.hh.removed[a.id]?.at || ''));
  if (!rem.length) return '';
  return `<div class="removed-wrap">
    <button class="btn ghost sm" data-act="toggleRemoved">${S.showRemoved ? '▾' : '▸'} הוסרו מהרשימה שלנו (${rem.length})</button>
    ${S.showRemoved ? `<div class="ycards">${rem.map((y) => `<div class="ycard removed">
      <div class="row" style="flex-wrap:nowrap"><div class="grow"><div class="name">${esc(y.name)}</div><div class="place">📍 ${esc(y.city)} · הוסרה ${S.hh.removed[y.id]?.by ? `ע"י ${esc(S.hh.removed[y.id].by)} ` : ''}${fmtDate(S.hh.removed[y.id]?.at || '')}</div></div>
      <button class="btn sm" data-act="restoreY" data-id="${esc(y.id)}">↩ שחזור</button></div></div>`).join('')}</div>` : ''}
  </div>`;
}

// ================= חלון ישיבה =================
function renderSheet() {
  const el = document.getElementById('sheet'); if (!el) return;
  const y = S.yeshivot.find((x) => x.id === S.openId);
  if (!y) { el.innerHTML = ''; document.body.style.overflow = ''; return; }
  document.body.style.overflow = 'hidden';
  const t = todayStr(); const tv = travel(y);
  const evs = S.events.filter((e) => e.yeshivaId === y.id).sort((a, b) => a.date.localeCompare(b.date));
  const notes = S.notes.filter((n) => n.yeshivaId === y.id).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const phones = arr(y.phones).filter(Boolean);
  const dest = `${num(y.lat) ?? ''},${num(y.lng) ?? ''}`; const h = home();
  const gm = (mode) => `https://www.google.com/maps/dir/?api=1&origin=${h.lat},${h.lng}&destination=${dest}&travelmode=${mode}`;
  const hist = S.log.filter((l) => l.yeshivaId === y.id).sort((a, b) => (b.at || '').localeCompare(a.at || '')).slice(0, 5);
  const chips = (list, cls = '') => arr(list).map((x) => `<span class="chip ${cls}">${esc(x)}</span>`).join('') || '<span class="muted small">לא הוזן</span>';
  el.innerHTML = `<div class="sheet">
    <div class="sheet-head">
      <button class="btn sm" data-act="close">→</button>
      <h3>${esc(y.name)}</h3>
      <button class="btn sm" data-act="editY" data-id="${esc(y.id)}">${S.editMode ? '✕ סגירת עריכה' : '✏️ עדכון פרטים'}</button>
    </div>
    <div class="sheet-body">
      ${S.editMode ? `<div class="card" style="border:2px solid var(--pri-soft)">${yeshivaFormBody(y.id)}</div>` : ''}
      ${isRemoved(y) ? `<div class="card" style="background:var(--warn-soft)">הישיבה הוסרה מהרשימה שלכם. <button class="btn sm" data-act="restoreY" data-id="${esc(y.id)}">↩ שחזור לרשימה</button></div>` : ''}
      <div class="marks big">${markButtons(y)}${!isRemoved(y) ? `<button class="mark" data-act="removeY" data-id="${esc(y.id)}">✕ הסרה מהרשימה שלנו</button>` : ''}</div>
      <div class="row small muted" style="margin-bottom:6px">📍 ${esc(y.address || y.city)}</div>
      <div class="quick">
        ${phones[0] ? `<a href="${telHref(phones[0])}"><span class="ic">📞</span>חיוג</a>` : `<button disabled><span class="ic">📞</span>אין טלפון</button>`}
        ${safeUrl(y.website) ? `<a href="${esc(safeUrl(y.website))}" target="_blank" rel="noopener"><span class="ic">🌐</span>אתר</a>` : `<button disabled><span class="ic">🌐</span>אין אתר</button>`}
        <a href="https://waze.com/ul?ll=${dest}&navigate=yes" target="_blank" rel="noopener"><span class="ic">🧭</span>Waze</a>
        <a href="${gm('transit')}" target="_blank" rel="noopener"><span class="ic">🚌</span>תח"צ עכשיו</a>
      </div>

      <div class="card">
        <div class="row" style="gap:16px;margin-bottom:8px">
          <div><div class="tiny muted">ברכב מ${esc(h.name)}</div><div style="font-size:20px;font-weight:700">🚗 ${fmtMin(tv.car)}</div></div>
          <div><div class="tiny muted">בתחבורה ציבורית</div><div style="font-size:20px;font-weight:700">🚌 ${fmtMin(tv.transit)}</div></div>
          <div class="grow"></div>
          <a class="btn sm" href="${gm('driving')}" target="_blank" rel="noopener">מסלול בזמן אמת</a>
        </div>
        ${y.carNote && isSansanaHome() ? `<div class="tiny muted">ℹ️ ${esc(y.carNote)}</div>` : ''}
        <div class="tiny muted">${tv.basis ? `לפי ${esc(tv.basis)}. ` : ''}${tv.estimated ? 'לזמן בתחבורה ציבורית – הכפתור "תח"צ עכשיו".' : 'זמני תח"צ משתנים לפי שעת היציאה.'}</div>
      </div>

      ${notesSection(y, notes)}

      <h2 class="sec">📝 רישום לתשפ"ח <span class="tiny muted" style="font-weight:400">· משותף לכל ההורים</span></h2>
      <div class="card">
        <dl class="kv">
          <dt>סטטוס</dt><dd><span class="chip ${REG_CLASS[y.regStatus] || ''}">${esc(y.regStatus || '—')}</span></dd>
          <dt>פתיחת רישום</dt><dd>${y.regOpen ? `${fmtDate(y.regOpen)} (יום ${dayName(y.regOpen)})` : '—'}</dd>
          <dt>מועד אחרון</dt><dd>${y.regDeadline ? `<b>${fmtDate(y.regDeadline)}</b> (יום ${dayName(y.regDeadline)})${daysUntil(y.regDeadline) >= 0 ? ` · עוד ${daysUntil(y.regDeadline)} ימים` : ' · עבר'}` : '—'}</dd>
          <dt>רישום בחמ"ד</dt><dd>${safeUrl(y.hemedLink) ? `<a href="${esc(safeUrl(y.hemedLink))}" target="_blank" rel="noopener">אתר הרישום הארצי</a>` : '—'}</dd>
          ${safeUrl(y.regLink) ? `<dt>קישור הישיבה</dt><dd><a href="${esc(safeUrl(y.regLink))}" target="_blank" rel="noopener">דף הרישום של הישיבה</a></dd>` : ''}
          <dt>תהליך קבלה</dt><dd><div class="chips">${chips(y.admissionSteps)}</div></dd>
          ${y.regNotes ? `<dt>הערות רישום</dt><dd>${esc(y.regNotes)}</dd>` : ''}
          ${y.admission ? `<dt>מהמחקר</dt><dd>${esc(y.admission)}</dd>` : ''}
        </dl>
        <div class="tiny muted" style="margin-top:8px">ההרשמה למוסדות הפנימייתיים בחמ"ד מתבצעת דרך אתר הרישום הארצי (בחירת 3 מוסדות).</div>
      </div>

      <h2 class="sec">📅 ימי חשיפה ואירועים <button class="btn sm" style="margin-inline-start:auto" data-act="addEv" data-id="${esc(y.id)}">＋ הוספה</button></h2>
      <div class="card">${evs.length ? evs.map((e) => evRow(e, (e.endDate || e.date) < t, true)).join('') : '<div class="muted small">עדיין לא פורסמו תאריכים. מי שרואה פרסום – הוסיפו כאן לטובת כולם.</div>'}${scanLine(y)}</div>

      <h2 class="sec">✨ על הישיבה <span class="tiny muted" style="font-weight:400">· משותף לכל ההורים</span></h2>
      <div class="card">
        <dl class="kv">
          <dt>אופי</dt><dd><div class="chips">${chips(y.style, 'pri')}</div></dd>
          <dt>מגמות</dt><dd><div class="chips">${chips(y.tracks, 'pri')}</div></dd>
          <dt>מאפיינים</dt><dd><div class="chips">${chips(y.tags)}</div></dd>
          <dt>פנימייה</dt><dd>${esc(y.dorm || '—')}${y.dormDetails ? ` <span class="muted small">– ${esc(y.dormDetails)}</span>` : ''}</dd>
          <dt>בגרות</dt><dd>${esc(y.bagrutLevel || '—')}${y.bagrut ? ` <span class="muted small">– ${esc(y.bagrut)}</span>` : ''}</dd>
          <dt>כיתות</dt><dd>${esc(y.grades || '—')}${y.classesPerGrade ? ` · ${esc(y.classesPerGrade)} בשכבה` : ''}</dd>
          <dt>רשת</dt><dd>${esc(y.network || '—')}</dd>
          ${y.roshYeshiva ? `<dt>ראש הישיבה</dt><dd>${esc(y.roshYeshiva)}</dd>` : ''}
          <dt>אזור</dt><dd>${esc(y.region || '')}</dd>
        </dl>
        ${y.features ? `<div class="tiny muted" style="margin:10px 0 2px">תיאור מהמחקר הראשוני (לפי מה שהישיבה מציגה):</div><p style="margin:0">${esc(y.features)}</p>` : ''}
      </div>

      <h2 class="sec">☎️ פרטי קשר</h2>
      <div class="card"><dl class="kv">
        <dt>כתובת</dt><dd>${esc(y.address || y.city)}</dd>
        <dt>טלפון</dt><dd>${phones.length ? phones.map((p) => `<a href="${telHref(p)}" dir="ltr">${esc(p)}</a>`).join(' · ') : '<span class="muted">לא נמצא</span>'}</dd>
        <dt>דוא"ל</dt><dd>${y.email ? `<a href="mailto:${esc(y.email)}" dir="ltr">${esc(y.email)}</a>` : '<span class="muted">לא נמצא</span>'}</dd>
        <dt>אתר</dt><dd>${safeUrl(y.website) ? `<a href="${esc(safeUrl(y.website))}" target="_blank" rel="noopener" dir="ltr" style="word-break:break-all">${esc(y.website.replace(/^https?:\/\//, '').slice(0, 60))}</a>` : '<span class="muted">לא נמצא</span>'}</dd>
      </dl></div>

      <h2 class="sec">🔎 מקורות ועדכונים</h2>
      <div class="card small">
        ${arr(y.flags).map((fl) => `<div class="chip warn" style="margin-bottom:6px;white-space:normal">⚠️ ${esc(fl)}</div>`).join('')}
        <ul style="margin:4px 0;padding-inline-start:18px">${arr(y.sources).filter((s) => safeUrl(s.url)).map((s) => `<li><a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.title)}</a></li>`).join('') || '<li class="muted">נוסף ע"י הורה</li>'}</ul>
        ${y.verifiedAt ? `<div class="tiny muted">נתוני פתיחה נאספו ב-${fmtDate(y.verifiedAt)}.</div>` : ''}
        ${hist.length ? `<div class="tiny muted" style="margin-top:6px">עדכונים אחרונים:</div>${hist.map((l) => `<div class="tiny">• ${esc(l.by)}: ${esc(l.summary)} <span class="muted">(${fmtTs(l.at)})</span></div>`).join('')}` : ''}
        <div class="row" style="margin-top:10px"><button class="btn sm" data-act="feedback" data-kind="דיווח על תוכן פוגעני או שגוי" data-id="${esc(y.id)}">🚩 דיווח על תוכן פוגעני/שגוי</button>${isAdmin() ? `<button class="btn danger sm" data-act="delY" data-id="${esc(y.id)}">מחיקה לצמיתות (מנהל)</button>` : ''}</div>
      </div>
    </div></div>`;
}
function notesSection(y, notes) {
  const partner = (S.hh?.members || []).length > 1;
  return `<h2 class="sec">📓 הרשמים והסיכומים שלנו</h2>
    <div class="card private">
      <div class="privacy">🔒 פרטי – ${partner ? 'רק אתם (את/ה ובן/בת הזוג שצירפת)' : 'רק את/ה'} רואים את מה שנכתב כאן. לא משותף עם שאר ההורים ולא עם מנהל המערכת.</div>
      <div class="row" style="margin:8px 0 6px">
        <select id="noteKind" class="inp" style="width:auto">${V.noteKind.map((k) => `<option>${k}</option>`).join('')}</select>
        <input type="date" id="noteDate" class="inp" style="width:auto" title="תאריך הביקור (רשות)">
      </div>
      <textarea id="noteText" class="inp" rows="5" placeholder="טקסט חופשי: סיכום ביקור, רשמים מיום חשיפה, מה אהבנו ומה פחות, שאלות שנשארו פתוחות…"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn pri" data-act="addNote" data-id="${esc(y.id)}">שמירה</button><span class="tiny muted">Ctrl+Enter לשמירה מהירה</span></div>
      <div style="margin-top:12px">${notes.map((n) => {
        if (S.editNoteId === n.id) return `<div class="note"><div class="row" style="margin-bottom:6px"><select id="editNoteKind" class="inp" style="width:auto">${V.noteKind.map((k) => `<option ${k === n.kind ? 'selected' : ''}>${k}</option>`).join('')}</select><input type="date" id="editNoteDate" class="inp" style="width:auto" value="${esc(n.visitDate || '')}"></div>
          <textarea id="editNoteText" class="inp" rows="6">${esc(n.text)}</textarea>
          <div class="row" style="margin-top:6px"><button class="btn pri sm" data-act="saveNote" data-id="${esc(n.id)}">שמירה</button><button class="btn sm" data-act="cancelNote">ביטול</button></div></div>`;
        return `<div class="note"><div class="row tiny muted" style="gap:6px"><span class="chip ${n.kind === 'סיכום ביקור' ? 'pri' : n.kind === 'שאלה לבדיקה' ? 'warn' : ''}">${esc(n.kind || 'הערה')}</span>${n.visitDate ? `<span>ביקור: ${fmtDate(n.visitDate)}</span>` : ''}<span class="grow">${esc(n.author || '')} · ${fmtTs(n.createdAt)}${n.editedAt ? ' · נערך' : ''}</span>
          <button class="btn ghost sm" data-act="editNote" data-id="${esc(n.id)}">✏️</button><button class="btn ghost sm" data-act="delNote" data-id="${esc(n.id)}">🗑️</button></div>
          <div style="white-space:pre-wrap;margin-top:4px">${esc(n.text)}</div></div>`;
      }).join('') || '<div class="muted small">עדיין אין רשמים. אחרי ביקור או שיחה – כתבו כאן.</div>'}</div>
    </div>`;
}
function evRow(e, past, inSheet) {
  const [, m, d] = e.date.split('-'); const y = S.yeshivot.find((x) => x.id === e.yeshivaId);
  const title = `${e.type || 'אירוע'}${e.audience ? ` (${e.audience})` : ''}`;
  const calEv = { title: `${title}${y ? ' – ' + y.name : ''}`, date: e.date, endDate: e.endDate, startTime: e.startTime, endTime: e.endTime, details: [safeUrl(e.link), location.href.split('#')[0]].filter(Boolean).join('\n'), location: y ? y.address || y.city : '' };
  return `<div class="ev ${past ? 'past' : ''}">
    <div class="date"><div class="d">${+d}</div><div class="m">${HE_MONTHS[+m - 1]}</div></div>
    <div class="grow">
      <div style="font-weight:600">${esc(title)}</div>
      ${!inSheet && y ? `<div class="small"><a href="#" data-open="${esc(y.id)}">${esc(y.name)}</a></div>` : ''}
      <div class="tiny muted">יום ${dayName(e.date)} ${fmtDate(e.date)}${e.endDate && e.endDate !== e.date ? ` – ${fmtDate(e.endDate)}` : ''}${e.startTime ? ` · ${esc(e.startTime)}${e.endTime ? '–' + esc(e.endTime) : ''}` : ''}${e.needsReg ? ' · <b>דורש הרשמה מראש</b>' : ''}</div>
      ${e.notes ? `<div class="tiny muted">${esc(e.notes)}</div>` : ''}
      <div class="row" style="margin-top:6px">${safeUrl(e.link) ? `<a class="btn sm" href="${esc(safeUrl(e.link))}" target="_blank" rel="noopener">🔗 קישור</a>` : ''}${!past ? calButtons(calEv) : ''}
        ${e.auto ? '' : `<button class="btn ghost sm" data-act="editEv" data-id="${esc(e.id)}">✏️</button>`}</div>
      ${e.auto ? `<div class="tiny muted">🔄 נאסף אוטומטית מ<a href="${esc(safeUrl(e.source) || '#')}" target="_blank" rel="noopener">${/yeshivot\.co\.il/.test(e.source || '') ? 'אתר הישיבות התיכוניות' : 'אתר הישיבה'}</a>${S.autoMeta?.scannedAt ? ` · נבדק ${fmtDate(S.autoMeta.scannedAt.slice(0, 10))}` : ''}</div>` : e.createdBy ? `<div class="tiny muted">נוסף ע"י ${esc(e.createdBy)}</div>` : ''}
    </div></div>`;
}

// ================= מפה =================
function viewMap() {
  return `<div class="toolbar" style="margin-bottom:8px"><div class="search"><span class="ic">🔍</span><input id="mapQ" placeholder="חיפוש במפה: שם ישיבה, יישוב, מגמה…" value="${esc(S.f.q)}"></div></div>
  <div class="legend">${Object.entries(DORM_COLOR).map(([k, c]) => `<span><span class="dot" style="background:${c}"></span>פנימייה ${esc(k)}</span>`).join('')}<span><span class="dot" style="background:${GRAY}"></span>הסרתם מהרשימה</span><span><span class="dot" style="background:#e63946"></span>${esc(home().name)} (בית)</span></div>
  <div id="mapCount" class="tiny muted" style="margin:0 2px 6px">${mapCountText()}</div><div id="map"></div>${S.mapMode === 'osm' && !isDemo && MAPS_API_KEY ? `<div class="tiny muted" style="margin-top:6px">מוצגת מפה חלופית${S.gmapFailed ? '' : ' (הגענו למכסת מפות Google החודשית – Google תחזור ב-1 לחודש)'}.</div>` : ''}`;
}
// מפה: Google Maps (עברית, אזור ישראל). מפה אחת לכל טעינת דף – כל יצירת מפה נספרת כטעינה לחיוב.
// חודש החיוב והמכסות של Google Maps מתחלף לפי שעון החוף המערבי של ארה"ב, ולכן גם המונה שלנו
const monthKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);
let gLoading = null;
function loadGoogle() {
  if (window.google?.maps?.Map) return Promise.resolve();
  if (gLoading) return gLoading;
  gLoading = new Promise((res, rej) => {
    window.__gmInit = () => res();
    const sc = document.createElement('script');
    sc.src = `https://maps.googleapis.com/maps/api/js?key=${MAPS_API_KEY}&language=iw&region=IL&loading=async&callback=__gmInit`;
    sc.async = true; sc.onerror = () => rej(new Error('google maps load failed'));
    window.gm_authFailure = () => { S.mapMode = 'osm'; S.gmapFailed = true; if (S.tab === 'map') renderMain(); };
    document.head.appendChild(sc);
  });
  return gLoading;
}
async function chooseMapMode() {
  if (S.mapMode) return S.mapMode;
  if (!MAPS_API_KEY || isDemo || S.gmapFailed) return (S.mapMode = 'osm');
  try {
    const st = await S.store.get(`stats/maps-${monthKey()}`);
    S.mapsCount = st?.count || 0;
    S.mapMode = S.mapsCount >= MAPS_MONTHLY_LIMIT ? 'osm' : 'google';
  } catch { S.mapMode = 'google'; }
  return S.mapMode;
}
async function initMap() {
  const box = document.getElementById('map'); if (!box) return;
  const mode = await chooseMapMode();
  if (mode === 'google') {
    try { await loadGoogle(); } catch { S.mapMode = 'osm'; return initMap(); }
    if (!document.getElementById('map')) return;
    if (!S.gmap) {
      const host = document.createElement('div'); host.id = 'gmapHost'; host.style.cssText = 'width:100%;height:100%';
      const h = home();
      const map = new google.maps.Map(host, { center: { lat: h.lat, lng: h.lng }, zoom: 8, mapTypeControl: false, streetViewControl: false, fullscreenControl: true, clickableIcons: false, gestureHandling: 'greedy' });
      S.gmap = { map, host, markers: [], info: new google.maps.InfoWindow() };
      S.store.update(`stats/maps-${monthKey()}`, { count: INC(1), month: monthKey() }).catch(() => {});
      S.mapsCount = (S.mapsCount || 0) + 1;
      if (S.mapsCount >= MAPS_ALERT_AT && !(isAdmin() && S.all.feedback.some((x) => x.id === `maps-alert-${monthKey()}`))) {
        // התראה למנהל (פעם אחת בחודש – מזהה קבוע; ניסיון חוזר נדחה ע"י חוקי האבטחה)
        S.store.set(`feedback/maps-alert-${monthKey()}`, { kind: 'התראת מערכת', text: `מפת Google נפתחה ${S.mapsCount.toLocaleString('he-IL')} פעמים החודש, מתוך ${MAPS_MONTHLY_LIMIT.toLocaleString('he-IL')} החינמיות. ב-${MAPS_MONTHLY_LIMIT.toLocaleString('he-IL')} האתר יעבור אוטומטית למפה החלופית עד ה-1 בחודש, בלי תשלום.`, anonymous: true, at: S.store.now(), status: 'חדש' }).catch(() => {});
      }
    }
    box.innerHTML = ''; box.appendChild(S.gmap.host);
    refreshGoogleMarkers(true);
    return;
  }
  try { await loadLeaflet(); } catch { /* נציג הודעה */ }
  if (S.tab !== 'map') return;
  initLeaflet();
}
function refreshGoogleMarkers(fit) {
  const g = S.gmap; if (!g) return;
  const box = document.getElementById('map');
  if (box && g.host.parentNode !== box) { box.innerHTML = ''; box.appendChild(g.host); }
  g.markers.forEach((m) => m.setMap(null)); g.markers = []; g.info.close();
  const h = home(); const bounds = new google.maps.LatLngBounds(); const q = S.f.q.trim();
  const dot = (color, scale, op = 1) => ({ path: google.maps.SymbolPath.CIRCLE, scale, fillColor: color, fillOpacity: op, strokeColor: '#fff', strokeWeight: 2, strokeOpacity: op });
  const hm = new google.maps.Marker({ map: g.map, position: { lat: h.lat, lng: h.lng }, icon: dot('#e63946', 10), title: h.name, zIndex: 999 });
  hm.addListener('click', () => { g.info.setContent(`<div dir="rtl" style="font-family:Rubik,sans-serif">🏠 <b>${esc(h.name)}</b></div>`); g.info.open({ map: g.map, anchor: hm }); });
  g.markers.push(hm); if (!q) bounds.extend(hm.getPosition());
  const items = mapItems(); let hits = 0; let last = null;
  items.forEach(({ y, removed }) => {
    const mk = new google.maps.Marker({ map: g.map, position: { lat: y.lat, lng: y.lng }, icon: removed ? dot(GRAY, 7, 0.75) : dot(DORM_COLOR[y.dorm] || '#555', 8), title: y.name, zIndex: removed ? 1 : 10 });
    mk.addListener('click', () => { g.info.setContent(mapPopup(y, removed)); g.info.open({ map: g.map, anchor: mk }); });
    g.markers.push(mk);
    if (q ? !removed || items.every((x) => x.removed) : !removed && Math.abs(y.lat - h.lat) < 1.2) { bounds.extend(mk.getPosition()); hits++; last = { mk, y, removed }; }
  });
  if (!fit || !hits) return;
  if (q && hits === 1) { g.map.setCenter(last.mk.getPosition()); g.map.setZoom(12); g.info.setContent(mapPopup(last.y, last.removed)); g.info.open({ map: g.map, anchor: last.mk }); } else g.map.fitBounds(bounds, 40);
}
let leafP = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve();
  if (!leafP) leafP = new Promise((res, rej) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = './leaflet.css'; document.head.appendChild(l);
    const sc = document.createElement('script'); sc.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; sc.onload = () => res(); sc.onerror = () => { leafP = null; rej(new Error('leaflet')); }; document.head.appendChild(sc);
  });
  return leafP;
}
function initLeaflet() {
  if (!window.L || !document.getElementById('map')) { const m = document.getElementById('map'); if (m) m.innerHTML = '<div class="empty">המפה לא נטענה</div>'; return; }
  const h = home();
  const map = L.map('map').setView([h.lat, h.lng], 8); S.map = map;
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
  S.mapLayer = L.layerGroup().addTo(map);
  drawLeafletMarkers(true);
}
function drawLeafletMarkers(fit) {
  const map = S.map; if (!map || !S.mapLayer) return; S.mapLayer.clearLayers();
  const h = home(); const q = S.f.q.trim(); const pts = [];
  L.circleMarker([h.lat, h.lng], { radius: 10, color: '#fff', weight: 3, fillColor: '#e63946', fillOpacity: 1 }).addTo(S.mapLayer).bindTooltip(`🏠 ${esc(h.name)}`, { permanent: true, direction: 'top', offset: [0, -8] });
  if (!q) pts.push([h.lat, h.lng]);
  const items = mapItems(); let last = null;
  items.forEach(({ y, removed }) => {
    const mk = L.circleMarker([y.lat, y.lng], removed ? { radius: 7, color: '#fff', weight: 2, fillColor: GRAY, fillOpacity: 0.8 } : { radius: 9, color: '#fff', weight: 2, fillColor: DORM_COLOR[y.dorm] || '#555', fillOpacity: 0.95 }).addTo(S.mapLayer);
    mk.bindPopup(mapPopup(y, removed)); mk.bindTooltip(esc(y.city), { direction: 'top', offset: [0, -6] });
    if (removed) mk.bringToBack();
    if (q ? !removed || items.every((x) => x.removed) : !removed && Math.abs(y.lat - h.lat) < 1.2) { pts.push([y.lat, y.lng]); last = mk; }
  });
  if (!fit || !pts.length) return;
  if (q && pts.length === 1) { map.setView(pts[0], 12); last.openPopup(); } else map.fitBounds(L.latLngBounds(pts), { padding: [24, 24], maxZoom: 13 });
}

// ================= לוח זמנים =================
function viewCalendar() {
  const t = todayStr();
  const all = [...NATIONAL_TIMELINE.map((n) => ({ ...n, natl: true })), ...S.events.filter((e) => !S.hh?.removed?.[e.yeshivaId])].sort((a, b) => a.date.localeCompare(b.date));
  const groups = {}; all.forEach((e) => { (groups[e.date.slice(0, 7)] = groups[e.date.slice(0, 7)] || []).push(e); });
  return `<div class="row" style="margin-bottom:8px"><div class="grow small muted">הלוח הארצי של החמ"ד, אירועים מדפי הרישום של הישיבות (מתעדכן כל 3 ימים) ואירועים שהורים הזינו – ללא ישיבות שהסרתם</div>
    <button class="btn sm" data-act="togglePast">${S.f.showPast ? 'הסתרת עבר' : 'הצגת עבר'}</button><button class="btn sm pri" data-act="addEv">＋ אירוע</button></div>
    ${Object.entries(groups).map(([k, list]) => { const vis = list.filter((e) => S.f.showPast || (e.endDate || e.date) >= t); if (!vis.length) return ''; const [yy, mm] = k.split('-'); return `<h2 class="sec">${HE_MONTHS[+mm - 1]} ${yy}</h2><div class="card">${vis.map((e) => (e.natl ? natRow(e, e.date < t) : evRow(e, (e.endDate || e.date) < t, false))).join('')}</div>`; }).join('')}
    <div class="tiny muted" style="margin:10px 4px">מקור הלוח הארצי: <a href="${NATIONAL_SOURCE}" target="_blank" rel="noopener">מינהל החינוך הדתי – רישום למוסדות פנימייתיים</a></div>`;
}
function natRow(n, past) {
  const [, m, d] = n.date.split('-');
  const ev = { title: `חמ"ד: ${n.title}`, date: n.date, details: `לוח הרישום הארצי לתשפ"ח\n${NATIONAL_SOURCE}` };
  return `<div class="ev ${past ? 'past' : ''}"><div class="date" style="background:var(--acc-soft);color:#9c400b"><div class="d">${+d}</div><div class="m">${HE_MONTHS[+m - 1]}</div></div>
    <div class="grow"><div style="font-weight:600">${esc(n.title)}</div><div class="tiny muted">יום ${dayName(n.date)} ${fmtDate(n.date)} · <span class="chip acc">ארצי</span></div>
    <div class="row" style="margin-top:6px">${n.link ? `<a class="btn sm" href="${n.link}" target="_blank" rel="noopener">🔗 אתר הרישום</a>` : ''}${!past ? calButtons(ev) : ''}</div></div></div>`;
}

// ================= משק הבית שלי =================
function viewHousehold() {
  const hh = S.hh || {}; const mem = hh.members || [];
  const info = hh.memberInfo || {};
  const byMark = (k) => S.yeshivot.filter((y) => mark(y, k) && !isRemoved(y));
  const list = (ys) => ys.map((y) => `<a href="#" class="chip" data-open="${esc(y.id)}">${esc(y.name)}</a>`).join(' ') || '<span class="muted small">אין</span>';
  return `
    <h2 class="sec">👤 החשבון שלי</h2>
    <div class="card"><div class="row"><div class="grow"><b>${esc(userName())}</b><div class="tiny muted" dir="ltr" style="text-align:right">${esc(S.user.email)}</div></div><button class="btn sm" data-act="signout">התנתקות</button></div></div>

    <h2 class="sec">👫 משק הבית</h2>
    <div class="card">
      <div class="small" style="margin-bottom:8px">בני משק הבית רואים את אותה רשימה אישית: הסרות, סימוני "לבדיקה"/"נבדקה", מקום מגורים והרשמים הפרטיים.</div>
      ${mem.filter((uid) => info[uid] || uid === S.user.uid).map((uid) => `<div class="fam-row ${uid === S.user.uid ? 'me' : ''}"><div class="grow">${esc(info[uid]?.name || '')}${uid === S.user.uid ? ' <span class="tiny muted">(אני)</span>' : ''}<div class="tiny muted" dir="ltr" style="text-align:right">${esc(info[uid]?.email || '')}</div></div></div>`).join('')}
      ${arr(hh.invited).filter((e) => !Object.values(info).some((i) => i?.email === e)).map((e) => `<div class="fam-row"><div class="grow muted">${esc(e)} <span class="chip warn">ממתין לכניסה / לאישור הסנכרון</span></div></div>`).join('')}
      ${mem.length > 1 ? `<div style="margin-top:10px"><button class="btn ghost sm" data-act="leaveHH">יציאה ממשק הבית המשותף</button></div>` : ''}
      ${mem.length < 2 ? `<div style="margin-top:10px"><label class="small">צירוף בן/בת זוג – כתובת הג'ימייל שלו/ה:</label>
        <div class="row" style="margin-top:4px"><input id="inviteEmail" class="inp grow" dir="ltr" placeholder="name@gmail.com"><button class="btn pri" data-act="invite">צירוף</button></div>
        <div class="tiny muted" style="margin-top:4px">הקלידו את הכתובת בדיוק כפי שהיא בחשבון Google, ושלחו לבן/בת הזוג את הקישור לאתר. אם עוד לא נכנס/ה לאתר – יצורף/תצורף אוטומטית בכניסה הראשונה. אם כבר נכנס/ה – תקפוץ אצלו/ה בקשת סנכרון, ובאישור הסימונים והרשמים של שניכם יתאחדו.</div></div>` : ''}
    </div>

    <h2 class="sec">📍 מקום מגורים</h2>
    <div class="card"><div class="row"><div class="grow">זמני הנסיעה מחושבים מ<b>${esc(home().name)}</b>${isSansanaHome() ? ' (ברירת מחדל)' : ''}</div><button class="btn sm" data-act="homeModal">שינוי</button></div></div>

    <h2 class="sec">⭐ הרשימה שלנו</h2>
    <div class="card">
      <div class="small" style="margin-bottom:4px">🔍 לבדיקה (${byMark('toCheck').length})</div><div class="chips" style="margin-bottom:10px">${list(byMark('toCheck'))}</div>
      <div class="small" style="margin-bottom:4px">✓ נבדקו (${byMark('checked').length})</div><div class="chips" style="margin-bottom:10px">${list(byMark('checked'))}</div>
      <div class="small" style="margin-bottom:4px">✕ הוסרו (${S.yeshivot.filter(isRemoved).length})</div><div class="chips">${list(S.yeshivot.filter(isRemoved))}</div>
    </div>

    <h2 class="sec">📨 פנייה למנהל המערכת</h2>
    <div class="card"><div class="small" style="margin-bottom:8px">הצעה לשיפור, בקשה לשינוי או דיווח על תוכן לא מתאים. אפשר לשלוח בעילום שם.</div><button class="btn pri" data-act="feedback">כתיבת פנייה</button></div>

    <h2 class="sec">💾 גיבוי</h2>
    <div class="card"><button class="btn" data-act="exportMine">הורדת הרשמים והסימונים שלנו (JSON)</button></div>`;
}

// ================= ניהול (מנהל בלבד) =================
function bars(rows, max) { max = max || Math.max(1, ...rows.map((r) => r[1])); return rows.map(([label, n, extra]) => `<div class="barrow"><div class="bl">${label}</div><div class="bt"><div class="bf" style="width:${(n / max) * 100}%"></div></div><div class="bn">${n}${extra ? ` <span class="muted tiny">${extra}</span>` : ''}</div></div>`).join('') || '<div class="muted small">אין נתונים</div>'; }
function viewAdmin() {
  const U = S.all.users, H = S.all.households, B = new Set(S.all.blocked.map((b) => b.id));
  const now = Date.now(), d7 = 7 * 864e5, d30 = 30 * 864e5;
  const active7 = U.filter((u) => u.lastSeen && now - new Date(u.lastSeen) < d7).length;
  const new7 = U.filter((u) => u.createdAt && now - new Date(u.createdAt) < d7).length;
  const visits = U.reduce((s, u) => s + (num(u.visits) || 0), 0);
  const couples = H.filter((h) => (h.members || []).length > 1).length;
  const homes = {}; H.forEach((h) => { const n = h.home?.name || 'סנסנה'; homes[n] = (homes[n] || 0) + 1; });
  const cnt = (fn) => S.yeshivot.map((y) => [y, H.filter((h) => fn(h, y)).length]).filter((r) => r[1]).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([y, n]) => [`<a href="#" data-open="${esc(y.id)}">${esc(y.name)}</a>`, n]);
  const toCheck = cnt((h, y) => h.marks?.[y.id]?.toCheck), checked = cnt((h, y) => h.marks?.[y.id]?.checked), removed = cnt((h, y) => h.removed?.[y.id]);
  const notesY = S.yeshivot.map((y) => [y, H.reduce((s, h) => s + (h.notesByY?.[y.id] || 0), 0)]).filter((r) => r[1]).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([y, n]) => [esc(y.name), n]);
  const edits = {}; S.log.forEach((l) => { if (l.yeshivaId) edits[l.yeshivaId] = (edits[l.yeshivaId] || 0) + 1; });
  const editRows = Object.entries(edits).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, n]) => [esc(yName(id) || id), n]);
  const days = {}; U.forEach((u) => { if (u.lastSeen && now - new Date(u.lastSeen) < d30) { const k = u.lastSeen.slice(5, 10); days[k] = (days[k] || 0) + 1; } });
  const hhOf = (uid) => H.find((h) => (h.members || []).includes(uid));
  const users = [...U].sort((a, b) => (b.lastSeen || '').localeCompare(a.lastSeen || ''));
  const logs = [...S.log].sort((a, b) => (b.at || '').localeCompare(a.at || '')).slice(0, 40);
  return `
    <div class="tiny muted" style="margin:4px 2px 8px">📊 מסך המנהל – גלוי רק לך. הטקסט החופשי הפרטי של ההורים אינו נגיש כאן (רק ספירה). פעולות שלך מוצגות להורים בשם "מנהל המערכת".</div>
    <h2 class="sec">📨 פניות (${S.all.feedback.filter((x) => x.status !== 'טופל').length} חדשות)</h2>
    <div class="card small">${[...S.all.feedback].sort((a, b) => (a.status === 'טופל') - (b.status === 'טופל') || (b.at || '').localeCompare(a.at || '')).map((x) => `<div class="note" style="${x.status === 'טופל' ? 'opacity:.55' : ''}"><div class="row tiny muted" style="gap:6px"><span class="chip ${/פוגעני/.test(x.kind) ? 'bad' : 'pri'}">${esc(x.kind)}</span>${x.yeshivaName ? `<a href="#" data-open="${esc(x.yeshivaId)}">${esc(x.yeshivaName)}</a>` : ''}<span class="grow">${x.anonymous ? 'עילום שם' : `${esc(x.name || '')} <span dir="ltr">${esc(x.email || '')}</span>`} · ${fmtTs(x.at)}</span>${x.status !== 'טופל' ? `<button class="btn ghost sm" data-act="fbDone" data-id="${esc(x.id)}">✓ טופל</button>` : ''}<button class="btn ghost sm" data-act="fbDel" data-id="${esc(x.id)}">🗑️</button></div><div style="white-space:pre-wrap">${esc(x.text)}</div></div>`).join('') || '<div class="muted">אין פניות</div>'}</div>
    <div class="kpis">
      <div class="kpi"><div class="n">${U.length}</div><div class="l">משתמשים</div></div>
      <div class="kpi"><div class="n">${H.length}</div><div class="l">משקי בית</div></div>
      <div class="kpi"><div class="n">${couples}</div><div class="l">זוגות מחוברים</div></div>
      <div class="kpi"><div class="n">${active7}</div><div class="l">פעילים ב-7 ימים</div></div>
      <div class="kpi"><div class="n">${new7}</div><div class="l">חדשים ב-7 ימים</div></div>
      <div class="kpi"><div class="n">${visits}</div><div class="l">כניסות בסה"כ</div></div>
      <div class="kpi"><div class="n">${H.reduce((s, h) => s + (h.notesCount || 0), 0)}</div><div class="l">רשמים פרטיים (ספירה)</div></div>
      <div class="kpi"><div class="n">${S.yeshivot.length}</div><div class="l">ישיבות במערכת</div></div>
      <div class="kpi" style="${(S.mapsStat?.count || 0) >= MAPS_ALERT_AT ? 'background:var(--warn-soft)' : ''}"><div class="n">${(S.mapsStat?.count || 0).toLocaleString('he-IL')}</div><div class="l">פתיחות מפת Google החודש (מתוך ${MAPS_MONTHLY_LIMIT.toLocaleString('he-IL')} חינם)</div></div>
    </div>
    <h2 class="sec">📍 מקומות מגורים</h2><div class="card">${bars(Object.entries(homes).sort((a, b) => b[1] - a[1]).map(([k, n]) => [esc(k), n]))}</div>
    <h2 class="sec">🔍 הכי הרבה סימוני "לבדיקה"</h2><div class="card">${bars(toCheck)}</div>
    <h2 class="sec">✓ הכי הרבה "נבדקה"</h2><div class="card">${bars(checked)}</div>
    <h2 class="sec">✕ הוסרו הכי הרבה</h2><div class="card">${bars(removed)}</div>
    <h2 class="sec">📓 ישיבות עם הכי הרבה רשמים (ספירה בלבד)</h2><div class="card">${bars(notesY)}</div>
    <h2 class="sec">✏️ ישיבות שעודכנו הכי הרבה</h2><div class="card">${bars(editRows)}</div>
    <h2 class="sec">📈 כניסה אחרונה לפי יום (30 יום)</h2><div class="card">${bars(Object.entries(days).sort().map(([k, n]) => [esc(k.split('-').reverse().join('.')), n]))}</div>
    <h2 class="sec">👥 משתמשים (${U.length})</h2>
    <div class="card" style="overflow-x:auto"><table class="t"><thead><tr><th>משתמש</th><th>מגורים</th><th>בן/בת זוג</th><th>כניסות</th><th>אחרונה</th><th></th></tr></thead><tbody>
      ${users.map((u) => { const h = hhOf(u.id); const partner = h ? (h.members || []).filter((m) => m !== u.id).map((m) => h.memberInfo?.[m]?.name || '').join(', ') : ''; const bl = B.has((u.email || '').toLowerCase());
        return `<tr style="${bl ? 'opacity:.5' : ''}"><td>${esc(u.name || '')}<div class="tiny muted" dir="ltr" style="text-align:right">${esc(u.email || '')}</div></td><td>${esc(h?.home?.name || 'סנסנה')}</td><td>${esc(partner) || '—'}</td><td>${num(u.visits) || 0}</td><td class="tiny">${fmtTs(u.lastSeen)}</td>
        <td>${u.id !== S.user.uid ? `<button class="btn ghost sm" data-act="${bl ? 'unblock' : 'block'}" data-id="${esc((u.email || '').toLowerCase())}">${bl ? 'ביטול חסימה' : 'חסימה'}</button>` : ''}</td></tr>`; }).join('')}
    </tbody></table></div>
    <h2 class="sec">🗃️ נתונים</h2>
    <div class="card">
      <div class="small" style="margin-bottom:8px">נתוני הפתיחה: ${SEED_YESHIVOT.length} ישיבות (מיפוי ${fmtDate(VERIFIED_AT)}, הרחבה ${fmtDate(EXPANDED_AT)}).</div>
      <div class="row"><button class="btn" data-act="seed">${S.yeshivot.length ? 'השלמת ישיבות חסרות מנתוני הפתיחה' : 'טעינת נתוני הפתיחה'}</button><button class="btn" data-act="export">ייצוא הנתונים המשותפים (JSON)</button><button class="btn" data-act="exportCsv">ייצוא טבלה (CSV)</button></div>
      <details style="margin-top:10px"><summary class="small">ישיבות שנבדקו ולא נכללו</summary><ul class="small">${EXCLUDED.map((x) => `<li><b>${esc(x.name)}</b> – ${esc(x.reason)}</li>`).join('')}</ul></details>
    </div>
    <h2 class="sec">🕓 עדכונים אחרונים לנתונים המשותפים</h2>
    <div class="card small">${logs.map((l) => { const u = S.all.users.find((x) => x.id === l.uid); return `<div class="row" style="padding:5px 0;border-top:1px solid var(--line)"><div class="grow"><span class="tiny muted">${fmtTs(l.at)}</span> · <b>${esc(l.by)}</b>${u?.email && l.by !== 'מנהל המערכת' ? ` <span class="tiny muted" dir="ltr">${esc(u.email)}</span>` : ''}: ${esc(l.summary)}</div>${l.before && l.path ? `<button class="btn ghost sm" data-act="revert" data-id="${esc(l.id)}">↩ שחזור</button>` : ''}${l.uid && l.uid !== S.user.uid && u?.email ? `<button class="btn ghost sm" data-act="block" data-id="${esc(u.email.toLowerCase())}">חסימה</button>` : ''}</div>`; }).join('') || '<div class="muted">אין</div>'}</div>`;
}

// ================= טפסים =================
function renderModal() {
  const el = document.getElementById('modal'); if (!el) return;
  const m = S.modal; if (!m) { el.innerHTML = ''; return; }
  if (m.type === 'yeshiva') el.innerHTML = `<div class="modal-bg" data-act="closeModal"><div class="modal" data-stop>${yeshivaFormBody(null)}</div></div>`;
  else if (m.type === 'event') el.innerHTML = eventForm(m);
  else if (m.type === 'home') el.innerHTML = homeForm(m);
  else if (m.type === 'feedback') el.innerHTML = feedbackForm(m);
}
const selF = (name, label, val, opts, empty = '— בחירה —') => `<div class="field"><label>${label}</label><select name="${name}"><option value="">${empty}</option>${opts.map((o) => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
const multiF = (name, label, vals, opts) => { const cur = arr(vals); const all = [...opts, ...cur.filter((c) => !opts.includes(c))]; return `<div class="field"><label>${label}</label><div class="pick" data-multi="${name}">${all.map((o) => `<label class="pk ${cur.includes(o) ? 'on' : ''}"><input type="checkbox" name="${name}" value="${esc(o)}" ${cur.includes(o) ? 'checked' : ''}>${esc(o)}</label>`).join('')}</div></div>`; };
const txtF = (name, label, val, o = {}) => `<div class="field"><label>${label}</label><input name="${name}" type="${o.type || 'text'}" value="${esc(val ?? '')}" ${o.dir ? `dir="${o.dir}"` : ''} ${o.req ? 'required' : ''} ${o.step ? `step="${o.step}"` : ''} placeholder="${esc(o.ph || '')}"></div>`;
const areaF = (name, label, val) => `<div class="field"><label>${label}</label><textarea name="${name}" rows="3">${esc(val ?? '')}</textarea></div>`;
function yeshivaFormBody(id) {
  const y = S.yeshivot.find((x) => x.id === id) || { dorm: 'מלאה', regStatus: 'טרם נפתחה', regOpen: '2027-01-26', regDeadline: '2027-02-23', hemedLink: 'https://rishum.app/hemed' };
  return `<form id="yForm" data-id="${esc(id || '')}">
    <h3 style="margin-top:0">${id ? 'עדכון פרטי הישיבה' : 'הוספת ישיבה'}</h3>
    <div class="tiny muted" style="margin-bottom:10px">העדכונים כאן משותפים לכל ההורים ונרשמים ביומן העדכונים.</div>
    <h2 class="sec">זיהוי וקשר</h2>
    ${txtF('name', 'שם הישיבה *', y.name, { req: true })}
    <div class="grid2">
      ${txtF('city', 'יישוב *', y.city, { req: true })}
      ${txtF('address', 'כתובת', y.address)}
      ${txtF('phones', 'טלפונים (מופרדים בפסיק)', arr(y.phones).join(', '), { dir: 'ltr' })}
      ${txtF('email', 'דוא"ל', y.email, { dir: 'ltr', type: 'email' })}
      ${txtF('website', 'אתר', y.website, { dir: 'ltr' })}
      ${txtF('regLink', 'קישור לרישום בישיבה', y.regLink, { dir: 'ltr' })}
      ${txtF('roshYeshiva', 'ראש הישיבה', y.roshYeshiva)}
    </div>
    <h2 class="sec">על הישיבה (בחירה)</h2>
    <div class="grid2">
      ${selF('region', 'אזור', y.region, V.region)}
      ${selF('network', 'רשת', y.network, V.network)}
      ${selF('dorm', 'פנימייה', y.dorm, V.dorm)}
      ${selF('grades', 'כיתות', y.grades, V.grades)}
      ${selF('classesPerGrade', 'כיתות בשכבה', y.classesPerGrade, V.classesPerGrade)}
      ${selF('bagrutLevel', 'רמת בגרות', y.bagrutLevel, V.bagrutLevel)}
    </div>
    ${multiF('style', 'אופי הישיבה', y.style, V.style)}
    ${multiF('tracks', 'מגמות', y.tracks, V.tracks)}
    ${multiF('tags', 'מאפיינים', y.tags, V.tags)}
    <h2 class="sec">רישום (בחירה)</h2>
    <div class="grid2">
      ${selF('regStatus', 'סטטוס הרשמה', y.regStatus, V.regStatus)}
      ${txtF('regOpen', 'פתיחת רישום', y.regOpen, { type: 'date' })}
      ${txtF('regDeadline', 'מועד אחרון', y.regDeadline, { type: 'date' })}
    </div>
    ${multiF('admissionSteps', 'תהליך קבלה', y.admissionSteps, V.admission)}
    ${isAdmin() ? `<details class="admin-only"><summary>שדות מנהל (טקסט חופשי ומיקום)</summary>
      ${areaF('features', 'תיאור מהמחקר', y.features)}${txtF('bagrut', 'פירוט בגרות', y.bagrut)}${txtF('dormDetails', 'פירוט פנימייה', y.dormDetails)}${areaF('regNotes', 'הערות רישום', y.regNotes)}${txtF('carNote', 'הערת נסיעה', y.carNote)}
      <div class="grid2">${txtF('carMin', 'דק׳ ברכב מסנסנה', y.carMin, { type: 'number' })}${txtF('transitMin', 'דק׳ בתח"צ מסנסנה', y.transitMin, { type: 'number' })}${txtF('lat', 'lat', y.lat, { type: 'number', step: 'any', dir: 'ltr' })}${txtF('lng', 'lng', y.lng, { type: 'number', step: 'any', dir: 'ltr' })}</div>
      ${txtF('flags', 'אזהרות (מופרדות ב-|)', arr(y.flags).join(' | '))}</details>` : `<div class="tiny muted">המיקום על המפה וזמן הנסיעה יחושבו אוטומטית לפי היישוב והכתובת.</div>`}
    <div class="actions"><button class="btn pri" type="submit">שמירה</button><button class="btn" type="button" data-act="${id ? 'editY' : 'closeModal'}" data-id="${esc(id || '')}">ביטול</button></div>
  </form>`;
}
function eventForm(m) {
  const e = m.id ? S.events.find((x) => x.id === m.id) : { yeshivaId: m.yeshivaId || '', type: 'יום חשיפה', date: '' };
  return `<div class="modal-bg" data-act="closeModal"><form class="modal" data-stop id="evForm">
    <h3>${m.id ? 'עדכון אירוע' : 'הוספת אירוע'}</h3>
    <div class="tiny muted" style="margin-bottom:10px">האירוע יופיע לכל ההורים.</div>
    <div class="field"><label>ישיבה *</label><select name="yeshivaId" required><option value="">— בחירה —</option>${[...S.yeshivot].sort((a, b) => a.name.localeCompare(b.name, 'he')).map((y) => `<option value="${esc(y.id)}" ${y.id === e.yeshivaId ? 'selected' : ''}>${esc(y.name)}</option>`).join('')}</select></div>
    <div class="grid2">
      ${selF('type', 'סוג *', e.type, V.eventType)}
      ${selF('audience', 'למי', e.audience, V.audience, '— לא צוין —')}
      <div class="field" style="grid-column:1/-1"><label>תאריך עברי (אם הישיבה פרסמה רק עברי)</label><input id="evHeb" class="inp" placeholder="למשל: י״ח בשבט או כ״ה טבת תשפ״ז"><div id="evHebOut" class="tiny muted" style="margin-top:4px"></div></div>
      ${txtF('date', 'תאריך *', e.date, { type: 'date', req: true })}
      ${txtF('endDate', 'עד תאריך (לשבת/כמה ימים)', e.endDate, { type: 'date' })}
      ${txtF('startTime', 'שעת התחלה', e.startTime, { type: 'time' })}
      ${txtF('endTime', 'שעת סיום', e.endTime, { type: 'time' })}
    </div>
    ${txtF('link', 'קישור להרשמה/פרטים', e.link, { dir: 'ltr' })}
    <div class="field"><label><input type="checkbox" name="needsReg" ${e.needsReg ? 'checked' : ''}> דורש הרשמה מראש</label></div>
    ${isAdmin() ? `<details class="admin-only" open><summary>מנהל בלבד: הערה לאירוע</summary><div class="field"><textarea name="notes" rows="2" maxlength="400" placeholder="פרטים נוספים, איש קשר…">${esc(e.notes || '')}</textarea></div></details>` : ''}
    <div class="actions"><button class="btn pri" type="submit">שמירה</button><button class="btn" type="button" data-act="closeModal">ביטול</button>
      ${m.id ? `<button class="btn danger" type="button" data-act="delEv" data-id="${esc(m.id)}">מחיקה</button>` : ''}</div>
  </form></div>`;
}
function homeForm(m) {
  return `<div class="modal-bg" data-act="closeModal"><div class="modal" data-stop>
    <h3>📍 מקום המגורים שלכם</h3>
    <div class="small muted" style="margin-bottom:8px">ממנו מחושבים זמני הנסיעה ומרכז המפה. ההגדרה משותפת לבני משק הבית בלבד.</div>
    <div class="row"><input id="homeQ" class="inp grow" placeholder="שם יישוב או כתובת" value="${esc(m.q || '')}"><button class="btn pri" data-act="homeSearch">חיפוש</button></div>
    <div id="homeRes" style="margin-top:10px">${(m.results || []).map((r, i) => `<button class="btn" style="display:block;width:100%;text-align:right;margin-bottom:6px;white-space:normal" data-act="homePick" data-i="${i}">${esc(r.display)}</button>`).join('') || (m.searched ? '<div class="muted small">לא נמצאו תוצאות</div>' : '')}</div>
    <div class="actions"><button class="btn" data-act="homeDefault">חזרה לסנסנה (ברירת מחדל)</button><button class="btn" data-act="closeModal">סגירה</button></div>
  </div></div>`;
}
function feedbackForm(m) {
  const kinds = ['הצעה לשיפור', 'בקשה לשינוי', 'דיווח על תוכן פוגעני או שגוי', 'תקלה', 'אחר'];
  return `<div class="modal-bg" data-act="closeModal"><form class="modal" data-stop id="fbForm">
    <h3>📨 פנייה למנהל המערכת</h3>
    ${selF('kind', 'סוג הפנייה', m.kind || 'הצעה לשיפור', kinds, '— בחירה —')}
    <div class="field"><label>ישיבה (אם רלוונטי)</label><select name="yeshivaId"><option value="">— כללי —</option>${[...S.yeshivot].sort((a, b) => a.name.localeCompare(b.name, 'he')).map((y) => `<option value="${esc(y.id)}" ${y.id === m.yeshivaId ? 'selected' : ''}>${esc(y.name)}</option>`).join('')}</select></div>
    <div class="field"><label>תוכן הפנייה *</label><textarea name="text" rows="5" required maxlength="2000"></textarea></div>
    <div class="field"><label><input type="checkbox" name="anonymous"> לשלוח בעילום שם (בלי שם ומייל)</label></div>
    <div class="tiny muted">הפנייה מגיעה רק למנהל המערכת ואינה מוצגת להורים אחרים.</div>
    <div class="actions"><button class="btn pri" type="submit">שליחה</button><button class="btn" type="button" data-act="closeModal">ביטול</button></div>
  </form></div>`;
}
function readForm(form) {
  const o = {};
  new FormData(form).forEach((v, k) => { if (form.querySelector(`[data-multi="${k}"]`)) (o[k] = o[k] || []).push(v); else o[k] = typeof v === 'string' ? v.trim() : v; });
  form.querySelectorAll('[data-multi]').forEach((d) => { if (!o[d.dataset.multi]) o[d.dataset.multi] = []; });
  form.querySelectorAll('input[type=checkbox]:not([data-multi] input)').forEach((c) => { o[c.name] = c.checked; });
  return o;
}
async function geocode(q) {
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=il,ps&limit=5&accept-language=he&q=${encodeURIComponent(q)}`);
  return (await r.json()).map((x) => ({ lat: +x.lat, lng: +x.lon, display: x.display_name, name: (x.name || x.display_name.split(',')[0]).trim() }));
}

// ================= נתוני פתיחה =================
function enrichSeed(y) {
  const t = `${y.features || ''} ${y.dormDetails || ''} ${y.admission || ''}`;
  const net = /בני עקיבא/.test(y.network) ? 'בני עקיבא' : /צביה/.test(y.network) ? 'צביה (נעם-צביה)' : /אמי"ת/.test(y.network) ? 'אמי"ת' : /אור תורה/.test(y.network) ? 'אור תורה סטון' : y.network ? 'אחר' : 'ללא רשת';
  const tags = new Set();
  const rule = (re, tag) => { if (re.test(t)) tags.add(tag); };
  rule(/גמרא/, 'דגש על גמרא'); rule(/טיול|סיור|שטח|שביל ישראל/, 'טיולים ושטח'); rule(/התנדבות/, 'התנדבות'); rule(/יחס אישי|אישי/, 'יחס אישי');
  rule(/כיתה קטנה|מקדמת/, 'כיתה קטנה/מקדמת'); rule(/רגשי/, 'ליווי רגשי'); rule(/מצוינות|מצטיינ/, 'מצוינות'); rule(/מחוננ/, 'מחוננים'); rule(/כושר|קרב מגע|ספורט/, 'ספורט וכושר');
  rule(/מוזיקה|אמנו|קרמיקה|נגרות/, 'אמנויות ומוזיקה'); rule(/עולים|נעל"ה/, 'קליטת עולים'); rule(/הסעות/, 'הסעות'); rule(/כיתה אחת בשכבה|משפחתית/, 'מוסד קטן ומשפחתי');
  rule(/ישיבת ההסדר|ההסדר/, 'צמודה לישיבת הסדר'); rule(/חסידי/, 'אווירה חסידית'); rule(/אזורית/, 'ישיבה אזורית');
  if (y.isNew || /חדשה|נוסדה בתשפ"ג/.test(t)) tags.add('ישיבה חדשה');
  const torani = ['shavey-hevron', 'shomriya', 'torat-hachayim', 'yashlatz', 'karmei-katif', 'tzvia-dimona'];
  const style = new Set();
  if (torani.includes(y.id)) style.add('תורנית (דגש קודש)');
  if (['regavim-negev', 'susya', 'mitzpe-ramon'].includes(y.id)) style.add('חקלאית/סביבתית');
  if (y.id === 'yatmal') style.add('למחוננים');
  if (['neve-herzog', 'aderet'].includes(y.id)) style.add('מדעית-טכנולוגית');
  if (y.id === 'tzvia-eilat') style.add('ימית');
  if (y.id === 'or-etzion') style.add('צבאית');
  if (!style.size || y.id === 'or-etzion') style.add('תיכונית קלאסית');
  const cls = /כיתה אחת בשכבה/.test(t) ? 'כיתה אחת' : /2 כיתות בשכבה/.test(t) ? '2 כיתות' : /3 כיתות בשכבה/.test(t) ? '3 כיתות' : /4 כיתות/.test(t) ? '4 כיתות ומעלה' : '';
  const adm = new Set(); const at = `${y.admission || ''} ${y.features || ''}`;
  if (/מבחן גמרא|בגמרא|תרגיל גמרא|מבחני כניסה בגמרא/.test(at)) adm.add('מבחן גמרא'); if (/ידע כללי/.test(at)) adm.add('מבחן ידע כללי'); if (/ראיון/.test(at)) adm.add('ראיון אישי'); if (/יום היכרות|ימי היכרות|יום מיון|יום חברתי/.test(at)) adm.add('יום מיון/היכרות'); if (/שבת/.test(y.admission || '')) adm.add('שבת היכרות'); if (/תעודות/.test(at)) adm.add('תעודות ז–ח');
  const bl = y.id === 'shomriya' ? 'בגרות בסיסית' : /40\+|40 יח|32–36/.test(y.bagrut || '') ? 'בגרות מוגברת (מעל 30 יח"ל)' : /מלאה/.test(y.bagrut || '') ? 'בגרות מלאה' : '';
  const grades = /^ז–יב/.test(y.grades || '') ? 'ז–יב' : /^ט–יג/.test(y.grades || '') ? 'ט–יג' : /^ט–יב/.test(y.grades || '') ? 'ט–יב' : y.grades ? 'אחר' : '';
  const tracks = arr(y.tracks).flatMap((x) => (/מחשב|תקשוב|מחשוב/.test(x) ? ['מדעי המחשב'] : /סייבר/.test(x) ? ['סייבר'] : /ארץ ישראל/.test(x) ? ['ארץ ישראל'] : /חשמל|אלקטרוני/.test(x) ? ['חשמל ואלקטרוניקה'] : /אקולוג|סביבה/.test(x) ? ['אקולוגיה/סביבה'] : /חקלא/.test(x) ? ['חקלאות'] : /ימאות|ימית/.test(x) ? ['ימאות'] : /צבאית/.test(x) ? ['מגמה צבאית'] : /^(תורני|תורני מוגבר|גמרא|ישיבה קטנה)/.test(x) ? ['גמרא מוגבר'] : V.tracks.includes(x) ? [x] : /פיזיקה|ביולוגיה|היסטוריה|מחשבת ישראל|ספרות|אמנות|מוזיקה|קולנוע|רפואה|משפטים|ערבית|ארכיאולוגיה|רובוטיקה|כלכלה|תקשורת|טכנולוגיה|הנדסת תוכנה/.test(x) ? [V.tracks.find((v) => x.includes(v.split(' ')[0])) || x] : []));
  const { id, isNew, network, ...rest } = y;
  return { ...rest, network: net, style: [...style], tags: [...tags], tracks: [...new Set(tracks)], classesPerGrade: cls, admissionSteps: [...adm], bagrutLevel: bl, grades, verifiedAt: y.travelBasis ? EXPANDED_AT : VERIFIED_AT };
}
async function seedData() {
  const have = new Set(S.yeshivot.map((y) => y.id)); let n = 0;
  for (const y of SEED_YESHIVOT) { if (have.has(y.id)) continue; await S.store.set(`yeshivot/${y.id}`, { ...enrichSeed(y), updatedAt: S.store.now(), updatedBy: 'נתוני פתיחה' }); n++; }
  if (!(S.dbEvents || []).length) for (const e of SEED_EVENTS) await S.store.add('events', { ...e, createdAt: S.store.now(), createdBy: 'נתוני פתיחה' });
  await S.store.add('log', { at: S.store.now(), uid: S.user.uid, by: logName(), action: 'seed', yeshivaId: '', summary: `טעינת נתוני פתיחה: ${n} ישיבות` });
  toast(`נוספו ${n} ישיבות`);
}

// ================= אירועי ממשק =================
document.addEventListener('click', async (ev) => {
  const t = ev.target.closest('[data-act],[data-tab],[data-open]');
  if (!t) return;
  if (t.matches('.modal-bg') && ev.target.closest('[data-stop]')) return;
  if (t.dataset.tab) { ev.preventDefault(); S.tab = t.dataset.tab; S.openId = null; S.editMode = false; render(); window.scrollTo(0, 0); return; }
  if (t.dataset.open && !t.dataset.act) { ev.preventDefault(); S.openId = t.dataset.open; S.editMode = false; S.editNoteId = null; renderSheet(); document.querySelector('.sheet')?.scrollTo(0, 0); return; }
  const a = t.dataset.act, id = t.dataset.id;
  try {
    switch (a) {
      case 'signout': await S.store.signOut(); break;
      case 'feedback': S.modal = { type: 'feedback', kind: t.dataset.kind, yeshivaId: id || '' }; renderModal(); break;
      case 'fbDone': await S.store.update(`feedback/${id}`, { status: 'טופל', handledAt: S.store.now() }); break;
      case 'fbDel': if (await ask('למחוק את הפנייה?', { okText: 'מחיקה', danger: true })) await S.store.remove(`feedback/${id}`); break;
      case 'revert': { const l = S.log.find((x) => x.id === id); if (!isAdmin() || !l?.before || !/^yeshivot\/[\w-]{1,80}$/.test(l.path)) return; { const okKeys = new Set(['name', 'city', 'address', 'region', 'network', 'roshYeshiva', 'grades', 'dorm', 'phones', 'email', 'website', 'regLink', 'style', 'tracks', 'tags', 'admissionSteps', 'classesPerGrade', 'bagrutLevel', 'regStatus', 'regOpen', 'regDeadline', 'lat', 'lng', 'carMin', 'transitMin', 'travelBasis', 'features', 'bagrut', 'dormDetails', 'regNotes', 'carNote', 'flags']); const bad = Object.keys(l.before).filter((k) => !okKeys.has(k)); if (bad.length) return toast('אי אפשר לשחזר רשומה זו'); const er = validateShared(normY({ name: 'x', ...l.before })); if (er) return toast('הערכים הקודמים אינם תקינים – אין שחזור'); } if (!(await ask(`לשחזר את הערכים שהיו לפני העדכון של ${l.by}?\n(${l.summary})`, { okText: 'שחזור' }))) return; await sharedWrite('update', l.path, l.before, `שחזר ערכים קודמים (${l.summary})`, l.yeshivaId, null); toast('שוחזר'); break; }
      case 'close': S.openId = null; S.editMode = false; S.editNoteId = null; renderSheet(); break;
      case 'closeModal': S.modal = null; renderModal(); break;
      case 'addY': S.modal = { type: 'yeshiva' }; renderModal(); break;
      case 'editY': if (S.openId !== id) { S.openId = id; S.editMode = true; } else S.editMode = !S.editMode; renderSheet(); if (S.editMode) document.querySelector('.sheet')?.scrollTo(0, 0); break;
      case 'delY': if (await ask('למחוק את הישיבה לצמיתות מכל המערכת?', { okText: 'מחיקה לצמיתות', danger: true })) { const nm = yName(id); await sharedWrite('remove', `yeshivot/${id}`, null, `מחק את "${nm}"`, id); S.openId = null; renderSheet(); } break;
      // אישי למשק הבית
      case 'removeY': await hhUpdate({ removed: { [id]: { at: S.store.now(), by: userName() } } }); toast('הוסרה מהרשימה שלכם – אפשר לשחזר מתחתית הרשימה'); break;
      case 'restoreY': await hhUpdate({ removed: { [id]: null } }); toast('הוחזרה לרשימה'); break;
      case 'toggleMark': { const k = t.dataset.mark; const y = S.yeshivot.find((x) => x.id === id); await hhUpdate({ marks: { [id]: { [k]: !mark(y, k), [k + 'By']: userName() } } }); break; }
      case 'toggleRemoved': S.showRemoved = !S.showRemoved; renderMain(); break;
      case 'addNote': { const tx = document.getElementById('noteText').value.trim(); if (!tx) return; await S.store.add(`households/${S.hhId}/notes`, { yeshivaId: id, text: tx, kind: document.getElementById('noteKind').value, visitDate: document.getElementById('noteDate').value, author: userName(), authorUid: S.user.uid, createdAt: S.store.now() }); await hhUpdate({ notesCount: INC(1), notesByY: { [id]: INC(1) } }); document.getElementById('noteText').value = ''; toast('נשמר (פרטי)'); break; }
      case 'editNote': S.editNoteId = id; renderSheet(); document.getElementById('editNoteText')?.focus(); break;
      case 'cancelNote': S.editNoteId = null; renderSheet(); break;
      case 'saveNote': { const tx = document.getElementById('editNoteText').value.trim(); if (!tx) return; await S.store.update(`households/${S.hhId}/notes/${id}`, { text: tx, kind: document.getElementById('editNoteKind').value, visitDate: document.getElementById('editNoteDate').value, editedAt: S.store.now() }); S.editNoteId = null; renderSheet(); break; }
      case 'delNote': if (await ask('למחוק את הרשומה?', { okText: 'מחיקה', danger: true })) { const n = S.notes.find((x) => x.id === id); await S.store.remove(`households/${S.hhId}/notes/${id}`); await hhUpdate({ notesCount: INC(-1), ...(n ? { notesByY: { [n.yeshivaId]: INC(-1) } } : {}) }); } break;
      // אירועים
      case 'addEv': S.modal = { type: 'event', yeshivaId: id || '' }; renderModal(); break;
      case 'editEv': S.modal = { type: 'event', id }; renderModal(); break;
      case 'delEv': if (await ask('למחוק את האירוע לכל ההורים?', { okText: 'מחיקה', danger: true })) { const e = S.events.find((x) => x.id === id); await sharedWrite('remove', `events/${id}`, null, `מחק ${e?.type || 'אירוע'}`, e?.yeshivaId || ''); S.modal = null; renderModal(); } break;
      case 'ics': icsDownload(JSON.parse(t.dataset.ev)); break;
      case 'togglePast': S.f.showPast = !S.f.showPast; renderMain(); break;
      // מגורים
      case 'homeModal': S.modal = { type: 'home' }; renderModal(); setTimeout(() => document.getElementById('homeQ')?.focus(), 50); break;
      case 'homeSearch': { const q = document.getElementById('homeQ').value.trim(); if (!q) return; try { S.modal = { type: 'home', q, searched: true, results: await geocode(q) }; } catch (e) { S.modal = { type: 'home', q, searched: true, results: [] }; toast('החיפוש נכשל'); } renderModal(); break; }
      case 'homePick': { const r = S.modal.results[+t.dataset.i]; S.modal = null; renderModal(); await hhUpdate({ home: { name: r.name, lat: r.lat, lng: r.lng, isDefault: false } }); toast(`מקום המגורים עודכן ל${r.name} – מחשב זמני נסיעה…`); break; }
      case 'homeDefault': S.modal = null; renderModal(); await hhUpdate({ home: DEFAULT_HOME }); toast('חזרה לסנסנה'); break;
      // משק בית
      case 'invite': {
        const em = document.getElementById('inviteEmail').value.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return toast('כתובת מייל לא תקינה');
        if (em === S.user.email.toLowerCase()) return toast('זו הכתובת שלך 🙂');
        await S.store.set(`invites/${em}`, { householdId: S.hhId, invitedByUid: S.user.uid, invitedByName: userName(), invitedByEmail: (S.user.email || '').toLowerCase(), at: S.store.now() });
        await hhUpdate({ invited: UNION(em) });
        toast('נשמר. בן/בת הזוג יצורפו בכניסה לאתר'); break;
      }
      case 'leaveHH': await leaveHousehold(); break;
      case 'dismissJoin': S.joinNotice = null; renderMain(); break;
      case 'exportMine': download(`yeshivot-mine-${todayStr()}.json`, JSON.stringify({ exportedAt: new Date().toISOString(), home: home(), marks: S.hh?.marks || {}, removed: S.hh?.removed || {}, notes: S.notes.map((n) => ({ ...n, yeshiva: yName(n.yeshivaId) })) }, null, 2), 'application/json'); break;
      // מנהל
      case 'block': if (await ask(`לחסום את ${id}?`, { okText: 'חסימה', danger: true })) await S.store.set(`blocked/${id}`, { at: S.store.now(), by: userName() }); break;
      case 'unblock': await S.store.remove(`blocked/${id}`); break;
      case 'seed': await seedData(); break;
      case 'export': download(`yeshivot-shared-${todayStr()}.json`, JSON.stringify({ exportedAt: new Date().toISOString(), yeshivot: S.yeshivot, events: S.events }, null, 2), 'application/json'); break;
      case 'exportCsv': {
        const cols = [['name', 'שם'], ['city', 'יישוב'], ['region', 'אזור'], ['dorm', 'פנימייה'], ['carMin', 'דק׳ רכב מסנסנה'], ['transitMin', 'דק׳ תח"צ מסנסנה'], ['phones', 'טלפון'], ['website', 'אתר'], ['regStatus', 'סטטוס הרשמה'], ['style', 'אופי'], ['tracks', 'מגמות'], ['tags', 'מאפיינים']];
        const cell = (v) => `"${String(Array.isArray(v) ? v.join(' | ') : v ?? '').replace(/"/g, '""')}"`;
        download(`yeshivot-${todayStr()}.csv`, '\ufeff' + [cols.map((c) => cell(c[1])).join(','), ...S.yeshivot.map((y) => cols.map((c) => cell(y[c[0]])).join(','))].join('\n'), 'text/csv'); break;
      }
    }
  } catch (e) { console.error(e); }
});
document.addEventListener('input', (ev) => {
  if (ev.target.id === 'evHeb') {
    const out = document.getElementById('evHebOut'); const v = ev.target.value.trim();
    if (!v) { out.textContent = ''; return; }
    const iso = hebrewToIso(v);
    const di = document.querySelector('#evForm [name=date]');
    if (iso) { di.value = iso; out.innerHTML = `✓ ${esc(isoToHebrew(iso))} = <b>${fmtDate(iso)}</b> (יום ${dayName(iso)}) – הוזן בשדה התאריך`; out.style.color = 'var(--ok, #2e7d32)'; }
    else { out.textContent = 'לא זוהה. כתבו יום וחודש, למשל: כ״ה טבת'; out.style.color = ''; }
    return;
  }
  if (ev.target.id === 'mapQ') { S.f.q = ev.target.value; clearTimeout(S.mapQT); S.mapQT = setTimeout(() => refreshMapMarkers(true), 250); return; }
  if (ev.target.id === 'q') { S.f.q = ev.target.value; const pos = ev.target.selectionStart; renderMain(); const q = document.getElementById('q'); q.focus(); q.setSelectionRange(pos, pos); }
});
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.dataset.filter) { S.f[t.dataset.filter] = t.value; renderMain(); }
  if (t.closest('.pick')) t.closest('.pk').classList.toggle('on', t.checked);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'homeQ') { e.preventDefault(); document.querySelector('[data-act="homeSearch"]')?.click(); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { if (e.target.id === 'noteText') document.querySelector('[data-act="addNote"]')?.click(); if (e.target.id === 'editNoteText') document.querySelector('[data-act="saveNote"]')?.click(); return; }
  if (e.key === 'Escape') { if (S.modal) { S.modal = null; renderModal(); } else if (S.openId) { S.openId = null; S.editMode = false; renderSheet(); } }
});
document.addEventListener('submit', async (ev) => {
  ev.preventDefault(); const f = ev.target;
  try {
    if (f.id === 'yForm') {
      const o = readForm(f); const id = f.dataset.id;
      const data = { ...o, phones: (o.phones || '').split(/[,،]/).map((s) => s.trim()).filter(Boolean) };
      const err = validateShared(data); if (err) return toast(err);
      if (isAdmin()) {
        ['carMin', 'transitMin', 'lat', 'lng'].forEach((k) => { data[k] = o[k] === '' || o[k] == null ? null : +o[k]; });
        data.flags = (o.flags || '').split('|').map((s) => s.trim()).filter(Boolean);
      }
      const old = S.yeshivot.find((y) => y.id === id);
      if (!isAdmin() || data.lat == null) {
        const moved = !old || old.city !== data.city || old.address !== data.address || old.lat == null;
        if (moved) {
          try { const g = (await geocode(`${data.address || ''} ${data.city}`.trim()))[0] || (await geocode(data.city))[0]; if (g) { data.lat = g.lat; data.lng = g.lng; try { const c = await osrmCar(SANSANA, [{ id: 'x', ...g }]); data.carMin = c.x ?? null; data.transitMin = null; data.travelBasis = 'הערכת רכב ללא עומסים (OSRM)'; } catch (e) { /* ignore */ } } } catch (e) { /* ignore */ }
        }
      }
      const changed = old ? Object.keys(data).filter((k) => JSON.stringify(data[k] ?? '') !== JSON.stringify(old[k] ?? '')) : [];
      if (id) { if (changed.length) await sharedWrite('update', `yeshivot/${id}`, data, `עדכן ${changed.length} שדות ב"${data.name}"`, id, Object.fromEntries(changed.map((k) => [k, old[k] ?? null]))); S.editMode = false; }
      else { const nid = 'y-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await sharedWrite('set', `yeshivot/${nid}`, { ...data, sources: [], addedManually: true, hemedLink: 'https://rishum.app/hemed' }, `הוסיף ישיבה "${data.name}"`, nid); S.openId = nid; }
      S.modal = null; renderModal(); renderSheet(); toast('נשמר – גלוי לכל ההורים');
      ensureHomeTimes();
    }
    if (f.id === 'fbForm') {
      const o = readForm(f); if (!o.text) return;
      await S.store.add('feedback', { kind: o.kind || 'אחר', yeshivaId: o.yeshivaId || '', yeshivaName: yName(o.yeshivaId), text: o.text.slice(0, 2000), anonymous: !!o.anonymous, ...(o.anonymous ? {} : { name: userName(), email: S.user.email }), at: S.store.now(), status: 'חדש' });
      S.modal = null; renderModal(); toast('הפנייה נשלחה. תודה!'); return;
    }
    if (f.id === 'evForm') {
      const o = readForm(f);
      if (o.endDate && o.endDate < o.date) return toast('תאריך הסיום לפני תאריך ההתחלה');
      const err = validateShared({ link: o.link }); if (err) return toast(err);
      if (S.modal.id) await sharedWrite('update', `events/${S.modal.id}`, o, `עדכן ${o.type} (${fmtDate(o.date)})`, o.yeshivaId);
      else await sharedWrite('add', 'events', o, `הוסיף ${o.type} (${fmtDate(o.date)})`, o.yeshivaId);
      S.modal = null; renderModal(); toast('נשמר – גלוי לכל ההורים');
    }
  } catch (e) { console.error(e); }
});

if (isDemo) window.__S = S;
boot();
