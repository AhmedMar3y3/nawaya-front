
import React, { useRef, useState } from 'react';
import { Workshop, Package } from '../types';
import { CloseIcon, HeartIcon, GiftIcon, UserIcon, PlusCircleIcon, TrashIcon, ArrowRightIcon } from './icons';
import { useUser } from '../context/UserContext';
import { toEnglishDigits, getPackageEffectivePrice, hasGroupPricing, getGroupEffectivePrice, getGroupMinSeats } from '../utils';

interface UnifiedGiftModalProps {
    workshop: Workshop;
    selectedPackage: Package | null;
    onClose: () => void;
    onBack?: () => void;
    onProceed: (data: { type: 'friend' | 'fund'; recipients?: any[]; giftMessage?: string; seats?: number; totalAmount: number; includeSelf?: boolean; tier?: 'individual' | 'group' }) => void;
    initialData?: { type: 'friend' | 'fund'; recipients?: any[]; seats?: number; includeSelf?: boolean; tier?: 'individual' | 'group' };
}

interface Recipient {
    id: number;
    name: string;
    phone: string;
    countryCode: string;
    countryId?: number;
    email: string;
}

const UnifiedGiftModal: React.FC<UnifiedGiftModalProps> = ({ workshop, selectedPackage, onClose, onBack, onProceed, initialData }) => {
    const { countries, currentUser } = useUser();
    const [activeTab, setActiveTab] = useState<'friend' | 'fund'>(initialData?.type || 'friend');

    // Friend Gift State (Multiple individual recipients)
    const [friendRecipients, setFriendRecipients] = useState<Recipient[]>(() => {
        const savedRecipients = initialData?.recipients || [];
        const count = initialData?.tier === 'group'
            ? Math.max(0, getGroupMinSeats(selectedPackage) - 1)
            : Math.max(1, savedRecipients.length);
        return Array.from({ length: count }, (_, index) => {
            const recipient = savedRecipients[index];
            return {
                id: Date.now() + index,
                name: recipient?.name || '',
                phone: recipient?.originalPhone || recipient?.phone || '',
                countryCode: recipient?.countryCode || '',
                countryId: recipient?.countryId,
                email: recipient?.email || ''
            };
        });
    });

    // Fund Gift State - Starts at 0 now
    const [fundSeats, setFundSeats] = useState(initialData?.seats || 0);
    const [error, setError] = useState('');

    const individualPrice = getPackageEffectivePrice(selectedPackage, workshop.price ?? 0);
    const useGroupTier = initialData?.tier === 'group';
    // في المجموعات: صاحبة الحساب تُسأل هل ستشتركين هي أيضًا (إلا إن كانت مشتركة سابقًا في الورشة نفسها فتُحتسب تلقائيًا)
    const [joinSelf, setJoinSelf] = useState<boolean | null>(null);
    const [joinSelfError, setJoinSelfError] = useState(false);
    const joinSelfRef = useRef<HTMLDivElement>(null);
    const alreadyMember = useGroupTier && !!currentUser?.subscriptions.some(sub =>
        sub.workshopId === workshop.id && sub.packageVariant !== 'groups' &&
        sub.status === 'ACTIVE' && !sub.isExpired && !sub.isSuspended && !sub.isPayItForwardDonation
    );
    const mustAskJoinSelf = useGroupTier && !alreadyMember;
    const includeSelf = useGroupTier ? (alreadyMember || joinSelf === true) : initialData?.includeSelf === true;
    const groupUnavailable = useGroupTier && !hasGroupPricing(selectedPackage);
    const groupMin = getGroupMinSeats(selectedPackage);
    const groupLabel = selectedPackage?.groupLabel || 'المجموعات'; // اسم خيار المجموعات كما يُكتب في الداش بورد
    const groupPrice = getGroupEffectivePrice(selectedPackage);

    // --- Friend Logic ---
    // تحسب المشتركة (أو المشتركة سابقًا) مقعدًا واحدًا؛ فإن اختارت «لا» تكون كل المقاعد للصديقات
    const requiredFriends = Math.max(0, groupMin - (includeSelf || joinSelf === null ? 1 : 0));
    const friendsComplete = friendRecipients.length >= requiredFriends && friendRecipients.every(r => r.name.trim() && r.phone.trim() && r.countryId && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim()));

    const answerJoinSelf = (value: boolean) => {
        setJoinSelf(value);
        setJoinSelfError(false);
        setError('');
        const needed = Math.max(0, groupMin - (value ? 1 : 0));
        setFriendRecipients(prev => prev.length >= needed
            ? prev.slice(0, needed)
            : [...prev, ...Array.from({ length: needed - prev.length }, (_, i) => ({ id: Date.now() + 100 + i, name: '', phone: '', countryCode: '', email: '' }))]);
    };

    // عدد أفراد المجموعة يحدده الداش بورد (لا يقل عن 2)؛ هنا فقط صياغة الجملة بالعربية الصحيحة
    const countWord = (n: number, one: string, two: string, few: string, many: string) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`;
    const membersPhrase = countWord(groupMin, 'فرد واحد', 'فردين', 'أفراد', 'فردًا');
    const friendsPhrase = countWord(requiredFriends, 'صديقة واحدة', 'صديقتين', 'صديقات', 'صديقة');
    const filledFriends = friendRecipients.filter(r => r.name.trim() && r.phone.trim() && r.countryId && r.email.trim()).length;
    const groupInfoText = joinSelf === null && mustAskJoinSelf
        ? `المجموعة من ${membersPhrase}. أجيبي عن السؤال أدناه لنعرف عدد الصديقات المطلوب.`
        : `المجموعة من ${membersPhrase}: ${includeSelf ? `أنتِ و${friendsPhrase}` : friendsPhrase}. اكتملت بيانات ${Math.min(filledFriends, requiredFriends)} من ${requiredFriends}.`;

    const addRecipientField = () => {
        setFriendRecipients(prev => [
            ...prev,
            { id: Date.now(), name: '', phone: '', countryCode: '', email: '' }
        ]);
    };

    const removeRecipientField = (id: number) => {
        // في المجموعات يمكن حذف ما زاد عن الحد الأدنى فقط
        if (friendRecipients.length > (useGroupTier ? requiredFriends : 1)) {
            setFriendRecipients(prev => prev.filter(r => r.id !== id));
        }
    };

    const updateRecipient = (id: number, field: keyof Recipient, value: string) => {
        setFriendRecipients(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
    };

    // --- Totals ---
    const countsAsMember = alreadyMember;
    const seatCount = activeTab === 'friend' ? friendRecipients.length + (includeSelf && !countsAsMember ? 1 : 0) : fundSeats;
    const groupApplies = useGroupTier && groupPrice !== null;
    const pricePerSeat = groupApplies ? groupPrice! : individualPrice;
    const totalAmount = seatCount * pricePerSeat;
    const regularTotal = seatCount * individualPrice;

    const handleProceed = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (groupUnavailable) { setError('باقة المجموعات غير متاحة للحجز حالياً. يرجى العودة لاختيار باقة متاحة.'); return; }

        if (activeTab === 'friend') {
            if (mustAskJoinSelf && joinSelf === null) {
                setJoinSelfError(true);
                setError('يرجى الإجابة عن سؤال الاشتراك أولًا.');
                joinSelfRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                return;
            }
            if (useGroupTier && !friendsComplete) { setError(`يرجى إكمال بيانات ${requiredFriends} من الصديقات.`); return; }
            // Validate all fields
            const invalidRecipient = friendRecipients.find(r => !r.name.trim() || !r.phone.trim() || !r.countryId || !r.email.trim());
            if (invalidRecipient || friendRecipients.some(r => !countries.some(c => c.id === r.countryId))) {
                setError('يرجى تعبئة الاسم والبريد الإلكتروني ورقم الواتساب والدولة لجميع الصديقات.');
                return;
            }

            const formattedRecipients = friendRecipients.map(r => {
                const country = countries.find(c => c.id === r.countryId);
                return {
                    name: r.name,
                    whatsapp: r.countryCode === 'OTHER' ? r.phone : r.countryCode + r.phone,
                    countryCode: r.countryCode, // Preserving this
                    originalPhone: r.phone,      // Preserving this
                    email: r.email,              // Pass email
                    countryId: country!.id
                };
            });

            onProceed({
                type: 'friend',
                recipients: formattedRecipients,
                giftMessage: '',
                totalAmount: totalAmount,
                includeSelf,
                tier: useGroupTier ? 'group' : 'individual'
            });
        } else {
            if (fundSeats <= 0) {
                setError('يرجى تحديد مقعد واحد على الأقل للإهداء.');
                return;
            }
            onProceed({
                type: 'fund',
                seats: fundSeats,
                totalAmount: totalAmount,
                tier: useGroupTier ? 'group' : 'individual'
            });
        }
    };

    const inputClass = "w-full p-3 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-fuchsia-500 transition-colors text-sm";
    const labelClass = "block text-xs font-bold text-fuchsia-300 mb-1.5 text-right";

    return (
        <div className="fixed inset-0 bg-black/80 z-[70] flex items-center justify-center p-4 backdrop-blur-sm cursor-pointer" onClick={onClose}>
            <div
                className="bg-gradient-to-br from-[#2e0235] via-[#3b0764] to-[#4c1d95] w-full max-w-2xl rounded-2xl shadow-2xl border border-fuchsia-500/30 flex flex-col max-h-[85dvh] sm:max-h-[90vh] animate-fade-in-up cursor-default pb-[env(safe-area-inset-bottom)]"
                onClick={(e) => e.stopPropagation()}
            >

                {/* Header */}
                <header className="p-5 flex justify-between items-center border-b border-fuchsia-500/20 flex-shrink-0 bg-black/20">
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        {activeTab === 'fund' ? <HeartIcon className="w-6 h-6 text-fuchsia-400" /> : <GiftIcon className="w-6 h-6 text-fuchsia-400" />}
                        <span>{activeTab === 'fund' ? 'إحسان' : 'إهداء لصديقاتي'}</span>
                    </h3>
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

                {/* Tabs (تظهر فقط إن فُتحت النافذة دون تحديد النوع) */}
                {!initialData?.type && <div className="p-4 flex gap-3 bg-black/20">
                    <button
                        onClick={() => setActiveTab('friend')}
                        className={`flex-1 py-3 px-4 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 border outline-none focus:outline-none focus-visible:ring-0 ${activeTab === 'friend' ? 'bg-gradient-to-r from-purple-800 to-pink-600 border-fuchsia-500/40 text-white shadow-lg shadow-purple-900/30' : 'bg-fuchsia-900/30 border-fuchsia-500/50 text-fuchsia-200 hover:bg-fuchsia-500/30'}`}
                    >
                        <UserIcon className="w-5 h-5" />
                        <span>{includeSelf ? 'لنفسي وصديقاتي' : 'لصديقة (أو أكثر)'}</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('fund')}
                        className={`flex-1 py-3 px-4 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 border outline-none focus:outline-none focus-visible:ring-0 ${activeTab === 'fund' ? 'bg-gradient-to-r from-purple-800 to-pink-600 border-fuchsia-500/40 text-white shadow-lg shadow-purple-900/30' : 'bg-fuchsia-900/30 border-fuchsia-500/50 text-fuchsia-200 hover:bg-fuchsia-500/30'}`}
                    >
                        <HeartIcon className="w-5 h-5" />
                        <span>إحسان</span>
                    </button>
                </div>}

                <div className="p-6 overflow-y-auto flex-grow custom-scrollbar">
                    {activeTab === 'friend' ? (
                        <div className="space-y-6 animate-fade-in">

                            {/* المشتركة سابقًا في الورشة: بلا شرح المجموعة، وتبقى جملة الإضافة والإرسال */}
                            {(
                                <div className="bg-fuchsia-900/20 border border-fuchsia-500/30 p-4 rounded-xl text-center">
                                    <p className="text-slate-200 text-sm leading-relaxed">
                                        {useGroupTier && !alreadyMember && <>{groupInfoText}<br /></>}يمكنك إضافة أكثر من صديقة. سيتم إرسال الهدية لكل واحدة منهن بشكل منفصل.
                                    </p>
                                </div>
                            )}

                            {mustAskJoinSelf && (
                                <div ref={joinSelfRef} className={`p-4 rounded-2xl border-2 transition-colors ${joinSelfError ? 'border-red-400 bg-red-500/10' : 'border-fuchsia-400/40 bg-fuchsia-500/10'}`}>
                                    <p className="text-white font-bold text-sm text-right mb-3">هل ستشتركين أنتِ أيضًا في الورشة؟</p>
                                    <div role="radiogroup" aria-label="هل ستشتركين أنتِ أيضًا في الورشة؟" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <button type="button" role="radio" aria-checked={joinSelf === true} onClick={() => answerJoinSelf(true)}
                                            className={`py-3 px-3 rounded-xl text-sm font-bold border transition-all ${joinSelf === true ? 'bg-gradient-to-r from-purple-800 to-pink-600 border-fuchsia-300 text-white shadow-lg shadow-purple-900/30' : 'bg-fuchsia-900/30 border-fuchsia-500/50 text-fuchsia-200 hover:bg-fuchsia-500/30'}`}>
                                            نعم، أشترك مع صديقاتي
                                        </button>
                                        <button type="button" role="radio" aria-checked={joinSelf === false} onClick={() => answerJoinSelf(false)}
                                            className={`py-3 px-3 rounded-xl text-sm font-bold border transition-all ${joinSelf === false ? 'bg-gradient-to-r from-purple-800 to-pink-600 border-fuchsia-300 text-white shadow-lg shadow-purple-900/30' : 'bg-fuchsia-900/30 border-fuchsia-500/50 text-fuchsia-200 hover:bg-fuchsia-500/30'}`}>
                                            لا، الإهداء لصديقاتي فقط
                                        </button>
                                    </div>
                                    {joinSelf !== null && (
                                        <p className="text-fuchsia-100/90 text-xs mt-3 text-right leading-relaxed">
                                            {joinSelf ? 'يُحسب مقعدك وتدفعين عن نفسك وعنهن في دفعة واحدة.' : 'لا يُحسب مقعدك.'}
                                        </p>
                                    )}
                                    {joinSelfError && <p className="text-red-300 text-xs font-bold mt-2 text-right">يرجى الإجابة عن هذا السؤال.</p>}
                                </div>
                            )}

                            {includeSelf && !alreadyMember && (
                                <div className="bg-fuchsia-500/15 border border-fuchsia-400/40 p-4 rounded-2xl flex items-center gap-3">
                                    <UserIcon className="w-6 h-6 text-fuchsia-300 flex-shrink-0" />
                                    <div className="text-right">
                                        <p className="text-xs font-bold text-fuchsia-300">أنتِ</p>
                                        <p className="text-white font-bold">{currentUser?.fullName || 'حسابك'}</p>
                                    </div>
                                </div>
                            )}

                            {/* Recipients List */}
                            <div className="space-y-4">
                                {friendRecipients.map((recipient, index) => (
                                    <div key={recipient.id} className="bg-slate-800/30 p-5 rounded-2xl border border-slate-700/50 relative group">
                                        <div className="flex justify-between items-center mb-4">
                                            <span className="text-sm font-bold text-slate-400">الصديقة رقم {index + 1}</span>
                                            {friendRecipients.length > (useGroupTier ? requiredFriends : 1) && (
                                                <button
                                                    onClick={() => removeRecipientField(recipient.id)}
                                                    className="text-red-400 hover:text-red-300 text-xs flex items-center gap-1 bg-red-500/10 px-2 py-1 rounded transition-colors"
                                                >
                                                    <TrashIcon className="w-3 h-3" /> حذف
                                                </button>
                                            )}
                                        </div>

                                        <div className="space-y-4">
                                            {/* Row 1: Name and Email */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                                                <div>
                                                    <label className={labelClass}>الاسم</label>
                                                    <input
                                                        type="text"
                                                        value={recipient.name}
                                                        onChange={e => updateRecipient(recipient.id, 'name', e.target.value)}
                                                        className={inputClass}
                                                        placeholder="الاسم الثنائي..."
                                                    />
                                                </div>
                                                <div>
                                                    <label className={labelClass}>البريد الإلكتروني</label>
                                                    <input
                                                        type="email"
                                                        value={recipient.email}
                                                        onChange={e => updateRecipient(recipient.id, 'email', e.target.value)}
                                                        className={`${inputClass} ltr-input text-left`}
                                                        placeholder="example@test.com"
                                                        dir="ltr"
                                                    />
                                                </div>
                                            </div>

                                            {/* Row 2: Country and Phone */}
                                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                                                <div className="md:col-span-4">
                                                    <label className={labelClass}>الدولة</label>
                                                    <select
                                                        value={recipient.countryId || ''}
                                                        onChange={e => { const country = countries.find(c => c.id === Number(e.target.value)); setFriendRecipients(prev => prev.map(r => r.id === recipient.id ? { ...r, countryId: country?.id, countryCode: country?.code || '' } : r)); }}
                                                        className={`${inputClass} cursor-pointer`}
                                                        style={{ colorScheme: 'dark' }}
                                                    >
                                                        <option value="" disabled style={{ color: '#94a3b8', backgroundColor: '#2e0235' }}>اختر الدولة</option>
                                                        {countries.map(c => (
                                                            <option key={c.id} value={c.id} style={{ color: 'white', backgroundColor: '#2e0235' }}>
                                                                {c.name} (+{c.code})
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>

                                                <div className="md:col-span-8">
                                                    <label className={`${labelClass} ${!recipient.countryCode ? 'opacity-50' : ''}`}>رقم الواتساب</label>
                                                    <input
                                                        type="tel"
                                                        value={recipient.phone}
                                                        onChange={e => {
                                                            let val = toEnglishDigits(e.target.value).replace(/\D/g, '');
                                                            if (val.startsWith('0')) {
                                                                val = val.replace(/^0+/, '');
                                                                setError('يرجى إدخال الرقم بدون الصفر في البداية');
                                                            } else if (error === 'يرجى إدخال الرقم بدون الصفر في البداية') {
                                                                setError('');
                                                            }
                                                            updateRecipient(recipient.id, 'phone', val);
                                                        }}
                                                        className={`${inputClass} ltr-input text-left ${!recipient.countryCode ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                        placeholder="5xxxxxxx"
                                                        dir="ltr"
                                                        disabled={!recipient.countryCode}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* زر الإضافة موجود دائمًا في إهداء الصديقات (المجموعة: الحد الأدنى من الداش بورد، 2 فأكثر) */}
                            <button
                                onClick={addRecipientField}
                                className="w-full py-4 border-2 border-dashed border-slate-600 rounded-xl text-slate-400 hover:text-white hover:border-fuchsia-500 hover:bg-fuchsia-500/10 transition-all flex items-center justify-center gap-2 font-bold"
                            >
                                <PlusCircleIcon className="w-5 h-5" />

                                <span>إضافة صديقة أخرى</span>
                            </button>

                            {error && <p className="text-red-400 text-sm text-center bg-red-900/20 p-2 rounded border border-red-500/20">{error}</p>}
                        </div>
                    ) : (
                        <div className="space-y-6 animate-fade-in text-center pt-8">
                            <div className="bg-fuchsia-900/20 p-6 rounded-2xl border border-fuchsia-500/30">
                                <HeartIcon className="w-16 h-16 text-fuchsia-400 mx-auto mb-4 animate-pulse" />
                                <h4 className="text-lg font-bold text-white mb-2">أهدي مقعدًا لنشر المعرفة</h4>
                                <p className="text-slate-300 text-sm leading-relaxed">
                                    ستُهدى هذه المقاعد عبر «إحسان» إلى الراغبات في الحضور ممن لم تتح لهن ظروفهن ذلك.
                                </p>
                            </div>

                            <div className="flex items-center justify-center gap-6 bg-slate-800/50 p-6 rounded-2xl border border-slate-700 w-fit mx-auto shadow-inner">
                                <button onClick={() => setFundSeats(Math.max(0, fundSeats - 1))} className="w-12 h-12 rounded-full bg-slate-700 hover:bg-slate-600 text-white font-bold text-2xl transition-colors shadow-lg">-</button>
                                <div className="text-center min-w-[100px]">
                                    <p className="text-5xl font-bold text-white">{fundSeats}</p>
                                    <p className="text-sm text-slate-400 mt-1">مقاعد</p>
                                </div>
                                <button onClick={() => setFundSeats(fundSeats + 1)} className="w-12 h-12 rounded-full bg-purple-600 hover:bg-purple-500 text-white font-bold text-2xl transition-colors shadow-lg shadow-purple-900/30">+</button>
                            </div>

                            {error && <p className="text-red-400 text-sm text-center bg-red-900/20 p-2 rounded border border-red-500/20">{error}</p>}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <footer className="p-5 border-t border-fuchsia-500/20 bg-black/40 rounded-b-2xl">
                    {groupUnavailable && <p role="alert" className="text-red-300 text-center mb-3">باقة المجموعات غير متاحة للحجز حالياً. يرجى العودة لاختيار باقة متاحة.</p>}
                    {/* في إهداء المجموعات لا يظهر السعر هنا: يظهر في نافذة اختيار طريقة الدفع بعد إنشاء الحجز */}
                    {!useGroupTier && (
                        <>
                    {groupApplies && countsAsMember && (
                        <p className="text-fuchsia-200 text-sm text-center mb-3">إذا كان اشتراككِ الفردي مؤهلاً، فلن تدفعي عن نفسكِ مجدداً ضمن «{groupLabel}».</p>
                    )}
                    {groupApplies && regularTotal > totalAmount && (
                        <div className="flex justify-between items-center mb-2 px-1 text-sm">
                            <span className="text-slate-400">السعر العادي</span>
                            <span className="text-slate-400 line-through">{regularTotal.toFixed(2)}</span>
                        </div>
                    )}
                    {groupApplies && regularTotal > totalAmount && (
                        <div className="flex justify-between items-center mb-2 px-1 text-sm">
                            <span className="text-fuchsia-300">وفّرتِ</span>
                            <span className="text-fuchsia-300">{(regularTotal - totalAmount).toFixed(2)}</span>
                        </div>
                    )}
                    {useGroupTier && <p className="text-xs text-slate-300 text-center mb-3">الإجمالي تقديري؛ يتم تأكيد المبلغ بالدرهم الإماراتي بعد إنشاء الحجز.</p>}
                    <div className="flex justify-between items-center mb-4 px-1">
                        <span className="text-slate-300 text-lg">الإجمالي:</span>
                        <span className="text-2xl font-bold text-white tracking-wider">{totalAmount.toFixed(2)} <span className="text-base font-normal text-fuchsia-400">{selectedPackage?.currency || workshop?.currency || 'درهم'}</span></span>
                    </div>
                        </>
                    )}
                    <button
                        onClick={handleProceed}
                        disabled={groupUnavailable || (useGroupTier && !friendsComplete)}
                        className="w-full py-4 rounded-xl font-bold text-white text-lg shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 border border-fuchsia-500/20"
                    >
                        {activeTab === 'friend' ? <GiftIcon className="w-6 h-6" /> : <HeartIcon className="w-6 h-6" />}
                        <span>متابعة الدفع ({useGroupTier ? 'مجموعة' : activeTab === 'friend' ? 'إهداء' : 'إحسان'})</span>
                    </button>
                </footer>
            </div>
            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255,255,255,0.05); }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
            `}</style>
        </div>
    );
};

export default UnifiedGiftModal;
