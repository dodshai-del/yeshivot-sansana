// שכבת נתונים: Firebase (Firestore + Auth) או מצב הדגמה מקומי בזיכרון (לבדיקות בלבד)
// כל הפעולות עובדות לפי נתיב: 'yeshivot', 'households/abc/notes' וכו'.
import { firebaseConfig } from './firebase-config.js?v=1798054370';

const FB_VER = '10.14.1';
export const isDemo = !firebaseConfig || !firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith('REPLACE') || (typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('demo'));
export const INC = (n) => ({ __inc: n });
export const UNION = (...v) => ({ __union: v });
const clean = (o) => JSON.parse(JSON.stringify(o, (k, v) => (v === undefined ? null : v)));

class DemoStore {
  constructor() { this.cols = new Map(); this.subs = new Map(); this.docSubs = new Map(); this.user = null; this.authCbs = new Set(); this.seq = 1; this.kind = 'demo'; }
  col(p) { if (!this.cols.has(p)) this.cols.set(p, new Map()); return this.cols.get(p); }
  split(path) { const i = path.lastIndexOf('/'); return [path.slice(0, i), path.slice(i + 1)]; }
  emit(colPath, id) {
    const list = [...this.col(colPath).values()].map((d) => ({ ...d }));
    (this.subs.get(colPath) || new Set()).forEach((cb) => cb(list));
    const dp = `${colPath}/${id}`;
    (this.docSubs.get(dp) || new Set()).forEach((cb) => { const d = this.col(colPath).get(id); cb(d ? { ...d } : null); });
  }
  subscribe(colPath, cb) { if (!this.subs.has(colPath)) this.subs.set(colPath, new Set()); this.subs.get(colPath).add(cb); cb([...this.col(colPath).values()].map((d) => ({ ...d }))); return () => this.subs.get(colPath).delete(cb); }
  subscribeDoc(path, cb) { if (!this.docSubs.has(path)) this.docSubs.set(path, new Set()); this.docSubs.get(path).add(cb); const [c, id] = this.split(path); const d = this.col(c).get(id); cb(d ? { ...d } : null); return () => this.docSubs.get(path).delete(cb); }
  async get(path) { const [c, id] = this.split(path); const d = this.col(c).get(id); return d ? { ...d } : null; }
  apply(cur, patch) {
    const out = { ...cur };
    for (const [k, v] of Object.entries(patch)) {
      if (v && typeof v === 'object' && '__inc' in v) out[k] = (out[k] || 0) + v.__inc;
      else if (v && typeof v === 'object' && '__union' in v) out[k] = [...new Set([...(out[k] || []), ...v.__union])];
      else if (v && typeof v === 'object' && !Array.isArray(v) && cur[k] && typeof cur[k] === 'object' && !Array.isArray(cur[k])) out[k] = this.apply(cur[k], v);
      else out[k] = v;
    }
    return out;
  }
  async set(path, obj, merge = false) { const [c, id] = this.split(path); const cur = this.col(c).get(id) || {}; this.col(c).set(id, { ...(merge ? this.apply(cur, obj) : this.apply({}, obj)), id }); this.emit(c, id); }
  async add(colPath, obj) { const id = `d${Date.now()}${this.seq++}`; await this.set(`${colPath}/${id}`, obj); return id; }
  async update(path, patch) { return this.set(path, patch, true); }
  async remove(path) { const [c, id] = this.split(path); this.col(c).delete(id); this.emit(c, id); }
  onAuth(cb) { this.authCbs.add(cb); cb(this.user); }
  async signIn(email = 'admin@demo.local', name = 'מנהל (הדגמה)') { this.user = { uid: 'u_' + email.split('@')[0], email, displayName: name, photoURL: '' }; this.authCbs.forEach((cb) => cb(this.user)); }
  async signOut() { this.user = null; this.authCbs.forEach((cb) => cb(null)); }
  now() { return new Date().toISOString(); }
}

class FirebaseStore {
  constructor() { this.kind = 'firebase'; }
  async init() {
    const base = `https://www.gstatic.com/firebasejs/${FB_VER}`;
    const [{ initializeApp }, auth, fs] = await Promise.all([import(`${base}/firebase-app.js`), import(`${base}/firebase-auth.js`), import(`${base}/firebase-firestore.js`)]);
    this.A = auth; this.F = fs;
    const app = initializeApp(firebaseConfig);
    this.auth = auth.getAuth(app);
    this.auth.languageCode = 'he';
    try { this.db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
    catch (e) { this.db = fs.getFirestore(app); }
    try { await auth.getRedirectResult(this.auth); } catch (e) { console.warn(e); }
  }
  conv(obj) {
    const out = {};
    for (const [k, v] of Object.entries(clean(obj))) {
      if (v && typeof v === 'object' && '__inc' in v) out[k] = this.F.increment(v.__inc);
      else if (v && typeof v === 'object' && '__union' in v) out[k] = this.F.arrayUnion(...v.__union);
      else if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = this.conv(v);
      else out[k] = v;
    }
    return out;
  }
  subscribe(colPath, cb, onErr) {
    const { collection, onSnapshot } = this.F;
    return onSnapshot(collection(this.db, colPath), (s) => cb(s.docs.map((d) => ({ ...d.data(), id: d.id }))), (e) => { console.warn(colPath, e.code); onErr && onErr(e); });
  }
  subscribeDoc(path, cb, onErr) {
    const { doc, onSnapshot } = this.F;
    return onSnapshot(doc(this.db, path), (s) => cb(s.exists() ? { ...s.data(), id: s.id } : null), (e) => { console.warn(path, e.code); onErr && onErr(e); });
  }
  async get(path) { const { doc, getDoc } = this.F; try { const s = await getDoc(doc(this.db, path)); return s.exists() ? { ...s.data(), id: s.id } : null; } catch (e) { return null; } }
  async set(path, obj, merge = false) { const { doc, setDoc } = this.F; await setDoc(doc(this.db, path), this.conv(obj), { merge }); }
  async add(colPath, obj) { const { collection, addDoc } = this.F; const r = await addDoc(collection(this.db, colPath), this.conv(obj)); return r.id; }
  async update(path, patch) { return this.set(path, patch, true); }
  async remove(path) { const { doc, deleteDoc } = this.F; await deleteDoc(doc(this.db, path)); }
  onAuth(cb) { this.A.onAuthStateChanged(this.auth, (u) => cb(u)); }
  async signIn() {
    const p = new this.A.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    // חלון קופץ בלבד: הפניה (redirect) לא עובדת באמינות באתר שאינו מאוחסן ב-Firebase (חסימת אחסון צד שלישי בדפדפנים)
    try { await this.A.signInWithPopup(this.auth, p); }
    catch (e) {
      if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return;
      if (e.code === 'auth/popup-blocked') { const err = new Error('הדפדפן חסם את חלון הכניסה של Google. אפשרו חלונות קופצים לאתר הזה ונסו שוב.'); err.code = ''; throw err; }
      throw e;
    }
  }
  async signOut() { await this.A.signOut(this.auth); }
  now() { return new Date().toISOString(); }
}

export async function createStore() {
  if (isDemo) return new DemoStore();
  const s = new FirebaseStore();
  await s.init();
  return s;
}
