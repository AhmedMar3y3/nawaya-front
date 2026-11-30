import React, { useState } from 'react';
import { API_BASE_URL } from '../constants';
import { CalendarIcon } from './icons';
import EmptyState from './EmptyState';
import PublicServiceDialog from './PublicServiceDialog';

const fields = [
  { name: 'name', label: 'الاسم', type: 'text', max: 255, autoComplete: 'name' },
  { name: 'email', label: 'البريد الإلكتروني', type: 'email', max: 255, autoComplete: 'email' },
  { name: 'phone', label: 'رقم الهاتف', type: 'tel', max: 32, autoComplete: 'tel' },
  { name: 'message', label: 'تفاصيل الورشة', type: 'textarea', max: 4000, autoComplete: 'off' },
];

export default function PrivateWorkshopRequestModal({ onClose }: { onClose: () => void }) {
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [feedback, setFeedback] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setErrors({});
    setFeedback('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setSending(true);
    try {
      const response = await fetch(API_BASE_URL + '/api/drhope/workshop-requests', {
        method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (response.status === 429) {
        setFeedback('أُرسلت عدة طلبات خلال وقت قصير. انتظري دقيقة ثم حاولي مجددًا.');
        return;
      }
      const result = await response.json();
      if (response.status === 422) {
        setErrors(result.errors || {});
        setFeedback('راجعي الحقول المحددة ثم أعيدي الإرسال.');
        return;
      }
      if (!response.ok || result.key !== 'success') throw new Error();
      setSent(true);
    } catch {
      setFeedback('تعذّر إرسال الطلب. حاولي مجددًا.');
    } finally {
      setSending(false);
    }
  }

  return <PublicServiceDialog title="طلب ورشة خاصة" description="أرسلي تفاصيل الورشة ليتمكن فريق نوايا من التواصل معك."
    Icon={CalendarIcon} onClose={onClose}>
    {sent ? <div className="p-6 text-center flex flex-col items-center"><div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mb-6 border-2 border-green-500/30 text-3xl text-green-400">✓</div><h3 className="text-xl font-bold text-white mb-4">تم إرسال طلب الورشة</h3><button type="button" onClick={onClose} className="mt-2 py-3 px-10 rounded-xl bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold text-sm shadow-lg">إغلاق</button></div> :
    <form onSubmit={submit} className="space-y-5" aria-busy={sending}>
    {fields.map(field => {
      const error = errors[field.name]?.[0];
      const props = {
        id: `private-${field.name}`, name: field.name, required: true, maxLength: field.max,
        'aria-invalid': Boolean(error), 'aria-describedby': error ? `private-${field.name}-error` : undefined,
        className: 'w-full p-3 bg-black/20 border border-white/10 rounded-xl focus:ring-2 focus:ring-fuchsia-500 focus:border-transparent text-white placeholder-slate-400 transition-all',
      };
      return <div key={field.name} data-wide={field.type === 'textarea' || field.name === 'name'}>
        <label htmlFor={props.id} className="block mb-2 text-sm font-bold text-fuchsia-300">{field.label}</label>
        {field.type === 'textarea' ? <textarea {...props} rows={5} dir="auto" /> :
          <input {...props} type={field.type} autoComplete={field.autoComplete} dir={field.type === 'text' ? 'auto' : 'ltr'} pattern={field.type === 'tel' ? '.*[0-9٠-٩۰-۹].*' : undefined} />}
        {error && <p id={`private-${field.name}-error`} className="mt-2 text-sm text-red-300">{error}</p>}
      </div>;
    })}
    {feedback && <p role="alert" className="text-sm text-red-300 bg-red-900/20 p-2 rounded text-center border border-red-500/20">{feedback}</p>}
    <footer data-wide="true"><button type="submit" disabled={sending} className="bg-theme-gradient-btn rounded-xl px-5 py-3 font-bold text-white disabled:opacity-50">{sending ? 'جارٍ الإرسال…' : 'إرسال الطلب'}</button></footer>
    </form>}
  </PublicServiceDialog>;
}
