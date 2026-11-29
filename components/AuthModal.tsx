import './public-dialog.css';

import React, { useState, useEffect, useId, useRef } from 'react';
import axios from 'axios';
import { CloseIcon, ShieldCheckIcon, UserIcon, InformationCircleIcon, CheckIcon, ExclamationCircleIcon, LoginIcon, ArrowLeftIcon } from './icons';
import { User, Country } from '../types';
import { useUser } from '../context/UserContext';
import { useEnglishOnlyInputV2 } from '../hooks/useEnglishOnlyInput';
import { API_BASE_URL, API_ENDPOINTS } from '../constants';


interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User, message?: string) => void;
  isClosable?: boolean;
  onBack?: () => void;
  showRegisterView?: boolean;
  loginOnlyTitle?: string;
  loginButtonText?: string;
  initialView?: 'login' | 'register'; // New prop
}

type AuthView = 'login' | 'register';

// Helper functions for masking
const maskEmail = (email: string): string => {
  const [localPart, domain] = email.split('@');
  if (!domain) return '***';
  const [domainName, tld] = domain.split('.');
  const maskedLocal = localPart.length > 2 ? `${localPart.substring(0, 2)}****` : `${localPart[0]}****`;
  const maskedDomain = domainName.length > 1 ? `${domainName[0]}****` : '****';
  return `${maskedLocal}@${maskedDomain}.${tld}`;
};

const maskPhoneNumber = (phone: string): string => {
  const match = phone.match(/^(\+\d{1,3})(.+)$/);
  if (match) {
    const [, countryCode, numberPart] = match;
    const cleanNumber = numberPart.replace(/\D/g, '');

    if (cleanNumber.length > 5) {
      const firstTwo = cleanNumber.substring(0, 2);
      const lastThree = cleanNumber.substring(cleanNumber.length - 3);
      const countryCodeNoPlus = countryCode.replace('+', '');
      return `(${countryCodeNoPlus}+) ${firstTwo}****${lastThree}`;
    }
  }
  if (phone.length > 7) {
    return `${phone.substring(0, phone.length - 7)}****${phone.substring(phone.length - 3)}`;
  }
  return '****';
};

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess, isClosable = true, onBack, showRegisterView = true, loginOnlyTitle, loginButtonText = 'دخول', initialView = 'login' }) => {
  const { login, register, checkRegistrationAvailability, findUserByCredential, checkAndClaimPendingGifts } = useUser();
  const [view, setView] = useState<AuthView>(initialView);

  // Local countries state
  const [countries, setCountries] = useState<Country[]>([]);
  const [countriesLoading, setCountriesLoading] = useState(true);

  // Form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail, emailWarning] = useEnglishOnlyInputV2('');
  const [phone, setPhone] = useState('');
  const [selectedCountryCode, setSelectedCountryCode] = useState('');
  const [isVerified, setIsVerified] = useState(false);

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loginHint, setLoginHint] = useState<{ type: 'email' | 'phone'; value: string } | null>(null);

  // Fetch countries using axios
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        setCountriesLoading(true);
        const response = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.GENERAL.COUNTRIES}`);

        if (response.data.key === 'success' && Array.isArray(response.data.data)) {
          setCountries(response.data.data);

        } else {

        }
      } catch (error) {

      } finally {
        setCountriesLoading(false);
      }
    };

    if (isOpen) {
      fetchCountries();
    }
  }, [isOpen]);


  useEffect(() => {
    // Reset state when modal is opened/closed
    if (isOpen) {
      setError('');
      setInfo('');
      setLoginHint(null);
      setIsVerified(false);
      setView(initialView); // Use the initialView prop
    }
  }, [isOpen, initialView]);

  const dialogTitleId = useId();
  const [submitting, setSubmitting] = useState(false);
  const submitInFlight = useRef(false);
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement;
    dialog.current?.focus();
    return () => {
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [isOpen]);

  function handleDialogKeys(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && isClosable) {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]'
    )).filter(element => element.tabIndex >= 0 && element.getClientRects().length > 0);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === event.currentTarget)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  if (!isOpen) return null;

  const fullPhoneNumber = selectedCountryCode === 'OTHER' ? phone : selectedCountryCode + phone;

  const handleCredentialBlur = (type: 'email' | 'phone', value: string) => {
    setLoginHint(null);
    if (view !== 'login' || !value) return;

    const user = findUserByCredential(type, value);
    if (user) {
      if (type === 'email') {
        setLoginHint({ type: 'phone', value: maskPhoneNumber(user.phone) });
      } else {
        setLoginHint({ type: 'email', value: maskEmail(user.email) });
      }
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!isVerified) {
      setError('يرجى تأكيد أنك لست برنامج روبوت.');
      return;
    }

    const nameParts = fullName.trim().split(/\s+/);
    if (nameParts.length < 2) {
      setError('يرجى إدخال الاسم الثنائي على الأقل (الاسم الأول واسم العائلة).');
      return;
    }

    if (!selectedCountryCode) {
      setError('يرجى اختيار كود الدولة أولاً.');
      return;
    }

    // Simple length check - usually 8+ digits for most countries
    if (phone.length < 8) {
      setError('رقم الهاتف يبدو قصيراً جداً. يرجى التأكد من صحته.');
      return;
    }

    // 1. إذا كان البريد ورقم الهاتف مسجلين بالفعل في قاعدة البيانات، نوصله مباشرة (تسجيل دخول) بدلاً من إنشاء حساب مكرر
    const loginResult = await login(email, fullPhoneNumber);
    if (loginResult.user) {
      const claimedCount = checkAndClaimPendingGifts(loginResult.user);
      onSuccess(loginResult.user, 'هذا الحساب مسجل بالفعل، تم تسجيل دخولك بنجاح.');
      return;
    }

    if (loginResult.error === 'concurrent_session') {
      setError('هذا الحساب مسجل دخوله حالياً على جهاز آخر. يرجى تسجيل الخروج أولاً.');
      return;
    }

    // 2. إذا لم يكن الحساب مسجلاً، نتابع إنشاء الحساب
    // Find the selected country to get its ID
    const selectedCountry = countries.find(c => c.code === selectedCountryCode);
    if (!selectedCountry) {
      setError('يرجى اختيار دولة صحيحة.');
      return;
    }

    // Call register API
    const result = await register(fullName, email, fullPhoneNumber, selectedCountry.id);

    if (result.user) {
      // Auto-claim gifts on registration based on phone number
      const claimedCount = checkAndClaimPendingGifts(result.user);
      onSuccess(result.user, result.message);
    } else {
      const errorMsg = result.error || '';
      if (errorMsg.includes('البريد') || errorMsg.toLowerCase().includes('email')) {
        setError('البريد الإلكتروني مسجل لدينا بالفعل برقم هاتف آخر. يرجى التأكد من رقم الهاتف أو تسجيل الدخول.');
      } else if (errorMsg.includes('الهاتف') || errorMsg.toLowerCase().includes('phone') || errorMsg.includes('رقم')) {
        setError('رقم الهاتف مسجل لدينا بالفعل ببريد إلكتروني آخر. يرجى التأكد من البريد الإلكتروني أو تسجيل الدخول.');
      } else {
        setError(errorMsg || 'فشل إنشاء الحساب');
      }
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    const result = await login(email, fullPhoneNumber);
    if (result.user) {
      // Auto-claim gifts on login based on phone number
      const claimedCount = checkAndClaimPendingGifts(result.user);
      onSuccess(result.user, result.message);
    } else {
      if (result.error === 'concurrent_session') {
        setError('هذا الحساب مسجل دخوله حالياً على جهاز آخر. يرجى تسجيل الخروج أولاً.');
      } else if (result.error === 'email') {
        setError('البريد الإلكتروني صحيح ولكن رقم الهاتف غير مطابق.');
      } else if (result.error === 'phone') {
        setError('رقم الهاتف صحيح ولكن البريد الإلكتروني غير مطابق.');
      } else {
        // Use the error message from the API if available, or fall back to generic
        setError(result.error || 'البريد الإلكتروني أو رقم الهاتف غير صحيح. يرجى المحاولة مرة أخرى أو إنشاء حساب جديد.');
      }
    }
  };

  const isPhoneDisabled = !selectedCountryCode;
  const isOtherCountrySelected = selectedCountryCode === 'OTHER';

  const phoneInputSection = (
    <div>
      <label htmlFor={`${dialogTitleId}-phone`}>رقم الهاتف</label>
      <div className="nawaya-auth-phone">
        <select
          aria-label="رمز الدولة"
          value={selectedCountryCode}
          onChange={e => {
            const newCode = e.target.value;
            setSelectedCountryCode(newCode);
            setLoginHint(null); // Reset hint on country change
            const currentFullPhoneNumber = newCode === 'OTHER' ? phone : newCode + phone;
            handleCredentialBlur('phone', currentFullPhoneNumber);
          }}
          className="nawaya-auth-input"
        >
          <option value="" disabled className="text-gray-500 bg-white" style={{ color: '#6b7280', backgroundColor: 'white' }}>
            {countriesLoading ? 'جاري التحميل...' : 'رمز الدولة'}
          </option>
          {countries.map(country => (
            <option key={country.id} value={country.code} className="text-black bg-white" style={{ color: 'black', backgroundColor: 'white' }}>
              {country.name} (+{country.code})
            </option>
          ))}
        </select>
        <input
          id={`${dialogTitleId}-phone`}
          type="tel"
          autoComplete="tel-national"
          inputMode="tel"
          dir="ltr"
          value={phone}
          onChange={e => {
            let val = e.target.value.replace(/[^0-9]/g, '');
            if (val.startsWith('0')) {
              val = val.replace(/^0+/, '');
              setError('يرجى إدخال الرقم بدون الصفر في البداية');
            } else if (error === 'يرجى إدخال الرقم بدون الصفر في البداية') {
              setError('');
            }
            setPhone(val);
            setLoginHint(null);
          }}
          onBlur={() => handleCredentialBlur('phone', fullPhoneNumber)}
          className="nawaya-auth-input"
          required
          disabled={isPhoneDisabled}
          placeholder={isPhoneDisabled ? "اختر الدولة أولاً" : (isOtherCountrySelected ? "2XXXXXX" : "5XXXXXXX")}
        />
      </div>
      {
        isOtherCountrySelected && (
          <p className="text-sm text-slate-600 mt-2">
            اكتب رقم التليفون مع الكود من غير + و 00
          </p>
        )
      }
    </div >
  );

  const renderLoginRegisterView = () => {
    const isRegister = view === 'register';
    return (
      <>
        <form className="nawaya-auth-form" aria-busy={submitting} onSubmit={async event => {
          event.preventDefault();
          if (submitInFlight.current) return;
          submitInFlight.current = true;
          setSubmitting(true);
          try {
            await (isRegister ? handleRegister(event) : handleLogin(event));
          } catch {
            setError('تعذّر إكمال الطلب. حاولي مرة أخرى.');
          } finally {
            submitInFlight.current = false;
            setSubmitting(false);
          }
        }}>
          {isRegister && (
            <div>
              <label htmlFor={`${dialogTitleId}-name`}>الاسم الكامل</label>
              <input id={`${dialogTitleId}-name`} autoComplete="name" type="text" value={fullName} onChange={e => setFullName(e.target.value)} className="nawaya-auth-input" required />
            </div>
          )}
          <div>
            <label htmlFor={`${dialogTitleId}-email`}>البريد الإلكتروني</label>
            <input
              id={`${dialogTitleId}-email`}
              type="email"
              autoComplete="email"
              dir="ltr"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setLoginHint(null); // Reset hint while typing
              }}
              onBlur={() => handleCredentialBlur('email', email)}
              className="nawaya-auth-input"
              aria-invalid={Boolean(emailWarning)}
              required
            />
            {emailWarning && <p className="text-sm text-red-700 mt-1">الرجاء استخدام الأحرف الإنجليزية فقط في هذا الحقل.</p>}
            {loginHint?.type === 'phone' && (
              <div className="mt-1.5 p-2 bg-slate-100 rounded-md text-sm text-slate-700 flex items-center gap-x-2">
                <InformationCircleIcon className="w-4 h-4 text-purple-800" />
                <span>هل رقم هاتفك هو: <strong className="font-mono text-purple-800 opacity-90">{loginHint.value}</strong>؟</span>
              </div>
            )}
          </div>

          {phoneInputSection}
          {loginHint?.type === 'email' && (
            <div className="mt-2 p-2 bg-slate-100 rounded-md text-sm text-slate-700 flex items-center gap-x-2">
              <InformationCircleIcon className="w-4 h-4 text-purple-800" />
              <span>هل بريدك الإلكتروني هو: <strong className="font-mono text-purple-800 opacity-90">{loginHint.value}</strong>؟</span>
            </div>
          )}


          {isRegister && (
            <div>
              <label className="nawaya-auth-verification">
                <input type="checkbox" checked={isVerified} onChange={() => setIsVerified(!isVerified)} />
                <span>أنا لست برنامج روبوت</span>
              </label>
            </div>
          )}

          {error && <p role="alert" className="nawaya-auth-error"><ExclamationCircleIcon className="h-5 w-5 shrink-0" />{error}</p>}
          {info && <p role="status" className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">{info}</p>}

          <div className="nawaya-auth-action">
            <span aria-hidden="true">{submitting ? 'جارٍ المتابعة…' : isRegister ? 'إنشاء الحساب' : loginButtonText === 'دخول' ? 'تسجيل الدخول' : loginButtonText}</span>
            <button type="submit" className="bg-theme-gradient-btn" aria-label={isRegister ? 'إنشاء الحساب' : loginButtonText}
              title={isRegister ? 'إنشاء الحساب' : loginButtonText} disabled={submitting || (isRegister && !isVerified)}>
              {submitting ? <span className="nawaya-auth-spinner" /> : isRegister ? <CheckIcon className="h-6 w-6" /> : <LoginIcon className="h-6 w-6" />}
            </button>
          </div>
        </form>
      </>
    );
  };

  return (
    <div className="nawaya-modal-backdrop fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-[200] p-4 cursor-pointer" onClick={isClosable ? onClose : undefined}>
      <div
        ref={dialog} tabIndex={-1} onKeyDown={handleDialogKeys}
        role="dialog" aria-modal="true" aria-labelledby={dialogTitleId} className="nawaya-modal-panel nawaya-auth-panel w-full overflow-y-auto cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="nawaya-auth-identity">
          <div className="nawaya-auth-top">
            {onBack && <button type="button" onClick={onBack} aria-label="عودة" title="عودة"><ArrowLeftIcon className="h-5 w-5" /></button>}
            {isClosable && <button type="button" onClick={onClose} aria-label="إغلاق" title="إغلاق"><CloseIcon className="h-5 w-5" /></button>}
          </div>
          <span className="nawaya-auth-emblem" aria-hidden="true"><ShieldCheckIcon className="h-7 w-7" /></span>
          <p className="nawaya-auth-brand">حساب نوايا</p>
          <h2 id={dialogTitleId}>{loginOnlyTitle || (view === 'register' ? 'إنشاء حساب جديد' : 'تسجيل الدخول')}</h2>
          <p className="nawaya-auth-description">تابعي اشتراكاتك وورش العمل من حسابك.</p>
        </div>
        <div className="nawaya-auth-content">
          {showRegisterView && <div className="nawaya-auth-switch" role="group" aria-label="طريقة المتابعة">
            {(['login', 'register'] as const).map(option => <button type="button" key={option} aria-pressed={view === option} disabled={submitting}
              onClick={() => { setView(option); setError(''); setInfo(''); setIsVerified(false); setLoginHint(null); }}>
              {option === 'login' ? <LoginIcon className="h-5 w-5" /> : <UserIcon className="h-5 w-5" />}
              {option === 'login' ? 'تسجيل الدخول' : 'حساب جديد'}
            </button>)}
          </div>}
          {renderLoginRegisterView()}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
