import React, { useEffect, useState } from 'react';
import { PushState, getPushState, enablePush, disablePush } from '../pushNotifications';

/** بطاقة «تنبيهات Dr. Hope» في الملف الشخصي. لا تظهر إن لم يجهّزها الخادم أو لم يدعمها المتصفح. */
const PushToggle: React.FC = () => {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    getPushState().then((s) => { if (alive) setState(s); });
    return () => { alive = false; };
  }, []);

  if (!state || state === 'unsupported' || state === 'unavailable') return null;

  const turnOn = async () => {
    setBusy(true); setError('');
    try {
      const ok = await enablePush();
      if (!ok) setError('تعذّر تفعيل التنبيهات. تأكدي من السماح بها ثم حاولي مرة أخرى.');
      setState(await getPushState());
    } catch {
      setError('تعذّر تفعيل التنبيهات. حاولي مرة أخرى.');
    } finally { setBusy(false); }
  };
  const turnOff = async () => {
    setBusy(true); setError('');
    try { await disablePush(); } finally { setState(await getPushState()); setBusy(false); }
  };

  let text = 'يصلكِ تنبيه قبل البث المباشر، وعند نزول تسجيل أو ملف جديد.';
  if (state === 'enabled') text = 'التنبيهات مفعّلة على هذا الجهاز.';
  if (state === 'needs-install') text = 'لتفعيل التنبيهات على الآيفون، أضيفي Dr. Hope إلى الشاشة الرئيسية ثم افتحيه من أيقونته.';
  if (state === 'denied') text = 'التنبيهات محظورة من إعدادات المتصفح. فعّليها من إعدادات الموقع ثم حدّثي الصفحة.';

  return (
    <div dir="rtl" className="rounded-xl border border-fuchsia-500/30 bg-white/5 p-4 flex items-center gap-3" role="region" aria-label="التنبيهات">
      <div className="flex-1 min-w-0">
        <p className="font-bold text-white text-sm">تنبيهات Dr. Hope</p>
        <p className="text-slate-300 text-xs mt-0.5 leading-relaxed">{text}</p>
        {error && <p className="text-fuchsia-300 text-xs mt-1">{error}</p>}
      </div>
      {state === 'disabled' && (
        <button type="button" onClick={turnOn} disabled={busy}
          className="flex-shrink-0 rounded-full bg-gradient-to-l from-pink-600 to-purple-700 text-white text-xs font-bold px-4 py-2 disabled:opacity-60">
          {busy ? '...' : 'فعّلي التنبيهات'}
        </button>
      )}
      {state === 'enabled' && (
        <button type="button" onClick={turnOff} disabled={busy}
          className="flex-shrink-0 rounded-full border border-fuchsia-400/60 text-fuchsia-200 text-xs font-bold px-4 py-2 disabled:opacity-60">
          {busy ? '...' : 'إيقاف'}
        </button>
      )}
    </div>
  );
};

export default PushToggle;
