// הגדרות Firebase – יעודכנו לאחר הקמת הפרויקט.
// כל עוד apiKey מתחיל ב-REPLACE האתר רץ במצב הדגמה (נתונים בזיכרון בלבד).
export const firebaseConfig = {
  apiKey: 'AIzaSyCKDV-8Avmu61rMx5YcxaE-ZZ7Hxbgy37I',
  authDomain: 'yeshivot-sansana.firebaseapp.com',
  projectId: 'yeshivot-sansana',
  storageBucket: 'yeshivot-sansana.firebasestorage.app',
  messagingSenderId: '694965380991',
  appId: '1:694965380991:web:c474ce75c72a63157d5c4a',
};

// מנהל המערכת מזוהה לפי טביעת SHA-256 של כתובת המייל, כדי שהכתובת לא תופיע בקוד הציבורי.
export const ADMIN_EMAIL_SHA256 = 'ca1a70a025186d92fd2b7766d825f9f2eaaaa892f11908cc74a6563936835a4d';

// Google Maps (פרויקט נפרד yeshivot-maps). המפתח מוגבל לאתר dodshai-del.github.io ול-Maps JavaScript API בלבד,
// עם תקרה של 1,000 טעינות ביום. מעבר ל-10,000 טעינות בחודש האתר עובר אוטומטית למפה החינמית.
export const MAPS_API_KEY = 'AIzaSyCeUJnix2WwGxzHX_jUPk1bHLmWDnuV2QU';
export const MAPS_MONTHLY_LIMIT = 10000;
export const MAPS_ALERT_AT = 9800;
