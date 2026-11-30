
import React, { useState, useEffect, useRef, useMemo } from 'react';
import AudioPlayer from '../components/AudioPlayer';
import { Workshop, Subscription, User, NoteResource, Recording, ConsultationRequest, SubscriptionStatus } from '../types';
import { CloseIcon, VideoIcon, CalendarIcon, ChevronDownIcon, EyeIcon, AcademicCapIcon, UserCircleIcon, LightBulbIcon, DocumentTextIcon, StarIcon, CreditCardIcon, PencilIcon, GlobeAltIcon, ReceiptTaxIcon, CheckCircleIcon, InformationCircleIcon, EnvelopeIcon, PhoneIcon, MusicalNoteIcon, ClockIcon, SparklesIcon, LinkIcon } from '../components/icons';
import { useUser } from '../context/UserContext';
import { API_BASE_URL, API_ENDPOINTS } from '../constants';
import { formatArabicDate, formatArabicTime, isWorkshopExpired, parseArabicDateRange, parseWorkshopDateTime } from '../utils';


import { GoogleGenAI, Type } from '@google/genai';
import { PledgeModal } from '../components/PledgeModal';
import DebtPaymentModal from '../components/DebtPaymentModal';
import { trackEvent } from '../analytics';



interface ProfilePageProps {
    isOpen: boolean;
    onClose: () => void;
    onPlayRecording: (workshop: Workshop, recording: Partial<Recording> & { name?: string, url: string }, index?: number) => void;
    onViewAttachment: (note: NoteResource) => void;
    onViewRecommendedWorkshop: (id: number) => void;
    user?: User | null;
    showToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
    onPayForConsultation: (consultation: ConsultationRequest) => void;
    onViewInvoice: (data: { user: User; subscription: Subscription }) => void;
    onViewCertificate: (details: { subscription: Subscription; workshop: Workshop }) => void;
    onDownloadNote: (note: NoteResource, fileHandle?: any) => void;
    onOpenPayment: (url?: string) => void;

}

type RecordingStatus = 'AVAILABLE' | 'NOT_YET_AVAILABLE' | 'EXPIRED';
type ProfileView = 'my_workshops' | 'recommendations' | 'hope_reflections';

interface RecordingAccess {
    status: RecordingStatus;
    startDate?: string;
    endDate?: string;
}

const checkRecordingAccess = (recording: Recording, subscription: Subscription): RecordingAccess => {
    if (subscription.isExpired) {
        return { status: 'EXPIRED' };
    }
    const now = new Date();

    const override = subscription.recordingAccessOverrides?.[recording.url];

    const startDateString = override?.accessStartDate || recording.accessStartDate;
    const endDateString = override?.accessEndDate || recording.accessEndDate;

    const startDate = startDateString ? new Date(startDateString) : null;
    const endDate = endDateString ? new Date(endDateString) : null;

    // Make sure to compare dates only, ignoring time, by setting hours to 0.
    if (startDate) startDate.setHours(0, 0, 0, 0);

    // Set end date to the very end of the day.
    if (endDate) endDate.setHours(23, 59, 59, 999);

    if (startDate && now < startDate) {
        return { status: 'NOT_YET_AVAILABLE', startDate: startDateString, endDate: endDateString };
    }
    if (endDate && now > endDate) {
        return { status: 'EXPIRED', startDate: startDateString, endDate: endDateString };
    }
    return { status: 'AVAILABLE', startDate: startDateString, endDate: endDateString };
};


type Recommendation = {
    workshop: Workshop;
    reason: string;
};

const AddReviewForm: React.FC<{ workshopId: number; subscriptionId: string; onReviewAdded: () => void }> = ({ workshopId, subscriptionId, onReviewAdded }) => {
    const { currentUser, addReview } = useUser();
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (rating === 0) {
            setError('يرجى اختيار تقييم (من 1 إلى 5 نجوم).');
            return;
        }
        if (!comment.trim()) {
            setError('يرجى كتابة تعليقك.');
            return;
        }
        setError('');
        setIsSubmitting(true);

        try {
            const token = localStorage.getItem('auth_token');
            if (!token) {
                setError('يرجى تسجيل الدخول أولاً');
                setIsSubmitting(false);
                return;
            }

            // Get the raw subscription ID (remove "sub-" prefix if present)
            const rawSubId = String(subscriptionId).startsWith('sub-')
                ? subscriptionId.replace('sub-', '')
                : subscriptionId;

            // Create form data
            const formData = new FormData();
            formData.append('subscription_id', rawSubId);
            formData.append('workshop_id', String(workshopId));
            formData.append('rating', String(rating));
            formData.append('review', comment);



            const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.PROFILE.ADD_REVIEW}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
                body: formData
            });

            const data = await response.json();


            if (response.ok && data.key === 'success') {
                // Also update local state
                if (currentUser) {
                    addReview(workshopId, {
                        fullName: currentUser.fullName,
                        rating,
                        comment,
                    });
                    trackEvent('add_review', { workshopId, rating }, currentUser);
                }
                onReviewAdded();
                // Reset form
                setRating(0);
                setComment('');
            } else {
                setError(data.msg || 'حدث خطأ أثناء إرسال التقييم');
            }
        } catch (err) {

            setError('حدث خطأ أثناء إرسال التقييم');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="mt-4 pt-4 border-t border-white/20">
            <h5 className="font-bold text-fuchsia-300 mb-3">أضف تقييمك</h5>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">تقييمك:</label>
                    <div className="flex items-center gap-x-1" dir="ltr">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                className="focus:outline-none"
                                aria-label={`Rate ${star} stars`}
                                disabled={isSubmitting}
                            >
                                <StarIcon
                                    className={`w-8 h-8 transition-colors ${star <= rating ? 'text-yellow-400' : 'text-slate-500 hover:text-yellow-300'
                                        }`}
                                    filled={star <= rating}
                                />
                            </button>
                        ))}
                    </div>
                </div>
                <div>
                    <label htmlFor={`comment-${workshopId}`} className="block text-sm font-medium text-slate-300 mb-2">
                        تعليقك:
                    </label>
                    <textarea
                        id={`comment-${workshopId}`}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        rows={3}
                        className="w-full p-2 bg-slate-900 border border-slate-600 rounded-md focus:ring-fuchsia-500 focus:border-fuchsia-500 text-sm"
                        placeholder="شاركنا رأيك في الورشة..."
                        disabled={isSubmitting}
                    />
                </div>
                {error && <p className="text-sm text-red-400">{error}</p>}
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-theme-gradient-btn text-white font-bold py-2 px-4 rounded-lg transition-transform transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isSubmitting ? 'جاري الإرسال...' : 'إرسال التقييم'}
                </button>
            </form>
        </div>
    );
};


/** Small helper component for collapsible long text in Hope Illuminations */
const ExpandableText: React.FC<{ text: string; limit?: number }> = ({ text, limit = 300 }) => {
    const [expanded, setExpanded] = useState(false);
    const isLong = text.length > limit;
    return (
        <div className="p-4 text-right">
            <p className={`text-slate-300 text-sm leading-relaxed whitespace-pre-wrap font-normal transition-all duration-300 ${!expanded && isLong ? 'line-clamp-4' : ''}`}>
                {text}
            </p>
            {isLong && (
                <button
                    onClick={() => setExpanded(e => !e)}
                    className="mt-2 text-xs font-bold text-fuchsia-400 hover:text-fuchsia-300 transition-colors flex items-center gap-1"
                >
                    {expanded ? '▲ عرض أقل' : '▼ اقرأ المزيد'}
                </button>
            )}
        </div>
    );
};

const ProfilePage: React.FC<ProfilePageProps> = ({ isOpen, onClose, user, onPlayRecording, onViewAttachment, onViewRecommendedWorkshop, showToast, onPayForConsultation, onViewInvoice, onViewCertificate, onDownloadNote, onOpenPayment }) => {

    // REMOVED updateSubscription from destructuring as it's no longer available in UserContextType
    const { workshops, currentUser: loggedInUser, addReview, consultationRequests, fetchProfile, fetchNotifications, payForConsultation, countries, updateProfile } = useUser();

    const [activeView, setActiveView] = useState<ProfileView>('my_workshops');
    const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
    const [isLoadingRecs, setIsLoadingRecs] = useState(false);
    const [hopeItems, setHopeItems] = useState<any[]>([]);
    const [isLoadingHope, setIsLoadingHope] = useState(false);
    const [hopeError, setHopeError] = useState<string | null>(null);
    const hasAutoGeneratedRef = useRef(false); // Ref to track if we've already tried auto-generating in this session
    const hasAttemptedFetchSuggestionsRef = useRef(false); // Ref for fetchSuggestions loop fix
    const hasFetchedProfileDataRef = useRef(false); // Ref for profile fetch guard
    const [expandedId, setExpandedId] = useState<string | number | null>(null);
    const [isCreditHistoryVisible, setIsCreditHistoryVisible] = useState(false);
    const [isDebtDropdownOpen, setIsDebtDropdownOpen] = useState(false);
    const [comingSoonModalWorkshop, setComingSoonModalWorkshop] = useState<Workshop | null>(null);
    const [pendingRecording, setPendingRecording] = useState<{ workshop: Workshop; recording: Recording; index: number } | null>(null);
    const [debtPaymentModalData, setDebtPaymentModalData] = useState<{ subscription: Subscription, workshop: Workshop } | null>(null);

    // Profile API state
    const [profileData, setProfileData] = useState<any>(null);
    const [isLoadingProfile, setIsLoadingProfile] = useState(false);
    const [isPaying, setIsPaying] = useState<number | null>(null);

    // Edit Profile State
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState('');
    const [editEmail, setEditEmail] = useState('');
    const [editPhone, setEditPhone] = useState('');
    const [editCountryCode, setEditCountryCode] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const handleStartEditing = () => {
        if (!user) return;
        setEditName(user.fullName);
        setEditEmail(user.email);

        // Try to split phone into code and number
        let phoneNum = user.phone || '';
        let foundCode = '';

        // Sort countries by code length descending to match longest prefix first
        const sortedCountries = [...countries].sort((a, b) => b.code.length - a.code.length);
        const cleanPhone = phoneNum.replace('+', '');

        for (const country of sortedCountries) {
            const cleanCode = country.code.replace('+', '');
            if (cleanPhone.startsWith(cleanCode)) {
                foundCode = country.code;
                phoneNum = cleanPhone.substring(cleanCode.length);
                break;
            }
        }

        setEditCountryCode(foundCode);
        setEditPhone(phoneNum);
        setIsEditing(true);
    };

    const handleSaveProfile = async () => {
        if (!editName.trim() || !editEmail.trim() || !editPhone.trim() || !editCountryCode) {
            showToast('جميع الحقول مطلوبة', 'error');
            return;
        }

        const selectedCountry = countries.find(c => c.code === editCountryCode);
        if (!selectedCountry) {
            showToast('کود الدولة غير صحيح', 'error');
            return;
        }

        setIsSaving(true);
        const fullPhone = editCountryCode + editPhone;
        const result = await updateProfile(editName, editEmail, fullPhone, selectedCountry.id);

        if (result.success) {
            showToast(result.message, 'success');
            setIsEditing(false);
        } else {
            showToast(result.message, 'error');
        }
        setIsSaving(false);
    };

    // Fetch suggested workshops from API
    const fetchSuggestions = async (force: boolean = false) => {
        if (!force && hasAttemptedFetchSuggestionsRef.current) return;
        const token = localStorage.getItem('auth_token');
        if (!token) return;

        hasAttemptedFetchSuggestionsRef.current = true;
        setIsLoadingRecs(true);
        try {
            const suggestedResponse = await fetch(`${API_BASE_URL}${API_ENDPOINTS.PROFILE.SUGGEST_WORKSHOPS}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (suggestedResponse.ok) {
                const suggestedData = await suggestedResponse.json();
                if (suggestedData.key === 'success' && Array.isArray(suggestedData.data)) {
                    const suggestedWorkshops = suggestedData.data.map((ws: any) => ({
                        workshop: {
                            id: ws.id,
                            title: ws.title,
                            instructor: ws.teacher || ws.instructor || 'مدرب نوايا',
                            startDate: ws.start_date || new Date().toISOString(),
                            endDate: ws.end_date || undefined,
                            startTime: ws.start_time || '09:00',
                            endTime: ws.end_time || '17:00',
                            location: ws.type_label === 'أونلاين' ? 'أونلاين' :
                                ws.type_label === 'حضوري' ? 'حضوري' :
                                    ws.type_label === 'مسجلة' ? 'مسجلة' : (ws.type || 'أونلاين'),
                            isRecorded: ws.type_label === 'مسجلة' || ws.type === 'recorded',
                            city: ws.address || ws.city || undefined,
                            isVisible: true,
                            isDeleted: false,
                            topics: ws.topics || [],
                            reviews: [],
                            notes: [],
                            recordings: [],
                            mediaFiles: [],
                            certificatesIssued: false,
                            packages: ws.packages || []
                        },
                        reason: ws.recommendation_reason || 'ورشة مقترحة بناءً على اهتماماتك'
                    }));
                    setRecommendations(suggestedWorkshops);
                }
            }
        } catch (error) {
            showToast('حدث خطأ أثناء تحميل الاقتراحات', 'error');
        } finally {
            setIsLoadingRecs(false);
        }
    };

    const fetchHopeItems = async () => {
        setIsLoadingHope(true);
        setHopeError(null);
        try {
            const token = localStorage.getItem('auth_token');
            const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.DRHOPE.IMPORTANT_FILES}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            const resJson = await response.json();
            if (response.ok && resJson.key === 'success') {
                setHopeItems(resJson.data || []);
            } else {
                setHopeError(resJson.msg || 'حدث خطأ أثناء تحميل قبس من نور');
            }
        } catch (error) {
            console.error('Error fetching Hope items:', error);
            setHopeError('حدث خطأ في الاتصال بالخادم');
        } finally {
            setIsLoadingHope(false);
        }
    };

    // Fetch profile data from API. A failed or empty reply is retried (a short outage must not leave the workshops list blank),
    // and if it still fails the person sees a message with a retry button instead of an empty screen.
    const [profileError, setProfileError] = useState(false);
    const loadProfile = async () => {
        const token = localStorage.getItem('auth_token');
        if (!token) return;

        setIsLoadingProfile(true);
        setProfileError(false);
        for (let attempt = 0; attempt < 3; attempt++) {
            try {
                // Fetch the full profile details via the global context method
                const updatedProfile = await fetchProfile();
                if (updatedProfile) {
                    setProfileData(updatedProfile);
                    // Explicitly fetch notifications when profile is opened
                    fetchNotifications();
                    setIsLoadingProfile(false);
                    return;
                }
            } catch (error) {
                console.error('[ProfilePage] Failed to fetch profile details:', error);
            }
            await new Promise(resolve => setTimeout(resolve, 800 * (attempt + 1)));
        }
        setProfileError(true);
        setIsLoadingProfile(false);
    };

    useEffect(() => {
        if (!isOpen || hasFetchedProfileDataRef.current) return;
        hasFetchedProfileDataRef.current = true;
        loadProfile();
    }, [isOpen]); // Depend ONLY on isOpen to avoid the infinite loop

    // Reset guards when opening/closing or changing view if needed
    useEffect(() => {
        if (!isOpen) {
            hasFetchedProfileDataRef.current = false;
            hasAttemptedFetchSuggestionsRef.current = false;
        }
    }, [isOpen]);

    // Fetch suggestions only when tab is active
    useEffect(() => {
        if (isOpen && activeView === 'recommendations' && recommendations.length === 0 && !isLoadingRecs && !hasAttemptedFetchSuggestionsRef.current) {
            fetchSuggestions(false);
        }
    }, [isOpen, activeView, recommendations.length, isLoadingRecs]);

    // Fetch Hope items when tab is active
    useEffect(() => {
        if (isOpen && activeView === 'hope_reflections') {
            fetchHopeItems();
        }
    }, [isOpen, activeView]);

    const subscriptions = useMemo(() => {
        if (!profileData?.active_subscriptions || !Array.isArray(profileData.active_subscriptions)) return [];

        // Map API subscriptions to our format
        return profileData.active_subscriptions
            .map((sub: any) => {
                if (!sub) return null;
                return {
                    id: `sub-${sub.id}`,
                    workshopId: Number(sub.workshop?.id || sub.workshop_id),
                    activationDate: new Date().toISOString(),
                    expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                    status: SubscriptionStatus.ACTIVE,
                    isApproved: true,
                    paymentMethod: 'LINK' as const,
                    package_type: sub.package_type,
                    isExpired: sub.is_expired,
                    isSuspended: sub.is_suspended,
                    isDebt: sub.is_debt,
                    debt: sub.debt,
                    hasInvoice: sub.has_invoice,
                    isYearly: sub.is_yearly,
                    // Store API data for later use
                    apiData: sub
                };
            })
            .filter(Boolean) as Subscription[];
    }, [profileData]);

    // Calculate total debt from all subscriptions
    const totalDebt = useMemo(() => {
        return subscriptions.reduce((sum, sub) => sum + (sub.isDebt ? (sub.debt || 0) : 0), 0);
    }, [subscriptions]);


    // Create workshops from API data
    const apiWorkshops = useMemo(() => {
        if (!profileData?.active_subscriptions || !Array.isArray(profileData.active_subscriptions)) return [];

        return profileData.active_subscriptions
            .map((sub: any) => {
                if (!sub || !sub.workshop) return null;

                const { startDate, endDate } = parseArabicDateRange(sub.workshop.date_range);

                return {
                    id: Number(sub.workshop.id),
                    title: sub.workshop.title,
                    instructor: sub.workshop.teacher || 'غير محدد',
                    startDate: startDate,
                    endDate: endDate,
                    startTime: sub.workshop.start_time || '09:00',
                    endTime: sub.workshop.end_time || '17:00',
                    location: sub.workshop.type_label === 'أونلاين' ? 'أونلاين' :
                        sub.workshop.type_label === 'حضوري' ? 'حضوري' :
                            sub.workshop.type_label === 'مسجلة' ? 'مسجلة' : 'أونلاين وحضوري',
                    isRecorded: sub.workshop.type_label === 'مسجلة',
                    zoomLink: sub.online_link || undefined,
                    city: sub.workshop.city || sub.workshop.address || undefined,
                    country: sub.workshop.country || undefined,
                    notes: sub.files?.map((f: any) => ({ id: f.id, subId: sub.id, type: 'file' as const, name: f.title, value: f.file })) || [],
                    recordings: sub.recordings?.filter((r: any) => r.is_available).map((r: any) => ({
                        name: r.title,
                        url: r.link,
                        accessStartDate: undefined,
                        accessEndDate: undefined,
                        availability: r.availability
                    })) || [],
                    mediaFiles: sub.attachments?.map((a: any) => ({
                        type: a.type as 'audio' | 'video',
                        name: a.title,
                        value: a.file
                    })) || [],
                    certificatesIssued: sub.can_install_certificate || false,
                    isVisible: true,
                    isDeleted: false,
                    topics: [],
                    reviews: [],
                    has_gift_workshop: sub.workshop.has_gift_workshop,
                    gift_workshop: sub.workshop.gift_workshop,
                };
            })
            .filter(Boolean) as Workshop[];
    }, [profileData]);

    const debtWorkshops = useMemo(() => {
        return subscriptions
            .filter(sub => sub.isDebt && (sub.debt || 0) > 0)
            .map(sub => ({
                sub,
                workshop: apiWorkshops.find(w => w.id === sub.workshopId)
            }))
            .filter(item => item.workshop);
    }, [subscriptions, apiWorkshops]);

    const availableWorkshops = useMemo(() => {
        return workshops.filter(w => w.isVisible && !w.isDeleted && !subscriptions.some(sub => sub.workshopId === w.id));
    }, [workshops, subscriptions]);

    const isSubscribedToAll = useMemo(() => {
        return workshops.length > 0 && availableWorkshops.length === 0;
    }, [workshops.length, availableWorkshops.length]);

    const userConsultations = useMemo(() => {
        return consultationRequests
            .filter(req => req.userId === user?.id)
            .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
    }, [consultationRequests, user]);

    const nextLiveSub = useMemo(() => {
        const now = new Date();
        return subscriptions
            .map(sub => ({ sub, workshop: apiWorkshops.find(wk => wk.id === sub.workshopId) }))
            .filter(({ workshop }) => workshop && !workshop.isRecorded)
            .filter(({ workshop }) => {
                const w = workshop!;
                if (w.zoomLink) return true; // Keep if it has a link

                const start = parseWorkshopDateTime(w.startDate, w.startTime);
                const isPassed = isWorkshopExpired(w) || (start.getTime() + 4 * 60 * 60 * 1000 < now.getTime());
                return !isPassed;
            })
            .sort((a, b) => {
                const startA = parseWorkshopDateTime(a.workshop!.startDate, a.workshop!.startTime);
                const startB = parseWorkshopDateTime(b.workshop!.startDate, b.workshop!.startTime);
                return startA.getTime() - startB.getTime();
            })[0]?.sub;
    }, [subscriptions, apiWorkshops]);

    const nextLiveWorkshop = useMemo(() => {
        return nextLiveSub ? apiWorkshops.find(w => w.id === nextLiveSub.workshopId) : null;
    }, [nextLiveSub, apiWorkshops]);

    const sortedSubscriptions = subscriptions;

    const handleGenerateRecs = async () => {
        if (!process.env.API_KEY) {
            showToast('خدمة الاقتراحات الذكية غير مفعلة حالياً.', 'warning');
            return;
        }

        setIsLoadingRecs(true);
        setRecommendations([]);
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

            const subscribedWorkshopTitles = subscriptions.map((sub: any) => workshops.find(w => w.id === sub.workshopId)?.title).filter(Boolean);

            if (isSubscribedToAll) {
                setIsLoadingRecs(false);
                return;
            }

            const prompt = `بناءً على الورشات التي اشترك بها المستخدم سابقاً: [${subscribedWorkshopTitles.join(', ')}], رشح له 3 ورشات من القائمة التالية فقط: ${JSON.stringify(availableWorkshops.map(w => ({ id: w.id, title: w.title, topics: w.topics })))}. قدم الاقتراحات كقائمة JSON فقط, بدون أي نص إضافي.`;

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: {
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                workshop_id: { type: Type.NUMBER },
                                reason: { type: Type.STRING }
                            }
                        }
                    }
                }
            });

            const resultJson = JSON.parse(response.text);
            const recs: Recommendation[] = resultJson.map((item: any) => ({
                workshop: workshops.find(w => w.id === item.workshop_id),
                reason: item.reason,
            })).filter((r: any) => r.workshop);

            setRecommendations(recs);
        } catch (error) {
            showToast('حدث خطأ أثناء توليد الاقتراحات.', 'error');
        } finally {
            setIsLoadingRecs(false);
        }
    };

    // Auto-expand the first upcoming live workshop
    useEffect(() => {
        if (isOpen && nextLiveSub) {
            setExpandedId(nextLiveSub.id);
        }
    }, [isOpen, nextLiveSub]);

    useEffect(() => {
        // Reset view when modal is opened for a new user
        if (isOpen) {
            setActiveView('my_workshops');
            hasAutoGeneratedRef.current = false; // Reset auto-gen ref when modal re-opens
            // Removed redundant setRecommendations([]) to prevent clearing fetched data
        }
    }, [user, isOpen]);

    // Automatic AI Recommendation generation
    useEffect(() => {
        if (
            isOpen &&
            activeView === 'recommendations' &&
            recommendations.length === 0 &&
            !isSubscribedToAll &&
            !isLoadingRecs &&
            !hasAutoGeneratedRef.current
        ) {
            hasAutoGeneratedRef.current = true;
            handleGenerateRecs();
        }
    }, [isOpen, activeView, recommendations.length, isLoadingRecs, isSubscribedToAll]);

    const handleReviewAdded = () => {
        showToast('تمت إضافة تقييمك بنجاح!', 'success');
    };

    const handleDownloadCertificate = (workshop: Workshop, sub: Subscription) => {
        onViewCertificate({ subscription: sub, workshop });
    };

    // Notify backend when user opens an online/recording link
    const notifyLinkOpened = async (subscriptionId: string | number) => {
        const token = localStorage.getItem('auth_token');
        if (!token || !subscriptionId) return;
        try {
            await fetch(`${API_BASE_URL}${API_ENDPOINTS.PROFILE.OPEN_ONLINE_LINK(subscriptionId)}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            });
        } catch {
            // silent – don't block the user
        }
    };

    const handleLiveStreamClick = (workshop: Workshop, sub: Subscription, e?: React.MouseEvent) => {
        e?.stopPropagation(); // Prevent toggling accordion
        // Notify backend – raw subscription ID lives in apiData.id
        const rawSubId = sub.apiData?.id ?? String(sub.id).replace('sub-', '');
        notifyLinkOpened(rawSubId);
        if (workshop.zoomLink) {
            onPlayRecording(workshop, { name: 'بث مباشر', url: workshop.zoomLink } as Recording);
        } else {
            setComingSoonModalWorkshop(workshop);
        }
    };

    const handleConsultationPayment = async (consultation: ConsultationRequest) => {
        setIsPaying(consultation.id);

        // Open modal immediately
        onOpenPayment();

        try {
            const result = await payForConsultation(consultation.id);
            if (result.success && result.invoiceUrl) {
                // Update with URL
                onOpenPayment(result.invoiceUrl);
            } else {
                showToast(result.message || 'حدث خطأ أثناء معالجة الدفع', 'error');
            }
        } catch (error) {

            showToast('حدث خطأ غير متوقع', 'error');
        } finally {
            setIsPaying(null);
        }
    };

    if (!isOpen || !user) {
        return null;
    }

    const tabClass = (view: ProfileView) => `py-3 px-4 text-sm font-bold border-b-2 flex items-center gap-x-2 ${activeView === view ? 'text-white border-fuchsia-500' : 'text-slate-400 border-transparent hover:text-white'}`;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-[60] p-4 transition-opacity duration-300" onClick={onClose}>
            <div className="bg-theme-gradient text-slate-200 rounded-lg shadow-2xl w-full max-w-4xl border border-fuchsia-500/50 max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                <header className="p-4 flex justify-between items-center border-b border-fuchsia-500/30 flex-shrink-0">
                    <h2 className="text-xl font-bold text-white">الملف الشخصي</h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><CloseIcon className="w-6 h-6" /></button>
                </header>

                <div className="px-4 sm:px-10 py-4 sm:py-6 bg-black/10 border-b border-fuchsia-500/10">
                    {/* Mobile: compact horizontal card, Desktop: existing layout */}
                    <div className="flex flex-row md:flex-row gap-4 items-start">
                        {/* Avatar */}
                        <div className="relative flex-shrink-0">
                            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-fuchsia-500/20 to-purple-700/20 border border-fuchsia-500/30 flex items-center justify-center shadow-lg shadow-fuchsia-500/10">
                                <UserCircleIcon className="w-10 h-10 sm:w-12 sm:h-12 text-fuchsia-400" />
                            </div>
                            {/* Online dot */}
                            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-[#1e0a3c] shadow-md shadow-emerald-300/40" />
                        </div>

                        {/* Info */}
                        <div className="flex-grow min-w-0">
                            {isEditing ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs text-slate-400 font-bold mb-1">الاسم الكامل</label>
                                        <input
                                            type="text"
                                            value={editName}
                                            onChange={e => setEditName(e.target.value)}
                                            className="bg-black/40 border border-fuchsia-500/30 rounded-lg px-3 py-2 text-white focus:border-fuchsia-500 outline-none transition-colors w-full"
                                            placeholder="الاسم الكامل"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs text-slate-400 font-bold mb-1">البريد الإلكتروني</label>
                                        <input
                                            type="email"
                                            value={editEmail}
                                            onChange={e => setEditEmail(e.target.value)}
                                            className="bg-black/40 border border-fuchsia-500/30 rounded-lg px-3 py-2 text-white ltr-input focus:border-fuchsia-500 outline-none transition-colors w-full"
                                            placeholder="email@example.com"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs text-slate-400 font-bold mb-1">كود الدولة</label>
                                        <select
                                            value={editCountryCode}
                                            onChange={e => setEditCountryCode(e.target.value)}
                                            className="bg-black/40 border border-fuchsia-500/30 rounded-lg px-3 py-2 text-white focus:border-fuchsia-500 outline-none transition-colors w-full appearance-none cursor-pointer"
                                            style={{ color: 'white', backgroundColor: '#1a1a1a' }}
                                        >
                                            <option value="" disabled>اختر الدولة</option>
                                            {countries.map(c => (
                                                <option key={c.id} value={c.code} style={{ color: 'white', backgroundColor: '#1a1a1a' }}>
                                                    {c.name} (+{c.code})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs text-slate-400 font-bold mb-1">رقم الهاتف</label>
                                        <input
                                            type="tel"
                                            value={editPhone}
                                            onChange={e => setEditPhone(e.target.value.replace(/\D/g, ''))}
                                            className="bg-black/40 border border-fuchsia-500/30 rounded-lg px-3 py-2 text-white ltr-input focus:border-fuchsia-500 outline-none transition-colors w-full"
                                            placeholder="50XXXXXXX"
                                        />
                                    </div>
                                    <div className="sm:col-span-2 flex justify-end gap-3 mt-4">
                                        <button
                                            onClick={() => setIsEditing(false)}
                                            disabled={isSaving}
                                            className="px-4 py-2 rounded-xl text-sm font-bold text-slate-400 hover:text-white hover:bg-white/5 transition-all outline-none"
                                        >
                                            إلغاء
                                        </button>
                                        <button
                                            onClick={handleSaveProfile}
                                            disabled={isSaving}
                                            className="px-6 py-2 bg-theme-gradient-btn rounded-xl text-sm font-bold text-white shadow-lg shadow-fuchsia-500/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
                                        >
                                            {isSaving ? (
                                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            ) : (
                                                <CheckCircleIcon className="w-4 h-4" />
                                            )}
                                            حفظ التغييرات
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* Name + edit inline */}
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="text-base sm:text-xl font-bold text-white tracking-wide truncate">{user.fullName}</h3>
                                        <button
                                            onClick={handleStartEditing}
                                            title="تعديل الملف"
                                            className="flex items-center gap-1 px-2.5 py-1 bg-fuchsia-500/10 hover:bg-fuchsia-500/20 border border-fuchsia-500/30 rounded-lg text-xs font-bold text-fuchsia-300 transition-all hover:text-fuchsia-200 group flex-shrink-0"
                                        >
                                            <PencilIcon className="w-3 h-3 group-hover:scale-110 transition-transform" />
                                            <span className="hidden sm:inline">تعديل</span>
                                        </button>
                                    </div>
                                    {/* Contact info */}
                                    <div className="flex flex-col gap-1.5 mt-2">
                                        <div className="flex items-center gap-2 text-xs text-slate-400">
                                            <EnvelopeIcon className="w-3.5 h-3.5 text-fuchsia-400/70 flex-shrink-0" />
                                            <span className="truncate font-medium">{user.email}</span>
                                        </div>
                                        {user.phone && (
                                            <div className="flex items-center gap-2 text-xs text-slate-400">
                                                <PhoneIcon className="w-3.5 h-3.5 text-fuchsia-400/70 flex-shrink-0" />
                                                <span className="ltr-input font-medium">{user.phone}</span>
                                            </div>
                                        )}
                                    </div>
                                    {/* Debt pill – mobile compact */}
                                    {totalDebt > 0 && (
                                        <div className="relative mt-3 sm:hidden shadow-sm z-50">
                                            <button
                                                onClick={() => setIsDebtDropdownOpen(!isDebtDropdownOpen)}
                                                className="inline-flex items-center gap-2 bg-gradient-to-r from-fuchsia-500/20 to-purple-600/10 border border-fuchsia-500/40 px-3 py-1.5 rounded-xl backdrop-blur-md"
                                            >
                                                <InformationCircleIcon className="w-4 h-4 text-fuchsia-400 flex-shrink-0" />
                                                <div className="flex flex-col items-start gap-0.5">
                                                    <div className="flex items-center gap-1">
                                                        <span className="text-fuchsia-200/80 text-[10px] font-black uppercase tracking-wider">الرصيد المستحق :</span>
                                                        <span className="text-white text-sm font-black">{totalDebt}</span>
                                                        <span className="text-fuchsia-400 text-[10px] font-bold">AED</span>
                                                    </div>
                                                    <span className="text-white bg-gradient-to-r from-purple-600 to-pink-600 text-[9px] font-bold px-2 py-0.5 rounded-full mt-0.5 shadow-sm">بادر بالسداد الآن</span>
                                                </div>
                                                <ChevronDownIcon className={`w-3 h-3 text-fuchsia-400 transition-transform ml-1 ${isDebtDropdownOpen ? 'rotate-180' : ''}`} />
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Debt badge – desktop only (hidden on mobile, shown inline above) */}
                        {totalDebt > 0 && (
                            <div className="hidden sm:block relative flex-shrink-0 self-center md:self-start z-40">
                                <button
                                    onClick={() => setIsDebtDropdownOpen(!isDebtDropdownOpen)}
                                    className="flex items-center w-full gap-3 bg-gradient-to-r from-fuchsia-500/20 to-purple-600/10 hover:from-fuchsia-500/30 hover:to-purple-600/20 transition-all border border-fuchsia-500/40 p-4 rounded-2xl shadow-[0_0_20px_rgba(192,38,211,0.15)] backdrop-blur-md text-right text-inherit"
                                >
                                    <div className="w-12 h-12 rounded-xl bg-fuchsia-500/20 flex items-center justify-center border border-fuchsia-500/30 flex-shrink-0">
                                        <InformationCircleIcon className="w-7 h-7 text-fuchsia-400" />
                                    </div>
                                    <div className="flex flex-col flex-grow items-start">
                                        <span className="text-fuchsia-200/80 text-[12px] font-black uppercase tracking-wider mb-0.5">الرصيد المستحق</span>
                                        <div className="flex items-baseline gap-1 mb-1.5" dir="ltr">
                                            <span className="text-white text-2xl font-black tracking-tight leading-none">{totalDebt}</span>
                                            <span className="text-fuchsia-400 text-[10px] font-bold">AED</span>
                                        </div>
                                        <span className="inline-block bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold px-3 py-1 rounded-lg shadow-md hover:shadow-lg transition-all group-hover:scale-105">بادر بالسداد الآن</span>
                                    </div>
                                    <ChevronDownIcon className={`w-5 h-5 text-fuchsia-400 transition-transform ${isDebtDropdownOpen ? 'rotate-180' : ''}`} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="border-b border-slate-700/50 flex-shrink-0">
                    {/* Mobile: 2-col grid so first 2 tabs are side by side, Hope tab spans full width below */}
                    {/* Desktop (sm+): normal horizontal flex row */}
                    <nav className="grid grid-cols-2 sm:flex sm:space-x-4 px-4 sm:px-6">
                        <button onClick={() => setActiveView('my_workshops')} className={`${tabClass('my_workshops')} justify-center sm:justify-start`}><AcademicCapIcon className="w-5 h-5" /><span className="truncate">ورشاتي واستشاراتي</span></button>
                        {/* تبويب «قبس من نور» مخفي مؤقتًا بطلب العميلة — يُعاد بإلغاء التعليق عن السطر التالي
                        <button onClick={() => setActiveView('hope_reflections')} className={`${tabClass('hope_reflections')} justify-center sm:justify-start `}><SparklesIcon className="w-5 h-5" /><span>قبس من نور</span></button>
                        */}

                        <button onClick={() => setActiveView('recommendations')} className={`${tabClass('recommendations')}    col-span-2 sm:col-span-1 justify-center sm:justify-start`}><LightBulbIcon className="w-5 h-5" /><span className="truncate">ورشات مقترحة لك</span></button>
                    </nav>
                </div>

                <div className="flex-grow overflow-y-auto p-6 space-y-8">
                    {activeView === 'my_workshops' ? (
                        <>
                            {/* Loading / failure notice for the workshops list */}
                            {isLoadingProfile && !profileData && (
                                <p className="text-center text-sm font-bold text-fuchsia-200 py-6">جارٍ تحميل ورشاتك...</p>
                            )}
                            {profileError && !profileData && (
                                <div className="text-center py-6 space-y-3">
                                    <p className="text-sm font-bold text-fuchsia-200">تعذّر تحميل ورشاتك الآن.</p>
                                    <button onClick={loadProfile} className="bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-2 px-6 rounded-xl text-sm">إعادة المحاولة</button>
                                </div>
                            )}

                            {/* Hero Section: Next Live Workshop */}
                            {nextLiveWorkshop && (
                                <div className="mb-6 p-6 bg-gradient-to-r from-purple-900 to-fuchsia-900 rounded-2xl border border-fuchsia-500 shadow-[0_0_30px_rgba(219,39,119,0.3)] relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-fuchsia-500/20 rounded-full blur-3xl -z-10 group-hover:bg-fuchsia-500/30 transition-all duration-700"></div>

                                    <div className="flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
                                        <div className="text-center md:text-right">
                                            {(nextLiveWorkshop.location === 'أونلاين' || nextLiveWorkshop.location === 'أونلاين وحضوري') && (
                                                <div className="inline-flex items-center gap-2 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold mb-3 animate-pulse shadow-lg">
                                                    <span className="w-2 h-2 bg-white rounded-full"></span>
                                                    <span>
                                                        يوم {formatArabicDate(nextLiveWorkshop.startDate)} الساعة {formatArabicTime(nextLiveWorkshop.startTime)}
                                                    </span>
                                                </div>
                                            )}
                                            <h3 className="text-2xl font-black text-white mb-2">{nextLiveWorkshop.title}</h3>
                                            <div className="text-fuchsia-200 text-sm mb-4 space-y-1">
                                                <div className="flex items-center justify-center md:justify-start gap-2 font-bold">
                                                    <CalendarIcon className="w-4 h-4" />
                                                    <span>
                                                        {formatArabicTime(nextLiveWorkshop.startTime)} | {formatArabicDate(nextLiveWorkshop.startDate)}
                                                    </span>
                                                </div>
                                                <p className="text-xs font-black text-fuchsia-400 text-center md:text-right">
                                                    (بتوقيت دولة الإمارات العربية المتحدة)
                                                </p>
                                            </div>
                                        </div>

                                        {nextLiveWorkshop && (nextLiveWorkshop.location === 'أونلاين' || nextLiveWorkshop.location === 'أونلاين وحضوري') ? (
                                            <button
                                                onClick={(e) => nextLiveSub && handleLiveStreamClick(nextLiveWorkshop, nextLiveSub, e)}
                                                className="w-full md:w-auto bg-white text-fuchsia-800 font-black py-3 px-8 rounded-xl hover:bg-fuchsia-50 transition-all transform hover:scale-105 shadow-xl flex items-center justify-center gap-2"
                                            >
                                                <VideoIcon className="w-6 h-6" />
                                                دخول البث الآن
                                            </button>
                                        ) : (
                                            <div className="bg-white/10 px-6 py-3 rounded-xl border border-white/20 text-white font-bold flex items-center gap-2">
                                                <CalendarIcon className="w-5 h-5" />
                                                <span>ورشة حضورية</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Coming Soon Modal - Shared Alert */}
                            {comingSoonModalWorkshop && (
                                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-6 pointer-events-none">
                                    <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm pointer-events-auto transition-opacity duration-500 animate-fadeIn" onClick={() => setComingSoonModalWorkshop(null)}></div>

                                    <div className="relative w-full max-w-lg bg-gradient-to-br from-[#2d1b4d] via-[#4a1d64] to-[#2d1b4d] rounded-[2rem] shadow-[0_0_50px_rgba(192,38,211,0.3)] border border-white/10 overflow-hidden transform animate-zoomIn pointer-events-auto">
                                        <div className="absolute top-0 right-0 w-64 h-64 bg-fuchsia-600/10 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2"></div>
                                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600/10 blur-[100px] rounded-full translate-y-1/2 -translate-x-1/2"></div>

                                        <div className="relative z-10 p-8 sm:p-10 flex flex-col items-center text-center">
                                            <button
                                                onClick={() => setComingSoonModalWorkshop(null)}
                                                className="absolute top-6 right-6 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all transform hover:rotate-90"
                                            >
                                                <CloseIcon className="w-5 h-5" />
                                            </button>

                                            <div className="mb-6 relative">
                                                <div className="w-20 h-20 bg-gradient-to-tr from-fuchsia-500 to-purple-600 rounded-2xl rotate-12 flex items-center justify-center shadow-2xl shadow-fuchsia-500/20">
                                                    <span className="text-4xl text-white font-bold">?</span>
                                                </div>
                                            </div>

                                            <h3 className="text-white text-2xl sm:text-3xl font-black mb-3 tracking-tight leading-tight">
                                                رابط البث غير متوفر
                                            </h3>
                                            <p className="text-slate-300 text-base sm:text-lg mb-6 leading-relaxed font-medium px-4">
                                                سيظهر رابط البث المباشر هنا قبل موعد الورشة بوقت قصير.
                                            </p>

                                            <div className="bg-white/5 rounded-2xl p-4 w-full border border-white/10 mb-8 backdrop-blur-md">
                                                <p className="text-white text-lg font-bold mb-1" dir="rtl">
                                                    يوم {formatArabicDate(comingSoonModalWorkshop.startDate)} الساعة {formatArabicTime(comingSoonModalWorkshop.startTime)}
                                                </p>
                                                <p className="text-pink-300 text-xs font-bold">
                                                    بتوقيت دولة الإمارات العربية المتحدة
                                                </p>
                                            </div>

                                            <button
                                                onClick={() => setComingSoonModalWorkshop(null)}
                                                className="group relative w-full sm:w-auto px-10 py-4 bg-white text-purple-900 font-extrabold text-lg rounded-2xl hover:bg-pink-100 transition-all duration-300 transform hover:scale-105 shadow-xl active:scale-95 flex items-center justify-center gap-3 overflow-hidden"
                                            >
                                                <span className="relative z-10">حسناً</span>
                                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Subscribed Workshops List */}
                            {sortedSubscriptions.length > 0 && (
                                <section>
                                    <h3 className="text-base font-bold text-fuchsia-300 mb-4">كل الورش ({sortedSubscriptions.length})</h3>
                                    <div className="flex flex-col space-y-4">
                                        {sortedSubscriptions.map((sub, index) => {
                                            const workshop = apiWorkshops.find(w => w.id === sub.workshopId);
                                            if (!workshop) return null;

                                            const hasReview = workshop.reviews?.some(r => r.fullName === user.fullName);
                                            // Allow review if user hasn't reviewed yet, regardless of expiry for now
                                            const canAddReview = !hasReview;
                                            const isExpanded = expandedId === sub.id;

                                            const locationValue = workshop.location;

                                            const dateValue = workshop.isRecorded ? null : (
                                                workshop.endDate
                                                    ? `من ${formatArabicDate(workshop.startDate)} إلى ${formatArabicDate(workshop.endDate)}`
                                                    : formatArabicDate(workshop.startDate)
                                            );

                                            const startTimeValue = workshop.startTime ? ` الساعة ${formatArabicTime(workshop.startTime)}` : '';
                                            const fullDateValue = dateValue ? `${dateValue}${startTimeValue}` : (workshop.isRecorded ? 'مسجلة' : '');

                                            const showLiveStreamButton = !!workshop.startDate && !workshop.isRecorded && !isWorkshopExpired(workshop) && (
                                                workshop.location === 'أونلاين' || // Workshop is currently purely online
                                                (workshop.location === 'أونلاين وحضوري' && sub.package_type === 'online') // Hybrid: Only show if package is online
                                            );

                                            return (
                                                <div key={sub.id} className={`bg-black/20 rounded-xl overflow-hidden border-2 transition-all duration-300 ${isExpanded ? 'border-fuchsia-500/50 shadow-lg shadow-fuchsia-500/10' : 'border-slate-700/50 hover:border-fuchsia-500/30'}`}>
                                                    {/* Header Row */}
                                                    <div className="w-full p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:bg-fuchsia-500/10 transition-colors cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : sub.id)}>
                                                        <div className="flex flex-col gap-1">
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-bold text-white text-lg">{workshop.title}</span>
                                                                {sub.isYearly && (
                                                                    <span className="inline-flex items-center gap-1 bg-fuchsia-500/20 text-fuchsia-300 text-[10px] px-2.5 py-1 rounded-full border border-fuchsia-500/30 font-black">
                                                                        إشتراك سنوي
                                                                    </span>
                                                                )}
                                                                {showLiveStreamButton && !sub.isExpired && (
                                                                    <span className="inline-flex items-center gap-1 bg-red-600 text-white text-[10px] px-2 py-0.5 rounded-full animate-pulse">LIVE</span>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-2 text-xs text-slate-400">
                                                                <CalendarIcon className="w-3 h-3" />
                                                                <span>
                                                                    {fullDateValue}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                                                            {/* Direct Live Button - Visible when collapsed too! */}
                                                            {/* Direct Live Button Removed */}

                                                            {sub.attended && (
                                                                <span className="flex items-center gap-x-1 text-green-400 text-xs font-bold" title="تم الحضور">
                                                                    <CheckCircleIcon className="w-5 h-5" />
                                                                </span>
                                                            )}
                                                            <ChevronDownIcon className={`w-5 h-5 text-slate-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                                                        </div>
                                                    </div>

                                                    <div className={`transition-all duration-500 ease-in-out overflow-hidden ${isExpanded ? 'max-h-[1500px]' : 'max-h-0'}`}>
                                                        <div className="p-4 space-y-6 border-t-2 border-slate-700/50">
                                                            <div>
                                                                <h4 className="text-sm font-bold text-fuchsia-300 mb-3 text-right">تفاصيل الورشة</h4>
                                                                <div className="space-y-3 text-sm text-slate-300 bg-black/20 p-3 rounded-md">
                                                                    {!workshop.isRecorded && fullDateValue && (
                                                                        <div className="flex items-center justify-start gap-x-3">
                                                                            <CalendarIcon className="w-5 h-5 text-fuchsia-400 flex-shrink-0" />
                                                                            <p className="font-semibold text-white">{fullDateValue}</p>
                                                                        </div>
                                                                    )}
                                                                    {!workshop.isRecorded && (
                                                                        <div className="flex items-center justify-start gap-x-3">
                                                                            <GlobeAltIcon className="w-5 h-5 text-fuchsia-400 flex-shrink-0" />
                                                                            <p className="font-semibold text-white">{locationValue}</p>
                                                                        </div>
                                                                    )}

                                                                    {/* Subscription Type & Current Status Breakdown */}
                                                                    <div className="mt-3 pt-3 border-t border-white/10">
                                                                        {sub.package_type && (
                                                                            <div className="flex items-center gap-x-2 bg-white/5 p-2 rounded">
                                                                                <span className="text-slate-400 text-sm">نوع اشتراكك:</span>
                                                                                <span className="text-fuchsia-300 font-bold text-sm">
                                                                                    {sub.package_type === 'online' ? 'أونلاين' :
                                                                                        sub.package_type === 'onsite' ? 'حضور شخصي' :
                                                                                            sub.package_type === 'recorded' ? 'مسجلة' : sub.package_type}
                                                                                </span>
                                                                            </div>
                                                                        )}
                                                                        <div className="flex items-center gap-x-2 bg-white/5 p-2 rounded mt-2">
                                                                            <span className="text-slate-400 text-sm">حالة الاشتراك:</span>
                                                                            {sub.isSuspended ? (
                                                                                <span className="bg-amber-400/20 border border-amber-400/40 text-amber-300 font-black text-base px-3 py-0.5 rounded-full">اشتراكك معلق</span>
                                                                            ) : sub.isExpired ? (
                                                                                <span className="text-red-400 font-black text-sm">انتهى الاشتراك</span>
                                                                            ) : (
                                                                                <span className="text-emerald-400 font-black text-sm">سارٍ فعال</span>
                                                                            )}
                                                                        </div>
                                                                        {sub.isDebt && (
                                                                            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 bg-fuchsia-500/10 p-3 rounded-xl mt-2 border border-fuchsia-500/30">
                                                                                <div className="flex items-center gap-x-2">
                                                                                    <InformationCircleIcon className="w-4 h-4 text-fuchsia-400" />
                                                                                    <span className="text-fuchsia-300 text-sm font-bold">الرصيد المستحق:</span>
                                                                                    <span className="text-white font-black text-sm">{sub.debt} AED</span>
                                                                                </div>
                                                                                <button
                                                                                    onClick={(e) => { e.stopPropagation(); setDebtPaymentModalData({ subscription: sub, workshop }) }}
                                                                                    className="bg-theme-gradient-btn text-white text-xs font-bold px-4 py-2 rounded-lg shadow-md hover:scale-105 active:scale-95 transition-all text-center flex items-center justify-center gap-2"
                                                                                >
                                                                                    <CreditCardIcon className="w-4 h-4" />
                                                                                    سداد المبلغ
                                                                                </button>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <div>
                                                                <h4 className="text-sm font-bold text-fuchsia-300 mb-3 text-right">محتويات الورشة</h4>
                                                                {sub.isExpired && (
                                                                    <div className="mb-6 p-4 bg-fuchsia-500/10 border-2 border-fuchsia-400 rounded-xl text-center animate-scale-pulse shadow-lg shadow-fuchsia-500/20">
                                                                        <p className="text-sm sm:text-base text-white font-bold text-center">
                                                                            اشتراكك بالورشة انتهى... جددي اشتراكك
                                                                        </p>
                                                                    </div>
                                                                )}
                                                                <div className="space-y-4">
                                                                    {showLiveStreamButton && !sub.isExpired && (
                                                                        <div>
                                                                            <button
                                                                                onClick={(e) => handleLiveStreamClick(workshop, sub, e)}
                                                                                className="w-full flex items-center gap-x-4 p-4 text-right rounded-lg bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-800 hover:to-slate-800 border border-fuchsia-500/30 hover:border-fuchsia-500 transition-all duration-300 transform hover:scale-[1.01] group shadow-lg"
                                                                            >
                                                                                <div className="w-12 h-12 flex items-center justify-center rounded-full bg-red-500/20 text-red-400 flex-shrink-0 group-hover:bg-red-500/30 transition-colors animate-pulse">
                                                                                    <VideoIcon className="w-6 h-6" />
                                                                                </div>
                                                                                <div className="flex-grow">
                                                                                    <span className="font-bold text-white text-base group-hover:text-fuchsia-300 transition-colors">
                                                                                        الدخول إلى البث المباشر عبر ZOOM
                                                                                    </span>
                                                                                    <p className="text-xs text-slate-400 mt-1">اضغط هنا للانضمام للقاعة</p>
                                                                                </div>
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                    {workshop.recordings?.map((rec, index) => {
                                                                        const access = checkRecordingAccess(rec, sub);
                                                                        const disabled = access.status !== 'AVAILABLE';

                                                                        let dateString = '';
                                                                        if (rec.availability) {
                                                                            dateString = rec.availability;
                                                                        } else if (access.status === 'NOT_YET_AVAILABLE' && access.startDate) {
                                                                            dateString = `سيكون متاحاً في: ${formatArabicDate(access.startDate)}`;
                                                                        } else if (access.status === 'EXPIRED' && access.endDate) {
                                                                            dateString = `انتهت صلاحية المشاهدة في: ${formatArabicDate(access.endDate)}`;
                                                                        } else if (access.status === 'AVAILABLE') {
                                                                            if (access.startDate && access.endDate) {
                                                                                dateString = `متاح من ${formatArabicDate(access.startDate)} إلى ${formatArabicDate(access.endDate)}`;
                                                                            } else if (access.endDate) {
                                                                                dateString = `متاح حتى: ${formatArabicDate(access.endDate)}`;
                                                                            } else {
                                                                                dateString = "متاح للمشاهدة";
                                                                            }
                                                                        }

                                                                        return (
                                                                            <div key={index} className="w-full">
                                                                                <button
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        // Notify backend – raw subscription ID lives in apiData.id
                                                                                        const rawSubId = sub.apiData?.id ?? String(sub.id).replace('sub-', '');
                                                                                        notifyLinkOpened(rawSubId);
                                                                                        setPendingRecording({ workshop, recording: rec, index });
                                                                                    }}
                                                                                    disabled={disabled}
                                                                                    className="w-full flex items-center gap-x-4 p-4 text-right rounded-lg bg-slate-800/70 hover:bg-slate-800 border border-transparent hover:border-purple-500/50 transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed group shadow-lg"
                                                                                >
                                                                                    <div className="w-12 h-12 flex items-center justify-center rounded-full bg-purple-500/10 text-purple-400 flex-shrink-0 group-hover:bg-purple-500/20 transition-colors">
                                                                                        <VideoIcon className="w-6 h-6" />
                                                                                    </div>
                                                                                    <div className="flex-grow flex flex-col items-start text-right">
                                                                                        <span className="font-bold text-white text-base group-hover:text-purple-300 transition-colors">
                                                                                            مشاهدة: {rec.name}
                                                                                        </span>
                                                                                        {dateString && (
                                                                                            <div className="mt-1.5 text-[11px] text-yellow-400/90 flex items-center gap-x-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                                                                                                <CalendarIcon className="w-3.5 h-3.5 flex-shrink-0" />
                                                                                                <span className="font-medium">{dateString}</span>
                                                                                            </div>
                                                                                        )}
                                                                                    </div>
                                                                                </button>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                    {workshop.notes?.map((note, index) => (
                                                                        <div
                                                                            key={index}
                                                                            className="w-full flex items-center gap-x-2 rounded-xl bg-gradient-to-r from-slate-800/80 to-slate-900/80 border border-white/5 hover:border-green-500/30 transition-all duration-300 group shadow-lg overflow-hidden"
                                                                        >
                                                                            {/* Main Download Action (Changed from Preview to Direct Download per user request) */}
                                                                            <button
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    onDownloadNote({ ...note, subId: sub.id });
                                                                                }}
                                                                                className="flex-grow flex items-center gap-x-4 p-4 text-right hover:bg-slate-800/50 transition-colors"
                                                                            >
                                                                                <div className="w-10 h-10 flex items-center justify-center rounded-full bg-green-500/10 text-green-400 flex-shrink-0 group-hover:bg-green-500/20 transition-colors">
                                                                                    <DocumentTextIcon className="w-5 h-5" />
                                                                                </div>
                                                                                <div className="flex-grow flex flex-col items-start">
                                                                                    <span className="font-bold text-white text-sm sm:text-base group-hover:text-green-300 transition-colors truncate max-w-[150px] sm:max-w-none">
                                                                                        {note.name}
                                                                                    </span>
                                                                                    <span className="text-[10px] text-slate-400 mt-0.5">اضغط لتحميل الملف</span>
                                                                                </div>
                                                                            </button>

                                                                        </div>
                                                                    ))}
                                                                    {workshop.mediaFiles && workshop.mediaFiles.length > 0 && workshop.mediaFiles.map((media, index) => (
                                                                        <div key={index} className="p-4 rounded-xl bg-gradient-to-br from-slate-800/60 to-slate-900/80 border border-white/5 shadow-xl">
                                                                            <div className="w-full flex items-center gap-x-4 text-right mb-4">
                                                                                <div className="w-10 h-10 flex items-center justify-center rounded-full bg-teal-500/20 text-teal-400 flex-shrink-0 shadow-inner">
                                                                                    {media.type === 'audio' ? <MusicalNoteIcon className="w-5 h-5" /> : <VideoIcon className="w-5 h-5" />}
                                                                                </div>
                                                                                <div className="flex-grow flex flex-col">
                                                                                    <span className="font-bold text-white text-sm sm:text-base leading-tight">{media.name}</span>
                                                                                    <span className="text-[10px] text-teal-400/70 font-bold uppercase tracking-wider">{media.type === 'audio' ? 'ملف صوتي' : 'ملف مرئي'}</span>
                                                                                </div>
                                                                            </div>
                                                                            <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black/40 shadow-inner">
                                                                                {(media.type === 'audio' || media.value?.toLowerCase().endsWith('.mp3') || media.value?.toLowerCase().endsWith('.m4a') || media.value?.toLowerCase().endsWith('.wav')) ? (
                                                                                    <div className="p-2 pt-1"><AudioPlayer key={index} src={media.value} className="w-full" /></div>
                                                                                ) : (
                                                                                    <video controls controlsList="nodownload" onContextMenu={(e: React.MouseEvent) => e.preventDefault()} src={media.value} className="w-full aspect-video object-cover">متصفحك لا يدعم تشغيل الفيديو.</video>
                                                                                )}
                                                                            </div>
                                                                            {media.notes && (
                                                                                <div className="mt-3 bg-white/5 p-3 rounded-lg border-r-2 border-teal-500/30">
                                                                                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{media.notes}</p>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    ))}
                                                                    {workshop.certificatesIssued && (
                                                                        <button
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleDownloadCertificate(workshop, sub);
                                                                            }}
                                                                            className="w-full flex items-center gap-x-4 p-4 text-right rounded-lg bg-slate-800/70 hover:bg-slate-800 border border-transparent hover:border-yellow-500/50 transition-all duration-300 transform hover:scale-[1.02] group"
                                                                        >
                                                                            <div className="w-12 h-12 flex items-center justify-center rounded-full bg-yellow-500/10 text-yellow-400 flex-shrink-0 group-hover:bg-yellow-500/20 transition-colors"><AcademicCapIcon className="w-6 h-6" /></div>
                                                                            <div className="flex-grow"><span className="font-bold text-white text-base group-hover:text-yellow-300 transition-colors">الحصول على شهادة إتمام الورشة</span></div>
                                                                        </button>
                                                                    )}
                                                                    {sub.hasInvoice && (
                                                                        <button onClick={() => onViewInvoice({ user, subscription: sub })} className="w-full flex items-center gap-x-4 p-4 text-right rounded-lg bg-slate-800/70 hover:bg-slate-800 border border-transparent hover:border-teal-500/50 transition-all duration-300 transform hover:scale-[1.02] group shadow-lg mt-4">
                                                                            <div className="w-12 h-12 flex items-center justify-center rounded-full bg-teal-500/10 text-teal-400 flex-shrink-0 group-hover:bg-teal-500/20 transition-colors"><ReceiptTaxIcon className="w-6 h-6" /></div>
                                                                            <div className="flex-grow"><span className="font-bold text-white text-base group-hover:text-teal-300 transition-colors">عرض الفاتورة الضريبية</span></div>
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {canAddReview && <AddReviewForm workshopId={workshop.id} subscriptionId={sub.id} onReviewAdded={handleReviewAdded} />}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>
                            )}

                            {userConsultations.length > 0 && (
                                <section>
                                    <h3 className="text-base font-bold text-fuchsia-300 mb-4">طلبات الاستشارة ({userConsultations.length})</h3>
                                    <div className="space-y-3">
                                        {userConsultations.map(req => {
                                            const statusClasses: Record<string, string> = {
                                                'جديد': 'bg-yellow-500/20 text-yellow-300',
                                                'بانتظار الدفع': 'bg-sky-500/20 text-sky-300',
                                                'بإنتظار الدفع': 'bg-sky-500/20 text-sky-300',
                                                'بانتظار التأكيد': 'bg-amber-500/20 text-amber-300',
                                                'بإنتظار التأكيد': 'bg-amber-500/20 text-amber-300',
                                                'مدفوع': 'bg-teal-500/20 text-teal-300',
                                                'مكتمل': 'bg-green-500/20 text-green-300',
                                                // Legacy mapping
                                                'NEW': 'bg-yellow-500/20 text-yellow-300',
                                                'APPROVED': 'bg-sky-500/20 text-sky-300',
                                                'PENDING_PAYMENT': 'bg-amber-500/20 text-amber-300',
                                                'PAID': 'bg-teal-500/20 text-teal-300',
                                                'COMPLETED': 'bg-green-500/20 text-green-300',
                                            };
                                            const statusNames: Record<string, string> = {
                                                'جديد': 'جديد',
                                                'بانتظار الدفع': 'بانتظار الدفع',
                                                'بإنتظار الدفع': 'بانتظار الدفع',
                                                'بانتظار التأكيد': 'بانتظار التأكيد',
                                                'بإنتظار التأكيد': 'بانتظار التأكيد',
                                                'مدفوع': 'مدفوع',
                                                'مكتمل': 'مكتمل',
                                                // Legacy mapping
                                                'NEW': 'جديد',
                                                'APPROVED': 'بانتظار الدفع',
                                                'PENDING_PAYMENT': 'بانتظار التأكيد',
                                                'PAID': 'مدفوع',
                                                'COMPLETED': 'مكتمل',
                                            };
                                            return (
                                                <div key={req.id} className="bg-gradient-to-br from-slate-800/50 to-slate-900/80 p-5 rounded-2xl border border-white/5 shadow-lg group hover:border-fuchsia-500/30 transition-all duration-300">
                                                    <div className="flex justify-between items-start gap-4">
                                                        <div className="flex-grow">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <span className="w-2 h-2 rounded-full bg-fuchsia-400 shadow-[0_0_8px_rgba(232,121,249,0.5)]"></span>
                                                                <p className="font-black text-white text-sm sm:text-base leading-tight">استشارة: {req.message || req.subject}</p>
                                                            </div>
                                                            <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                                                <CalendarIcon className="w-3.5 h-3.5 opacity-60" />
                                                                <span>تاريخ الطلب: {formatArabicDate(req.requestedAt)}</span>
                                                            </div>
                                                        </div>
                                                        <span className={`px-3 py-1 text-[10px] font-black rounded-full border border-current shadow-sm ${statusClasses[req.status] || 'bg-slate-500/10 text-slate-300 border-slate-500/20'}`}>
                                                            {statusNames[req.status] || req.status}
                                                        </span>
                                                    </div>
                                                    {
                                                        (req.status === 'APPROVED' || req.status === 'PAID' || req.status === 'بانتظار الدفع' || req.status === 'بإنتظار الدفع' || req.status === 'مدفوع') && req.consultationDate && req.consultationTime && (
                                                            <div className="mt-4 pt-4 border-t border-white/5 flex flex-col gap-2">
                                                                <div className="flex items-center justify-between text-xs">
                                                                    <span className="text-fuchsia-300 font-bold">الموعد المؤكد:</span>
                                                                    <div className="flex items-center gap-2 bg-fuchsia-500/10 px-2 py-1 rounded-lg border border-fuchsia-500/20">
                                                                        <span className="text-xs">🇦🇪</span>
                                                                        <span className="text-[10px] font-black text-fuchsia-300 uppercase">UAE Time</span>
                                                                    </div>
                                                                </div>
                                                                <div className="flex items-center gap-3 bg-white/5 p-3 rounded-xl border border-white/5">
                                                                    <div className="w-10 h-10 rounded-full bg-fuchsia-500/10 flex items-center justify-center text-fuchsia-400">
                                                                        <CalendarIcon className="w-5 h-5" />
                                                                    </div>
                                                                    <div className="flex flex-col">
                                                                        <span className="text-white font-black text-sm">{formatArabicDate(req.consultationDate)}</span>
                                                                        <span className="text-slate-400 text-xs">الساعة {formatArabicTime(req.consultationTime)}</span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )
                                                    }
                                                    {
                                                        (req.status === 'APPROVED' || req.status === 'بانتظار الدفع' || req.status === 'بإنتظار الدفع') && (
                                                            <div className="mt-5">
                                                                <button
                                                                    onClick={() => handleConsultationPayment(req)}
                                                                    disabled={isPaying === req.id}
                                                                    className="w-full bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white font-black py-3 px-6 rounded-xl text-sm shadow-xl shadow-fuchsia-600/20 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                                                >
                                                                    <CreditCardIcon className="w-4 h-4" />
                                                                    {isPaying === req.id ? 'جاري التحويل...' : `إتمام الدفع (${req.fee} درهم)`}
                                                                </button>
                                                            </div>
                                                        )
                                                    }
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>
                            )}

                        </>
                    ) : activeView === 'recommendations' ? (
                        <section>
                            {isLoadingRecs ? (
                                <div className="flex flex-col items-center justify-center p-12 space-y-4">
                                    <div className="w-12 h-12 border-4 border-fuchsia-500/30 border-t-fuchsia-500 rounded-full animate-spin"></div>
                                    <p className="text-slate-400 font-bold">جاري البحث عن أفضل الورشات لك...</p>
                                </div>
                            ) : recommendations.length > 0 ? (
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center mb-2">
                                        <h3 className="text-lg font-bold text-white">اقترحات ذكية مخصصة</h3>
                                        <button
                                            onClick={() => fetchSuggestions(true)}
                                            disabled={isLoadingRecs}
                                            className="text-xs bg-white/5 hover:bg-white/10 px-3 py-1 rounded-full border border-white/10 transition-colors text-slate-300"
                                        >
                                            تحديث الاقتراحات
                                        </button>
                                    </div>
                                    {recommendations.map((rec, index) => (
                                        <div key={index} className="bg-black/20 p-4 rounded-lg border border-slate-700/50 hover:border-fuchsia-500/50 transition-all group">
                                            <div className="flex justify-between items-start">
                                                <h4 className="font-bold text-white group-hover:text-fuchsia-400 transition-colors">{rec.workshop.title}</h4>
                                                <span className="text-[10px] bg-fuchsia-500/20 text-fuchsia-300 px-2 py-0.5 rounded-full font-bold">مقترح</span>
                                            </div>
                                            <p className="text-sm text-slate-400 mt-1 flex items-center gap-2">
                                                <UserCircleIcon className="w-4 h-4 opacity-70" />
                                                المدرب: {rec.workshop.instructor}
                                            </p>
                                            <p className="text-sm text-slate-400 flex items-center gap-2">
                                                <GlobeAltIcon className="w-4 h-4 opacity-70" />
                                                النوع: {rec.workshop.location}
                                            </p>
                                            <blockquote className="mt-3 border-r-4 border-fuchsia-500/50 pr-4 text-xs italic text-slate-400 leading-relaxed">
                                                {rec.reason}
                                            </blockquote>
                                            <div className="text-left mt-4">
                                                <button
                                                    onClick={() => onViewRecommendedWorkshop(rec.workshop.id)}
                                                    className="bg-theme-gradient-btn text-white text-xs font-bold py-1.5 px-4 rounded-full shadow-lg shadow-fuchsia-500/20 transform hover:scale-105 transition-all"
                                                >
                                                    عرض التفاصيل والاشتراك
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center p-12 bg-gradient-to-br from-fuchsia-900/40 to-purple-900/40 rounded-2xl border border-fuchsia-500/30 shadow-xl shadow-fuchsia-500/10 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-fuchsia-500/10 rounded-full blur-3xl -z-10"></div>
                                    <div className="w-20 h-20 bg-theme-gradient-btn rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-fuchsia-500/40">
                                        <CheckCircleIcon className="w-10 h-10 text-white" />
                                    </div>
                                    <h3 className="text-2xl font-black text-white mb-3 tracking-tight">أنت بطل شغوف بالعلم!</h3>
                                    <p className="text-slate-300 max-w-sm mx-auto leading-relaxed font-medium">
                                        لقد أتممت الاشتراك في جميع الورش المتاحة حالياً. بصمتك التعليمية تكتمل، ونحن الآن نجهز لك حزمة جديدة من المعرفة والمهارات.
                                    </p>
                                    <div className="mt-8 flex justify-center">
                                        <span className="px-4 py-2 bg-white/5 rounded-full border border-white/10 text-fuchsia-300 text-xs font-bold animate-pulse">
                                            ترقّب الورش القادمة قريباً
                                        </span>
                                    </div>
                                </div>
                            )}
                        </section>
                    ) : (
                        <section className="space-y-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                    <SparklesIcon className="w-6 h-6 text-fuchsia-400 animate-pulse" />
                                    <span>قبس من نور</span>
                                </h3>
                                <button
                                    onClick={fetchHopeItems}
                                    disabled={isLoadingHope}
                                    className="text-xs bg-white/5 hover:bg-white/10 px-4 py-1.5 rounded-full border border-white/10 transition-colors text-slate-300 flex items-center gap-1"
                                >
                                    {isLoadingHope ? 'جاري التحديث...' : 'تحديث البيانات'}
                                </button>
                            </div>

                            {isLoadingHope ? (
                                <div className="flex flex-col items-center justify-center p-12 space-y-4">
                                    <div className="w-12 h-12 border-4 border-fuchsia-500/30 border-t-fuchsia-500 rounded-full animate-spin"></div>
                                    <p className="text-slate-400 font-bold">جاري تحميل قبس من نور...</p>
                                </div>
                            ) : hopeError ? (
                                <div className="text-center p-8 bg-red-500/10 border border-red-500/30 rounded-xl space-y-4">
                                    <p className="text-red-400 font-medium">{hopeError}</p>
                                    <button
                                        onClick={fetchHopeItems}
                                        className="bg-red-500/20 hover:bg-red-500/30 text-red-200 px-4 py-2 rounded-lg text-sm transition-colors border border-red-500/40"
                                    >
                                        إعادة المحاولة
                                    </button>
                                </div>
                            ) : hopeItems.length === 0 ? (
                                <div className="text-center p-12 bg-gradient-to-br from-fuchsia-900/40 to-purple-900/40 rounded-2xl border border-fuchsia-500/30 shadow-xl shadow-fuchsia-500/10 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-fuchsia-500/10 rounded-full blur-3xl -z-10"></div>
                                    <div className="w-20 h-20 bg-theme-gradient-btn rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-fuchsia-500/40">
                                        <SparklesIcon className="w-10 h-10 text-white" />
                                    </div>
                                    <h3 className="text-xl font-bold text-white mb-2">لا توجد إشراقات بعد</h3>
                                    <p className="text-slate-300 max-w-sm mx-auto leading-relaxed">
                                        لم يتم نشر أي إشراقات أو ملفات مهمة من قبل د. هوب حتى الآن. ترقبوها قريباً!
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {hopeItems.map((item) => {
                                        const isAudio = item.content_type === 'audio' || (item.content_type === 'file' && /\.(mp3|m4a|wav|ogg|aac|flac)(\?.*)?$/i.test(item.value));
                                        const isText = item.content_type === 'text';


                                        return (

                                            <div
                                                key={item.id}
                                                className={`bg-black/20 border-2 border-slate-700/50 rounded-xl p-5 shadow-lg hover:border-fuchsia-500/30 transition-all duration-300 flex flex-col justify-between group overflow-hidden relative${isText ? ' md:col-span-2' : ''}`}
                                            >
                                                <div className="absolute -top-10 -left-10 w-24 h-24 bg-fuchsia-500/5 rounded-full blur-2xl group-hover:bg-fuchsia-500/10 transition-all duration-500"></div>

                                                <div className="space-y-4">
                                                    {/* Header: Title and Type Badge */}
                                                    <div className="flex justify-between items-start gap-4">
                                                        <h4 className="font-bold text-white text-lg group-hover:text-fuchsia-300 transition-colors leading-snug">
                                                            {item.title}
                                                        </h4>
                                                        <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider shrink-0 ${item.content_type === 'link' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                                                            isAudio ? 'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30' :
                                                                item.content_type === 'file' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                                                                    item.content_type === 'video' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                                                                        item.content_type === 'image' ? 'bg-pink-500/20 text-pink-300 border border-pink-500/30' :
                                                                            isText ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                                                                                'bg-slate-500/20 text-slate-300 border border-slate-500/30'
                                                            }`}>
                                                            {item.content_type === 'link' ? 'رابط' :
                                                                isAudio ? 'صوت' :
                                                                    item.content_type === 'file' ? 'ملف' :
                                                                        item.content_type === 'video' ? 'فيديو' :
                                                                            item.content_type === 'image' ? 'صورة' :
                                                                                isText ? 'نص' :
                                                                                    'محتوى'}
                                                        </span>
                                                    </div>

                                                    {/* Main Content Area */}
                                                    <div className="relative rounded-xl overflow-hidden bg-black/20 border border-slate-700/30 p-1">
                                                        {isText && (
                                                            <ExpandableText text={item.value} />
                                                        )}

                                                        {item.content_type === 'image' && (
                                                            <div className="relative group/img overflow-hidden rounded-lg aspect-video flex items-center justify-center bg-black/40">
                                                                <img
                                                                    src={item.value}
                                                                    alt={item.title}
                                                                    className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-500 cursor-pointer"
                                                                    onClick={() => window.open(item.value, '_blank')}
                                                                />
                                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                                                                    <span className="text-white text-xs bg-black/60 px-3 py-1.5 rounded-full border border-white/10 font-bold flex items-center gap-1.5">
                                                                        <EyeIcon className="w-4 h-4" />
                                                                        عرض الصورة كاملة
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        )}

                                                        {item.content_type === 'video' && (
                                                            <video
                                                                controls
                                                                controlsList="nodownload"
                                                                onContextMenu={(e: React.MouseEvent) => e.preventDefault()}
                                                                src={item.value}
                                                                className="w-full aspect-video object-cover rounded-lg"
                                                            >
                                                                متصفحك لا يدعم تشغيل الفيديو.
                                                            </video>
                                                        )}

                                                        {isAudio && (
                                                            <div className="p-3 space-y-2">
                                                                <div className="rounded-xl overflow-hidden border border-fuchsia-500/20 bg-black/40">
                                                                    <div className="p-2">
                                                                        <AudioPlayer src={item.value} className="w-full" />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}

                                                        {item.content_type === 'file' && !isAudio && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    const urlName = item.value.split('?')[0].split('/').pop() || item.title || 'مذكرة.pdf';
                                                                    onDownloadNote({
                                                                        name: item.title || urlName,
                                                                        type: 'file',
                                                                        value: item.value
                                                                    });
                                                                }}
                                                                className="w-full flex items-center gap-x-4 p-4 text-right rounded-xl bg-gradient-to-r from-slate-800/80 to-slate-900/80 border border-white/5 hover:border-green-500/30 transition-all duration-300 group/note shadow-lg"
                                                            >
                                                                <div className="w-10 h-10 flex items-center justify-center rounded-full bg-green-500/10 text-green-400 flex-shrink-0 group-hover/note:bg-green-500/20 transition-colors">
                                                                    <DocumentTextIcon className="w-5 h-5" />
                                                                </div>
                                                                <div className="flex-grow flex flex-col items-start text-right">
                                                                    <span className="font-bold text-white text-sm sm:text-base group-hover/note:text-green-300 transition-colors truncate max-w-[200px] sm:max-w-none">
                                                                        {item.title || 'المذكرة'}
                                                                    </span>
                                                                    <span className="text-[10px] text-slate-400 mt-0.5">اضغط لتحميل الملف</span>
                                                                </div>
                                                            </button>
                                                        )}

                                                        {item.content_type === 'link' && (
                                                            <div className="p-4 flex items-center gap-3 text-right">
                                                                <div className="w-12 h-12 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                                                                    <LinkIcon className="w-6 h-6" />
                                                                </div>
                                                                <div className="min-w-0 flex-grow">
                                                                    <span className="text-white font-bold text-sm block truncate">{item.title}</span>
                                                                    <span className="text-[10px] text-blue-400/80 block mt-0.5 font-medium" dir="ltr">
                                                                        {(() => {
                                                                            try {
                                                                                return new URL(item.value).hostname.replace('www.', '');
                                                                            } catch (e) {
                                                                                return 'رابط خارجي';
                                                                            }
                                                                        })()}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Action Button/Footer */}
                                                {item.content_type === 'link' && (
                                                    <div className="mt-4 pt-4 border-t border-white/5 flex justify-end">
                                                        <a
                                                            href={item.value}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="w-full sm:w-auto text-xs font-bold py-2.5 px-5 rounded-xl flex items-center justify-center gap-2 transition-all transform hover:scale-105 active:scale-95 bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20"
                                                        >
                                                            <LinkIcon className="w-4 h-4" />
                                                            <span>زيارة الرابط</span>
                                                        </a>
                                                    </div>
                                                )}


                                                {/* Date Badge */}
                                                <div className="mt-4 flex items-center justify-end gap-1.5 text-[10px] text-slate-400 font-medium">
                                                    <ClockIcon className="w-3.5 h-3.5 opacity-60" />
                                                    <span>نُشر في: {item.created_at}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    )}

                </div>
            </div >

            {/* Modals */}
            {
                debtPaymentModalData && (
                    <DebtPaymentModal
                        isOpen={!!debtPaymentModalData}
                        onClose={() => setDebtPaymentModalData(null)}
                        subscription={debtPaymentModalData.subscription}
                        workshop={debtPaymentModalData.workshop}
                        showToast={showToast}
                        onPaymentSuccess={() => {
                            setDebtPaymentModalData(null);
                            if (user) {
                                fetchProfile(); // Refresh data
                            }
                        }}
                    />
                )
            }




            {
                pendingRecording && (
                    <PledgeModal
                        isOpen={!!pendingRecording}
                        onClose={() => setPendingRecording(null)}
                        onAccept={() => {
                            onPlayRecording(pendingRecording.workshop, pendingRecording.recording, pendingRecording.index);
                            setPendingRecording(null);
                            onClose(); // Close the profile page so the video player is visible
                        }}
                        workshopTitle={pendingRecording.recording.name || pendingRecording.workshop.title}
                    />
                )
            }



            <style>{`
                .z-70 { z-index: 70; }
                @keyframes scale-pulse {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.03); }
                }
                .animate-scale-pulse {
                    animation: scale-pulse 2s ease-in-out infinite;
                }
            `}</style>

            {/* Debt Details Centered Modal */}
            {isDebtDropdownOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fadeIn">
                    {/* Dark Overlay */}
                    <div
                        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                        onClick={(e) => { e.stopPropagation(); setIsDebtDropdownOpen(false); }}
                    />

                    {/* Modal Content */}
                    <div
                        className="relative w-full max-w-md bg-gradient-to-b from-[#3a1d59] to-[#22103b] border border-fuchsia-500/30 rounded-2xl shadow-2xl overflow-hidden animate-zoomIn flex flex-col max-h-[85vh]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="p-4 bg-black/20 border-b border-white/5 flex items-center justify-between sticky top-0 z-10 shrink-0">
                            <button
                                onClick={() => setIsDebtDropdownOpen(false)}
                                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                            >
                                <CloseIcon className="w-5 h-5" />
                            </button>
                            <p className="text-fuchsia-300 text-sm md:text-base font-bold text-center flex-grow pr-8">
                                تفاصيل المبلغ المستحق
                            </p>
                        </div>

                        {/* List */}
                        <div className="overflow-y-auto custom-scrollbar flex-grow p-2">
                            {debtWorkshops.map((item, idx) => (
                                <div key={idx} className="p-4 border-b border-white/5 last:border-0 hover:bg-fuchsia-500/10 transition-colors flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 text-right rounded-xl">
                                    <p className="text-white text-sm md:text-base font-bold leading-snug flex-grow">{item.workshop?.title}</p>
                                    <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-3 flex-shrink-0 mt-2 sm:mt-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5">
                                        <span className="text-fuchsia-300 font-black text-sm md:text-base bg-fuchsia-500/10 px-3 py-1.5 rounded-lg border border-fuchsia-500/30 whitespace-nowrap" dir="ltr">
                                            {item.sub.debt} AED
                                        </span>
                                        {item.workshop && (
                                            <button
                                                onClick={() => {
                                                    setIsDebtDropdownOpen(false);
                                                    setDebtPaymentModalData({ subscription: item.sub, workshop: item.workshop! });
                                                }}
                                                className="bg-theme-gradient-btn text-white text-sm font-bold px-4 py-1.5 rounded-lg shadow-[0_4px_15px_rgba(219,39,119,0.3)] hover:shadow-[0_6px_20px_rgba(219,39,119,0.4)] hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5"
                                            >
                                                <CreditCardIcon className="w-4 h-4" />
                                                سداد
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                            {debtWorkshops.length === 0 && (
                                <div className="p-8 text-center text-slate-400 text-sm">
                                    لا توجد مديونية مفصلة
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div >
    );
};

export default ProfilePage;
