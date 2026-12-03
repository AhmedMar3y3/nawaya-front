import { API_BASE_URL, API_ENDPOINTS } from './constants';

/**
 * ذاكرة التثبيت وإحصاء التثبيتات.
 * - INSTALLED_KEY: علامة على هذا الجهاز فقط (تُمسح إن حُذف التطبيق وأُفرغت بيانات المتصفح، ولا تنتقل لجهاز آخر).
 * - trackInstall: يرسل حدثًا بسيطًا للخادم (إن كانت النقطة جاهزة) ليُحسب كل جهاز مرة واحدة.
 */
export const INSTALLED_KEY = 'drhope_installed';
const DEVICE_KEY = 'drhope_device_id';
const SENT_PREFIX = 'drhope_install_sent_';

const safeGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

export const markInstalled = () => safeSet(INSTALLED_KEY, String(Date.now()));

const deviceId = () => {
  let id = safeGet(DEVICE_KEY);
  if (!id) {
    id = (crypto as any)?.randomUUID ? crypto.randomUUID() : `d${Date.now()}${Math.random().toString(36).slice(2)}`;
    safeSet(DEVICE_KEY, id);
  }
  return id;
};

const platform = () => {
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'other';
};

export type InstallSource = 'appinstalled' | 'standalone-open' | 'manual-confirm';

/** يرسل مرة واحدة لكل (مصدر) على كل جهاز. الفشل صامت ولا يؤثر على التطبيق. */
export const trackInstall = (source: InstallSource) => {
  if (safeGet(SENT_PREFIX + source)) return;
  try {
    const body = JSON.stringify({ device_id: deviceId(), platform: platform(), source });
    fetch(`${API_BASE_URL}${API_ENDPOINTS.PWA_INSTALL}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true,
    }).then((r) => { if (r.ok) safeSet(SENT_PREFIX + source, '1'); }).catch(() => { /* ignore */ });
  } catch { /* ignore */ }
};
