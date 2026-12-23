// סינון תוכן פוגעני בשדות הטקסט המשותפים (שם, כתובת, ראש ישיבה וכו').
// בדיקה בסיסית בצד הלקוח; בנוסף: כל שינוי נרשם עם שם המעדכן, המנהל יכול לשחזר ולחסום, והורים יכולים לדווח.
const WORDS = [
  // עברית (שורשים; נבדקים כמילה שלמה או כתחילית מילה)
  'זונה', 'זונות', 'שרמוט', 'שרמוטה', 'כוסית', 'כוסאמק', 'כוסעמק', 'כוסאמא', 'זין', 'זיין', 'מזדיין', 'לזיין', 'תזדיין', 'מניאק', 'מניאקים',
  'חרא', 'חארות', 'בנזונה', 'יבןזונה', 'קוקסינל', 'הומו', 'מפגר', 'מפגרים', 'דביל', 'אידיוט', 'טמבל', 'סתום', 'נאצי', 'נאצים', 'מחבל', 'מוות ל',
  'ערבוש', 'כושי', 'פרענק', 'ואחש', 'ערס', 'זבל', 'מסריח',
  // אנגלית
  'fuck', 'shit', 'bitch', 'cunt', 'dick', 'whore', 'slut', 'nazi', 'retard', 'nigg', 'faggot', 'asshole', 'bastard', 'porn', 'sex',
];
const SHORT_EXACT = new Set(['זין', 'חרא', 'זבל', 'סתום', 'ערס', 'sex', 'dick']);
const norm = (s) => String(s || '').toLowerCase().replace(/[\u0591-\u05C7]/g, '').replace(/[״"'`׳.\-_*!?,]/g, '');
export function findOffensive(text) {
  const n = norm(text);
  const compact = n.replace(/\s+/g, '');
  const tokens = n.split(/[^a-z\u05d0-\u05ea]+/).filter(Boolean);
  for (const w of WORDS) {
    const nw = norm(w);
    if (SHORT_EXACT.has(nw)) { if (tokens.some((t) => t === nw || t === 'ה' + nw || t === 'ו' + nw)) return w; continue; }
    if (nw.includes(' ')) { if (n.includes(nw)) return w; continue; }
    if (tokens.some((t) => t.startsWith(nw) || t.slice(1).startsWith(nw)) || (nw.length >= 5 && compact.includes(nw))) return w;
  }
  return null;
}
const LIMITS = { name: 90, city: 40, address: 120, roshYeshiva: 80, email: 80, website: 200, regLink: 200, link: 300 };
// מחזיר הודעת שגיאה בעברית, או null אם הכול תקין
export function validateShared(data) {
  for (const [k, max] of Object.entries(LIMITS)) {
    const v = data[k];
    if (v == null || v === '') continue;
    if (String(v).length > max) return `השדה ארוך מדי (${k}).`;
    if (/<|>|javascript:/i.test(v)) return 'נמצאו תווים לא חוקיים.';
  }
  for (const k of ['website', 'regLink', 'link']) if (data[k] && !/^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(data[k])) return 'כתובת האתר/הקישור אינה תקינה.';
  if (data.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) return 'כתובת הדוא"ל אינה תקינה.';
  for (const p of data.phones || []) if (!/^[\d\s+\-()]{7,20}$/.test(p)) return `מספר הטלפון "${p}" אינו תקין (ספרות בלבד).`;
  const all = ['name', 'city', 'address', 'roshYeshiva', 'email', 'website', 'regLink', 'link'].map((k) => data[k] || '').join(' ');
  const bad = findOffensive(all);
  if (bad) return 'הטקסט כולל מילים שאינן מתאימות למערכת משותפת. אם זו טעות – אפשר לפנות למנהל המערכת.';
  return null;
}
