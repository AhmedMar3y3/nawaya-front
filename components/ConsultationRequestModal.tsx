
import React, { useState } from 'react';
import { CloseIcon, ChatBubbleIcon } from './icons';
import { useUser } from '../context/UserContext';

interface ConsultationRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onRequestLogin: () => void;
}

const ConsultationRequestModal: React.FC<ConsultationRequestModalProps> = ({ isOpen, onClose, onSuccess, onRequestLogin }) => {
  const { currentUser, addConsultationRequest, drhopeData } = useUser();
  const [subject, setSubject] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [closedByServer, setClosedByServer] = useState(false);
  const showClosedMessage = closedByServer || !drhopeData.consultationSettings?.consultationsEnabled;

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) {
      setError('يرجى كتابة موضوع الاستشارة.');
      return;
    }
    if (!currentUser) {
      setError('حدث خطأ. يرجى تسجيل الدخول مرة أخرى.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const result = await addConsultationRequest(currentUser.id, subject);
      if (result.success) {
        onSuccess();
      } else {
        // Check if the error message indicates consultations are closed
        const errorMsg = result.message || '';
        if (errorMsg.includes('مغلق') || errorMsg.includes('غير متاح') || errorMsg.includes('closed') || errorMsg.includes('unavailable')) {
          setClosedByServer(true);
        } else {
          setError(result.message || 'فشل إرسال الطلب');
        }
      }
    } catch (e) {
      setError('حدث خطأ غير متوقع');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="nawaya-modal-backdrop fixed inset-0 bg-black/80 flex justify-center items-center z-50 p-4 backdrop-blur-sm">
      <div
        role="dialog" aria-modal="true" aria-label="طلب استشارة" className="nawaya-modal-panel nawaya-service-panel rounded-2xl shadow-2xl w-full max-w-lg border border-fuchsia-500/30 flex flex-col animate-fade-in-up"
      >
        <header className="p-5 flex justify-between items-center border-b border-white/10 bg-black/20">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <ChatBubbleIcon className="w-6 h-6 text-fuchsia-400" />
            {showClosedMessage ? 'استشارة خاصة' : 'طلب استشارة خاصة'}
          </h2>
          <button onClick={onClose} aria-label="إغلاق" className="p-2 rounded-full hover:bg-white/10 transition-colors"><CloseIcon className="w-6 h-6" /></button>
        </header>

        {showClosedMessage ? (
          <div className="p-10 text-center flex flex-col items-center">
            <div className="w-20 h-20 bg-yellow-500/10 rounded-full flex items-center justify-center mb-6 border-2 border-yellow-500/30">
              <svg className="w-10 h-10 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-4">الاستشارات غير متاحة حالياً</h3>
            <p className="text-slate-300 text-sm max-w-md mx-auto leading-relaxed mb-2">
              نعتذر منك، إذ استقبال طلبات الاستشارات الخاصة مغلق في الوقت الحالي. نأمل منك متابعتنا وتنتظر لحين فتح قبول استقبال الطلبات.
            </p>
            <p className="text-xs text-slate-400 mb-6">
              تابع معنا على الواصل الاجتماعي لمعرفة موعد فتح القبول
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 py-3 px-10 rounded-xl bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold text-sm transition-all transform hover:scale-105 shadow-lg"
            >
              فهمت ذلك، شكراً لك
            </button>
          </div>
        ) : !currentUser ? (
          <div className="nawaya-consultation-gate">
            <ChatBubbleIcon className="h-10 w-10 text-fuchsia-300" />
            <h3>ابدئي طلب الاستشارة من حسابك</h3>
            <p>تابعي رد الفريق وموعد الاستشارة من ملفك الشخصي.</p>
            <button type="button" onClick={onRequestLogin} className="bg-theme-gradient-btn rounded-xl px-6 py-3 font-bold text-white">تسجيل الدخول</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div className="text-sm text-center text-slate-300 bg-white/5 p-4 rounded-xl border border-white/10">
              <p>سيتم مراجعة طلبك والموافقة عليه من قبل الإدارة، ثم إرسال تفاصيل الدفع والموعد إليك.</p>
            </div>

            <div>
              <label htmlFor="subject" className="block mb-2 text-sm font-bold text-fuchsia-300">موضوع الاستشارة</label>
              <textarea
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                rows={5}
                maxLength={2000}
                className="w-full p-3 bg-black/20 border border-white/10 rounded-xl focus:ring-2 focus:ring-fuchsia-500 focus:border-transparent text-white placeholder-slate-400 transition-all"
                placeholder="اكتب هنا شرحاً موجزاً لموضوع الاستشارة التي ترغب بها..."
                required
              />
            </div>

            {error && <p className="text-sm text-red-300 bg-red-900/20 p-2 rounded text-center border border-red-500/20">{error}</p>}

            <footer className="pt-2 flex justify-end gap-3">
              <button type="button" onClick={onClose} className="py-2.5 px-6 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-bold text-sm transition-colors" disabled={isLoading}>إلغاء</button>
              <button
                type="submit"
                disabled={isLoading}
                className={`py-2.5 px-8 rounded-xl bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold text-sm shadow-lg shadow-purple-900/40 transition-all transform ${isLoading ? 'opacity-70 cursor-not-allowed' : 'hover:scale-105'}`}
              >
                {isLoading ? 'جاري الإرسال...' : 'إرسال الطلب'}
              </button>
            </footer>
          </form>
        )}
      </div>
    </div>
  );
};

export default ConsultationRequestModal;
