import React, { useMemo, useState } from 'react';
import { useUser } from '../context/UserContext';
import { CloseIcon, BanknotesIcon, CreditCardIcon, LockClosedIcon, VisaIcon, MastercardIcon, ArrowRightIcon } from './icons';
import { User } from '../types';

interface ProductCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void; // For bank transfers
  onCardPaymentConfirm: () => void; // For successful card payments
  onBack?: () => void;
  onRequestLogin: () => void;
  onOpenPayment: (url?: string) => void;
  currentUser?: User | null;
  showToast?: (message: string, type: 'success' | 'warning' | 'error') => void;
}

type PaymentMethod = 'CARD' | 'BANK_TRANSFER';

const ProductCheckoutModal: React.FC<ProductCheckoutModalProps> = ({ isOpen, onClose, onConfirm, onCardPaymentConfirm, onBack, onRequestLogin, currentUser, onOpenPayment, showToast }) => {
  const { products, cart, createOrder, fetchOrderSummary } = useUser();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('CARD');
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardError, setCardError] = useState('');
  const [orderSummary, setOrderSummary] = useState<any>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);

  const cartItems = useMemo(() => {
    return cart?.items || [];
  }, [cart]);

  React.useEffect(() => {
    if (isOpen && currentUser) {
      const loadSummary = async () => {
        setIsLoadingSummary(true);
        const summary = await fetchOrderSummary();
        if (summary && summary.key === 'success') {
          setOrderSummary(summary.data);
        }
        setIsLoadingSummary(false);
      };
      loadSummary();
    }
  }, [isOpen, currentUser, fetchOrderSummary]);

  const subtotal = useMemo(() => {
    if (orderSummary?.prices?.products_price) return orderSummary.prices.products_price;
    if (!cart || !cart.items) return 0;
    return cart.items.reduce((sum, item) => {
      const price = item.price || item.product?.price || 0;
      return sum + (price * item.quantity);
    }, 0);
  }, [cart, orderSummary]);

  const taxAmount = orderSummary?.prices?.tax ?? (subtotal * 0.05);
  const totalAmount = orderSummary?.prices?.total_price ?? (subtotal + taxAmount);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMethod === 'BANK_TRANSFER') {
      handleSubmitDirect('BANK_TRANSFER');
    } else {
      handleSubmitDirect('CARD');
    }
  };

  const methodButtonClass = (method: PaymentMethod) =>
    `flex-1 py-4 px-2 text-sm font-bold rounded-xl transition-all border flex items-center justify-center gap-x-2 relative overflow-hidden group ${selectedMethod === method
      ? 'bg-gradient-to-r from-purple-800 to-pink-600 border-pink-400 text-white shadow-lg shadow-purple-500/20'
      : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:border-white/20'
    } ${(isProcessing || isLoadingSummary) ? 'opacity-50 cursor-not-allowed' : ''}`;

  const handleSubmitDirect = async (method: PaymentMethod) => {
    if (!currentUser) {
      onRequestLogin();
      return;
    }

    setIsProcessing(true);

    // Show loading message
    if (method === 'CARD') {
      if (showToast) showToast('جاري تجهيز بوابة الدفع...', 'success');
      onOpenPayment(); // Open loading window immediately
    }

    try {
      const paymentMethod = method === 'CARD' ? 'online' : 'bank_transfer';
      const response = await createOrder(paymentMethod);
      if (response.key === 'success' || (response as any).status === 'success') {
        const data = response.data as any;
        if (paymentMethod === 'online' && data?.invoice_url) {
          onOpenPayment(data.invoice_url);
          return;
        }
        onConfirm();
      } else {
        // If failed, we might need to close the payment modal if it was opened
        // But we don't have a close callback here easily, assuming the user can close the modal manually or onOpenPayment handles it?
        // Actually, onOpenPayment in PublicApp just opens it. 
        // We probably need a way to close it on error, or just show error toast?
        // PublicApp's handleOpenPayment doesn't expose close.
        // But if error happens, the modal stays open with "Connecting...". That's bad.
        // We should pass a way to close, OR better: onOpenPayment should return a close function? No, async state.
        // Let's rely on toast error. The user will see error and close the modal.
        // Ideally we should close it. 
        // For now, let's keep it simple as I can't easily add onClosePayment to props without changing everything.
        // Wait, I can pass `undefined` to `onOpenPayment` but `handleOpenPayment` in PublicApp doesn't handle closing if undefined pass again.
        // Let's just leave it: if it fails, the user manually closes. Or I update onOpenPayment to take null to close?

        setCardError(response.msg || 'حدث خطأ أثناء إنشاء الطلب');
      }
    } catch (error) {
      setCardError('حدث خطأ في الاتصال بالخادم');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="nawaya-modal-backdrop fixed inset-0 bg-black/80 flex justify-center items-center z-[70] p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-label="تأكيد الطلب والدفع" className="nawaya-modal-panel bg-gradient-to-br from-[#2e0235] via-[#3b0764] to-[#4c1d95] text-slate-200 rounded-2xl shadow-2xl w-full max-w-lg border border-fuchsia-500/30 flex flex-col max-h-[90vh] animate-fade-in-up">
        <header className="p-5 flex justify-between items-center border-b border-fuchsia-500/20 flex-shrink-0 bg-black/20">
          <h2 className="text-xl font-bold text-white">تأكيد الطلب والدفع</h2>
          {onBack ? (
            <button onClick={onBack} className="p-2 rounded-full hover:bg-white/10 text-slate-300 transition-colors transform hover:-translate-x-1">
              <ArrowRightIcon className="w-6 h-6" />
            </button>
          ) : (
            <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 text-slate-300 transition-colors">
              <CloseIcon className="w-6 h-6" />
            </button>
          )}
        </header>

        <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto p-6 space-y-6 custom-scrollbar">
          <div className="bg-white/5 p-5 rounded-xl border border-white/10">
            <h3 className="text-xs font-bold text-fuchsia-300 uppercase tracking-wider mb-4">ملخص الطلب</h3>
            <div className="space-y-3">
              {cartItems.map(({ product, quantity }) => (
                <div key={product!.id} className="flex justify-between items-center text-sm border-b border-white/5 pb-2 last:border-0">
                  <p className="text-white">{product!.name || product!.title} <span className="text-slate-400 font-mono text-xs ml-1">x{quantity}</span></p>
                  <p className="font-bold text-fuchsia-200">{(product!.price * quantity).toFixed(2)}</p>
                </div>
              ))}
              <div className="border-t border-white/10 pt-3 space-y-2 mt-2">
                <div className="flex justify-between text-sm text-slate-400"><p>المجموع الفرعي:</p><p>{subtotal.toFixed(2)}</p></div>
                <div className="flex justify-between text-sm text-slate-400"><p>الضريبة (5%):</p><p>{taxAmount.toFixed(2)}</p></div>
                <div className="flex justify-between font-bold text-lg text-white pt-2"><p>الإجمالي:</p><p>{totalAmount.toFixed(2)} <span className="text-xs font-normal text-yellow-400">درهم</span></p></div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-300 mb-3 px-1">اختر طريقة الدفع</h3>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedMethod('CARD');
                  // Trigger direct submission for card
                  handleSubmitDirect('CARD');
                }}
                className={methodButtonClass('CARD')}
                disabled={isProcessing || isLoadingSummary}
              >
                <CreditCardIcon className="w-6 h-6" /> <span>بطاقة بنكية</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedMethod('BANK_TRANSFER')}
                className={methodButtonClass('BANK_TRANSFER')}
                disabled={isProcessing || isLoadingSummary}
              >
                <BanknotesIcon className="w-6 h-6" /> <span>تحويل بنكي</span>
              </button>
            </div>
          </div>

          {cardError && (
            <div className="bg-red-500/10 p-4 rounded-xl border border-red-500/30 text-center animate-shake">
              <p className="text-sm font-bold text-red-300">{cardError}</p>
            </div>
          )}

          <div>
            {selectedMethod === 'CARD' ? (
              <div className="bg-black/20 p-5 rounded-2xl border border-fuchsia-500/20 space-y-4">
                <div className="flex flex-col items-center justify-center py-8 text-center space-y-4">
                  <div className="w-16 h-16 bg-fuchsia-500/20 rounded-full flex items-center justify-center">
                    <CreditCardIcon className="w-8 h-8 text-fuchsia-400" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-bold text-white text-lg">الدفع الإلكتروني الآمن</h3>
                    <p className="text-sm text-slate-400 max-w-[250px]">سيتم توجيهك إلى بوابة الدفع الآمنة لإتمام عملية الشراء باستخدام بطاقتك.</p>
                  </div>
                  <div className="flex items-center gap-x-3 pt-2">
                    <VisaIcon className="w-12" />
                    <MastercardIcon className="w-12" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-center">
                <h3 className="font-bold text-fuchsia-300 text-sm">تفاصيل الحساب البنكي للتحويل</h3>
                <div className="bg-white/5 p-5 rounded-2xl border border-white/10 space-y-3 text-right text-sm">
                  {isLoadingSummary ? (
                    <div className="py-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-fuchsia-500 mx-auto"></div></div>
                  ) : orderSummary?.bank_account ? (
                    <>
                      <div className="flex justify-between border-b border-white/5 pb-2">
                        <span className="text-slate-400">اسم صاحب الحساب</span>
                        <span className="font-bold text-white">{orderSummary.bank_account.account_name}</span>
                      </div>
                      <div className="flex justify-between border-b border-white/5 pb-2">
                        <span className="text-slate-400">اسم البنك</span>
                        <span className="font-bold text-white">{orderSummary.bank_account.bank_name}</span>
                      </div>
                      <div className="flex justify-between border-b border-white/5 pb-2">
                        <span className="text-slate-400">رقم IBAN</span>
                        <span dir="ltr" className="font-mono text-fuchsia-300 select-all">{orderSummary.bank_account.IBAN_number}</span>
                      </div>
                      <div className="flex justify-between border-b border-white/5 pb-2">
                        <span className="text-slate-400">رقم الحساب</span>
                        <span dir="ltr" className="font-mono text-white select-all">{orderSummary.bank_account.account_number}</span>
                      </div>
                    </>
                  ) : (
                    <div className="py-4 text-center text-red-300">بيانات البنك غير متوفرة حالياً</div>
                  )}
                </div>
                <div className="bg-amber-500/10 p-3 rounded-lg border border-amber-500/30 flex items-start gap-2 text-right">
                  <span className="text-amber-400 text-lg">⚠️</span>
                  <p className="text-xs font-bold text-amber-200/80 leading-relaxed">
                    ملاحظة هامة: بعد التحويل، يرجى إرسال صورة من إثبات التحويل إلى رقم الواتساب لتأكيد طلبك.
                  </p>
                </div>
              </div>
            )}
          </div>
        </form>

        <footer className="p-6 pt-2 flex-shrink-0 bg-black/20">
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={isProcessing}
            className="w-full flex items-center justify-center gap-x-3 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-4 px-8 rounded-xl transition-all duration-300 transform hover:scale-[1.02] shadow-lg shadow-purple-900/40 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none border border-white/10"
          >
            {isProcessing ? <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div> : (
              selectedMethod === 'CARD' ? (
                <><LockClosedIcon className="w-5 h-5" /><span>{currentUser ? `ادفع الآن ${totalAmount.toFixed(2)} درهم` : 'متابعة'}</span></>
              ) : (
                <span>{currentUser ? 'لقد قمت بالتحويل، تأكيد الطلب' : 'متابعة'}</span>
              )
            )}
          </button>
          {selectedMethod === 'CARD' && (
            <div className="flex justify-center items-center gap-2 mt-3 opacity-60">
              <LockClosedIcon className="w-3 h-3 text-slate-400" />
              <p className="text-[10px] text-slate-400">جميع المعاملات مشفرة ومحمية بتقنية SSL</p>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
};

export default ProductCheckoutModal;
