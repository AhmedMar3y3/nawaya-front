import { API_BASE_URL, API_ENDPOINTS } from './constants';

/**
 * إشعارات الجوال (Web Push).
 * المفتاح العام (VAPID) يأتي من متغير البيئة VITE_VAPID_PUBLIC_KEY أو من الخادم (GET /api/push/vapid-key).
 * إن لم يتوفر المفتاح فالميزة غير متاحة ولا تظهر أي واجهة.
 */

export type PushState =
  | 'unsupported'   // المتصفح لا يدعمها
  | 'unavailable'   // الخادم لم يجهّزها بعد (لا مفتاح)
  | 'needs-install' // آيفون: يلزم إضافة الموقع للشاشة الرئيسية أولًا
  | 'denied'        // رفضتها المشتركة من إعدادات المتصفح
  | 'enabled'
  | 'disabled';

const ENABLED_KEY = 'drhope_push_enabled';
let cachedKey: string | null | undefined;

const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const supportsPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const getVapidKey = async (): Promise<string | null> => {
  if (cachedKey !== undefined) return cachedKey;
  const fromEnv = (import.meta as any).env?.VITE_VAPID_PUBLIC_KEY as string | undefined;
  if (fromEnv) return (cachedKey = fromEnv);
  try {
    const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.PUSH.VAPID_KEY}`);
    if (!res.ok) return (cachedKey = null);
    const data = await res.json();
    const key = data?.public_key || data?.publicKey || data?.key || data?.data?.public_key || data?.data?.publicKey;
    return (cachedKey = typeof key === 'string' && key ? key : null);
  } catch {
    return (cachedKey = null);
  }
};

const urlBase64ToUint8Array = (base64: string) => {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

const authHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
  try {
    const token = localStorage.getItem('auth_token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  } catch { /* ignore */ }
  return headers;
};

export const getPushState = async (): Promise<PushState> => {
  if (!supportsPush()) return isIOS() && !isStandalone() ? ((await getVapidKey()) ? 'needs-install' : 'unavailable') : 'unsupported';
  if (!(await getVapidKey())) return 'unavailable';
  if (Notification.permission === 'denied') return 'denied';
  try {
    const reg = await navigator.serviceWorker.getRegistration('/');
    const sub = await reg?.pushManager.getSubscription();
    if (sub && Notification.permission === 'granted') return 'enabled';
  } catch { /* ignore */ }
  return 'disabled';
};

/** تفعيل التنبيهات: طلب الإذن، ثم الاشتراك، ثم إرسال الاشتراك للخادم. ترجع true عند النجاح. */
export const enablePush = async (): Promise<boolean> => {
  const key = await getVapidKey();
  if (!key || !supportsPush()) return false;
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return false;
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key) as unknown as BufferSource,
    });
  }
  const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.PUSH.SUBSCRIBE}`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(sub.toJSON()),
  });
  if (!res.ok) {
    await sub.unsubscribe().catch(() => {});
    return false;
  }
  try { localStorage.setItem(ENABLED_KEY, '1'); } catch { /* ignore */ }
  return true;
};

export const disablePush = async (): Promise<void> => {
  try {
    const reg = await navigator.serviceWorker.getRegistration('/');
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await fetch(`${API_BASE_URL}${API_ENDPOINTS.PUSH.UNSUBSCRIBE}`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => {});
      await sub.unsubscribe();
    }
  } finally {
    try { localStorage.removeItem(ENABLED_KEY); } catch { /* ignore */ }
  }
};
