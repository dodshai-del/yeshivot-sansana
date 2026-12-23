// המרת תאריך עברי ללועזי (ולהפך) בעזרת לוח השנה העברי המובנה בדפדפן (Intl).
// דוגמאות קלט: "י״ח בשבט", "יח שבט תשפ״ז", "ז' אדר א'", "כ"ה טבת התשפ"ז", "15 בניסן".
const MONTHS = [
  ['תשרי', 'Tishri'], ['חשון', 'Heshvan'], ['מרחשון', 'Heshvan'], ['כסלו', 'Kislev'], ['כסליו', 'Kislev'], ['טבת', 'Tevet'], ['שבט', 'Shevat'],
  ['אדר א', 'Adar I'], ['אדר ב', 'Adar II'], ['אדר', 'Adar'], ['ניסן', 'Nisan'], ['אייר', 'Iyar'], ['סיון', 'Sivan'], ['סיוון', 'Sivan'],
  ['תמוז', 'Tamuz'], ['אב', 'Av'], ['מנחם אב', 'Av'], ['אלול', 'Elul'],
];
const HE_NAME = { Tishri: 'תשרי', Heshvan: 'חשוון', Kislev: 'כסלו', Tevet: 'טבת', Shevat: 'שבט', 'Adar I': 'אדר א׳', 'Adar II': 'אדר ב׳', Adar: 'אדר', Nisan: 'ניסן', Iyar: 'אייר', Sivan: 'סיוון', Tamuz: 'תמוז', Av: 'אב', Elul: 'אלול' };
const GEM = { א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9, י: 10, כ: 20, ל: 30, מ: 40, נ: 50, ס: 60, ע: 70, פ: 80, צ: 90, ק: 100, ר: 200, ש: 300, ת: 400, ך: 20, ם: 40, ן: 50, ף: 80, ץ: 90 };
const gem = (s) => [...s].reduce((n, c) => n + (GEM[c] || 0), 0);
const clean = (s) => String(s || '').replace(/[\u0591-\u05C7]/g, '').replace(/[״"“”׳'`]/g, '').replace(/\s+/g, ' ').trim();

let TABLE = null; // "5787|Shevat|18" -> "2027-01-26"
const fmt = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const CANON = { tishrei: 'Tishri', cheshvan: 'Heshvan', marcheshvan: 'Heshvan', tammuz: 'Tamuz', iyyar: 'Iyar', 'adar 1': 'Adar I', 'adar 2': 'Adar II' };
function parts(d) { const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value])); const m0 = p.month.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return { y: +p.year, m: CANON[m0.toLowerCase()] || m0, d: +p.day }; }
function build() {
  TABLE = new Map();
  const start = Date.UTC(2025, 8, 1); const end = Date.UTC(2029, 8, 30);
  for (let t = start; t <= end; t += 864e5) { const d = new Date(t); const h = parts(d); TABLE.set(`${h.y}|${h.m}|${h.d}`, d.toISOString().slice(0, 10)); }
}
// שנת תשפ"ז = 5787. אם לא צוינה שנה – הקרובה ביותר מהיום והלאה (עד שנה קדימה)
export function hebrewToIso(text, fromIso = new Date().toISOString().slice(0, 10)) {
  if (!TABLE) build();
  let s = clean(text).replace(/^(יום\s+\S+\s*,?\s*)/, '');
  // חודש (לפני השנה – אחרת "תשרי" מזוהה בטעות כשנה)
  let month = null;
  for (const [he, en] of MONTHS.slice().sort((a, b) => b[0].length - a[0].length)) {
    const re = new RegExp(`(?:^|\\s)ב?${he.replace(' ', '\\s*')}(?=\\s|$)`);
    const mm = s.match(re); if (mm) { month = en; s = (s.slice(0, mm.index) + ' ' + s.slice(mm.index + mm[0].length)).replace(/\s+/g, ' ').trim(); break; }
  }
  // שנה
  let year = null;
  const ym = s.match(/(?:^|\s)ה?(תש[א-ת]{1,2})$|(?:^|\s)(57\d\d)$/);
  if (ym) { year = ym[2] ? +ym[2] : 5000 + gem(ym[1]); s = s.slice(0, ym.index).trim(); }
  if (!month) return null;
  // יום
  const dm = s.match(/\d{1,2}|[א-ת]{1,3}/); if (!dm) return null;
  const day = /\d/.test(dm[0]) ? +dm[0] : gem(dm[0]);
  if (!(day >= 1 && day <= 30)) return null;
  const tryY = (y) => TABLE.get(`${y}|${month}|${day}`) || (month === 'Adar' ? TABLE.get(`${y}|Adar II|${day}`) : null) || (month === 'Adar I' || month === 'Adar II' ? TABLE.get(`${y}|Adar|${day}`) : null);
  if (year) return tryY(year);
  const fy = parts(new Date(fromIso + 'T00:00:00Z')).y;
  for (const y of [fy, fy + 1]) { const r = tryY(y); if (r && r >= fromIso) return r; }
  return tryY(fy);
}
const HE_DIGITS = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
function dayLetters(n) { if (n === 15) return 'ט״ו'; if (n === 16) return 'ט״ז'; const t = n >= 30 ? 'ל' : n >= 20 ? 'כ' : n >= 10 ? 'י' : ''; const u = HE_DIGITS[n % 10]; const s = t + u; return s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳'; }
export function isoToHebrew(iso) {
  const h = parts(new Date(iso + 'T00:00:00Z'));
  return `${dayLetters(h.d)} ב${HE_NAME[h.m] || h.m}`;
}
