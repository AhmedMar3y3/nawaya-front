import IntroAnimation from '../components/IntroAnimation';

import { createPortal } from 'react-dom';
import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense, lazy } from 'react';
import { useUser } from '../context/UserContext';
import { Page, Workshop, Package, User, Subscription, NoteResource, Recording, PaymentIntent, OrderStatus, SubscriptionStatus, SubscriptionCreateResponse, CharityCreateResponse, EarliestWorkshopData } from '../types';
import Header from '../components/Header';
import SiteNotices from '../components/SiteNotices';
import PublicDestination from './PublicDestination';
import { publicLinks } from '../publicNavigation';
import { CloseIcon, SparklesIcon } from '../components/icons';
import Footer from '../components/Footer';
import Toast from '../components/Toast';
import WhatsAppButton from '../components/WhatsAppButton';
import Chatbot from '../components/Chatbot';
import MusicPlayer from '../components/MusicPlayer';
import AuthModal from '../components/AuthModal';
import { PrivacyPolicyContent, TermsContent, ShippingPolicyContent, AboutContent } from '../components/LegalContent';
import Custom404 from '../components/Custom404';
import { EXCLUSIVE_WORKSHOP_MESSAGE, isWorkshopExpired, getPackageEffectivePrice } from '../utils';

// Code Splitting: Lazy load pages and modals for better performance
import WorkshopsPage from '../pages/WorkshopsPage';
const ProfilePage = lazy(() => import('../pages/ProfilePage'));
const LiveJoinPrompt = lazy(() => import('../components/LiveJoinPrompt'));
const WatchPage = lazy(() => import('../pages/WatchPage'));
const PaymentModal = lazy(() => import('../components/PaymentModal'));
const WorkshopDetailsModal = lazy(() => import('../components/WorkshopDetailsModal'));
const UnifiedGiftModal = lazy(() => import('../components/UnifiedGiftModal'));
const AttachmentViewerModal = lazy(() => import('../components/AttachmentViewerModal'));
const VideoModal = lazy(() => import('../components/VideoModal'));
const PhotoAlbumModal = lazy(() => import('../components/PhotoAlbumModal'));
const InstagramModal = lazy(() => import('../components/InstagramModal'));
const CvModal = lazy(() => import('../components/CvModal'));
const NavigationHubModal = lazy(() => import('../components/NavigationHubModal'));
const InvoiceModal = lazy(() => import('../components/InvoiceModal').then(module => ({ default: module.InvoiceModal })));
const CertificateModal = lazy(() => import('../components/CertificateModal').then(module => ({ default: module.CertificateModal })));
const ConsultationRequestModal = lazy(() => import('../components/ConsultationRequestModal'));
const ReviewsModal = lazy(() => import('../components/ReviewsModal'));
const PartnersModal = lazy(() => import('../components/PartnersModal'));
const BoutiqueModal = lazy(() => import('../components/BoutiqueModal'));
import DestinationModal from '../components/DestinationModal';
import OffersContent from '../components/OffersContent';
import { usePublicContent } from '../hooks/usePublicContent';
const OverTop: React.FC<{ children: React.ReactNode }> = ({ children }) => createPortal(<div className="relative z-[100]">{children}</div>, document.body);
const DrHopeInfoModal = lazy(() => import('../components/DrHopeInfoModal'));
const WorkshopMediaModal = lazy(() => import('../components/WorkshopMediaModal'));
const ResourcesModal = lazy(() => import('../components/ResourcesModal'));
const AnnualPackageModalShell: React.FC<{ onClose: () => void; children: React.ReactNode }> = ({ onClose, children }) => (
    <DestinationModal title="الباقة السنوية" onClose={onClose} bare>{children}</DestinationModal>
);
const PrivateWorkshopRequestModal = lazy(() => import('../components/PrivateWorkshopRequestModal'));
function isPageReload() {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    return navigation?.type === 'reload';
}

function restoredWorkshop(): { id: number; title: string } | null {
    const saved = window.history.state?.nawayaWorkshop;
    return isPageReload() && Number.isSafeInteger(saved?.id) && typeof saved.title === 'string' ? saved : null;
}

const directDialogs = ['/drhope/contact', '/drhope/private-workshop', '/drhope/consultation', '/partners', '/instagram-lives', '/reviews'];
const ProductCheckoutModal = lazy(() => import('../components/ProductCheckoutModal'));
const LegalModal = lazy(() => import('../components/LegalModal'));
const NoteDownloadModal = lazy(() => import('../components/NoteDownloadModal').then(module => ({ default: module.NoteDownloadModal })));
import AnnualPackageSelection from '../components/AnnualPackageSelection';


// Loading fallback component
const LoadingFallback = () => (
    <div className="flex items-center justify-center min-h-screen bg-theme-gradient">
        <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-fuchsia-500 mx-auto mb-4"></div>
            <p className="text-white text-lg font-bold">جاري التحميل...</p>
        </div>
    </div>
);

const PublicApp: React.FC = () => {
    const {
        currentUser, workshops, placeOrder, cart,
        createSubscription, processSubscriptionPayment, buyCharitySeats, processCharityPayment, earliestWorkshop,
        adminLogin, fetchProfile, fetchEarliestWorkshop, isInitialLoading, refreshWorkshops
    } = useUser();

    // Navigation State
    const [currentPage, setCurrentPage] = useState<Page>(Page.WORKSHOPS);

    // UI State
    const [toasts, setToasts] = useState<{ id: string, message: string, type: 'success' | 'warning' | 'error' }[]>([]);

    // Modals & Menus State
    const [publicPath, setPublicPath] = useState(() => directDialogs.includes(window.location.pathname) ? '/' : window.location.pathname);
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [showSubscriptionAlert, setShowSubscriptionAlert] = useState(false);
    const [showLivePrompt, setShowLivePrompt] = useState(false);
    const [showLinkSoonAlert, setShowLinkSoonAlert] = useState(false);
    const [authModalInitialView, setAuthModalInitialView] = useState<'login' | 'register'>('login');
    const [authModalHideRegister, setAuthModalHideRegister] = useState(false);

    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [isGiftModalOpen, setIsGiftModalOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [introStage, setIntroStage] = useState<'loading' | 'welcome' | 'done'>(() => {
        const { pathname, search, hash } = window.location;
        return (pathname === '/' || pathname === '/index.html' || pathname === '/index.php') && !search && !hash ? 'loading' : 'done';
    });
    const [isNavigationHubOpen, setIsNavigationHubOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
    const [isPhotoAlbumModalOpen, setIsPhotoAlbumModalOpen] = useState(false);
    const [isInstagramModalOpen, setIsInstagramModalOpen] = useState(false);
    const [isCvModalOpen, setIsCvModalOpen] = useState(false);
    const [contactOpen, setContactOpen] = useState(false);
    const [privateWorkshopOpen, setPrivateWorkshopOpen] = useState(false);
    const [isConsultationRequestModalOpen, setIsConsultationRequestModalOpen] = useState(false);
    const [isReviewsModalOpen, setIsReviewsModalOpen] = useState(false);
    const [isPartnersModalOpen, setIsPartnersModalOpen] = useState(false);
    const [legalModalContent, setLegalModalContent] = useState<{ title: string; content: React.ReactNode } | null>(null);
    const [isProductCheckoutOpen, setIsProductCheckoutOpen] = useState(false);
    const [offerWorkshop, setOfferWorkshop] = useState(restoredWorkshop);
    const [lastScrollPos, setLastScrollPos] = useState(0);



    const [openedWorkshopId, setOpenedWorkshopId] = useState<number | null>(() => restoredWorkshop()?.id ?? null);
    const [noteToDownload, setNoteToDownload] = useState<NoteResource | null>(null);

    const [attachmentToView, setAttachmentToView] = useState<any>(null);
    const [invoiceToView, setInvoiceToView] = useState<{ user: User; subscription: Subscription } | null>(null);
    const [certificateToView, setCertificateToView] = useState<{ subscription: Subscription; workshop: Workshop } | null>(null);

    const [watchData, setWatchData] = useState<{ workshop: Workshop, recording: Recording } | null>(null);
    const [paymentModalIntent, setPaymentModalIntent] = useState<PaymentIntent | null>(null);
    const [giftModalIntent, setGiftModalIntent] = useState<{ workshop: Workshop, pkg: Package | null, initialData?: any } | null>(null);




    // Dynamic Payment Info from Subscription API
    const [subscriptionApiResponse, setSubscriptionApiResponse] = useState<SubscriptionCreateResponse | null>(null);
    const [charityApiResponse, setCharityApiResponse] = useState<CharityCreateResponse | null>(null);
    const isCreatingSubscription = useRef(false);

    // Authentication & Navigation Flow State
    const [postLoginPaymentIntent, setPostLoginPaymentIntent] = useState<PaymentIntent | null>(null);
    const [postLoginGiftIntent, setPostLoginGiftIntent] = useState<{ workshop: Workshop, pkg: Package | null, initialData?: any } | null>(null);
    const [postLoginAnnualPackageIntent, setPostLoginAnnualPackageIntent] = useState<number[] | null>(null);

    // New state to handle Navigation Hub logic
    const [returnToHub, setReturnToHub] = useState(false);
    const [pendingHubAction, setPendingHubAction] = useState<'profile' | 'live' | null>(null);
    const [isPaymentSuccess, setIsPaymentSuccess] = useState(false);

    const initialHubOpenRef = useRef(false);
    const initialPublicPath = useRef(publicPath);

    const finishIntro = useCallback(() => {
        setIntroStage('done');
    }, []);

    useEffect(() => {
        if (introStage === 'loading' && !isInitialLoading) setIntroStage('welcome');
        if (introStage !== 'welcome') return;
        const timer = window.setTimeout(finishIntro, 1500);
        return () => window.clearTimeout(timer);
    }, [introStage, isInitialLoading, finishIntro]);

    const knownPath = ['/', '/offers', '/boutique/cart', '/workshops/live', '/workshops/recorded'].includes(publicPath) || publicLinks.some(link => link.path === publicPath);
    const is404 = !knownPath && !['/index.php', '/index.html'].includes(publicPath);
    const modalPaths = ['/drhope/about', '/drhope/media', '/drhope/press', '/drhope/moments-album', '/drhope/hope-messages', '/drhope/workshop-media', '/drhope/exercises-content', '/offers'];
    const modalPath = modalPaths.includes(publicPath) ? publicPath : null;
    usePublicContent(modalPath ?? (contactOpen ? 'contact' : ''));
    const isBoutiquePath = publicPath === '/boutique' || publicPath === '/boutique/cart';
    const isWorkshopPath = publicPath === '/' || publicPath === '/workshops' || publicPath.startsWith('/workshops/') || modalPath !== null || isBoutiquePath;

    const updatePath = useCallback((path: string, replace = false) => {
        if (path !== window.location.pathname) {
            if (replace) window.history.replaceState({}, '', path);
            else window.history.pushState({}, '', path);
        }
        initialPublicPath.current = '';
        setPublicPath(path);
        setCurrentPage(Page.WORKSHOPS);
        setOpenedWorkshopId(null);
        setOfferWorkshop(null);
        window.scrollTo(0, 0);
    }, []);

    useEffect(() => {
        if (['/index.php', '/index.html'].includes(window.location.pathname)) updatePath('/', true);
        const pop = () => updatePath(window.location.pathname);
        window.addEventListener('popstate', pop);
        return () => window.removeEventListener('popstate', pop);
    }, [updatePath]);

    useEffect(() => {
        const key = `nawaya:scroll:${window.location.pathname}`;
        const target = isPageReload() && initialPublicPath.current === publicPath ? Number(sessionStorage.getItem(key) || 0) : 0;
        let observer: ResizeObserver | undefined;
        let settleTimer: number | undefined;
        let restoring = target > 0;

        const stopRestoring = () => {
            restoring = false;
            observer?.disconnect();
            window.clearTimeout(settleTimer);
        };
        const restore = () => {
            if (!restoring) return;
            window.clearTimeout(settleTimer);
            if (document.documentElement.scrollHeight - window.innerHeight < target) return;
            settleTimer = window.setTimeout(() => {
                window.scrollTo({ top: target, behavior: 'instant' });
                stopRestoring();
            }, 300);
        };
        if (restoring) {
            observer = new ResizeObserver(restore);
            observer.observe(document.body);
            restore();
        }
        const savePosition = () => {
            if (!restoring && window.location.pathname === publicPath) sessionStorage.setItem(key, String(window.scrollY));
        };
        const stopOnKeyboardScroll = (event: KeyboardEvent) => {
            if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) stopRestoring();
        };
        window.addEventListener('scroll', savePosition, { passive: true });
        window.addEventListener('pagehide', savePosition);
        window.addEventListener('wheel', stopRestoring, { passive: true });
        window.addEventListener('touchstart', stopRestoring, { passive: true });
        window.addEventListener('keydown', stopOnKeyboardScroll);
        return () => {
            stopRestoring();
            window.removeEventListener('scroll', savePosition);
            window.removeEventListener('pagehide', savePosition);
            window.removeEventListener('wheel', stopRestoring);
            window.removeEventListener('touchstart', stopRestoring);
            window.removeEventListener('keydown', stopOnKeyboardScroll);
        };
    }, [publicPath]);

    const openedWorkshopTitle = workshops.find(workshop => workshop.id === openedWorkshopId)?.title
        ?? (offerWorkshop?.id === openedWorkshopId ? offerWorkshop.title : undefined);
    useEffect(() => {
        const state = window.history.state;
        window.history.replaceState({
            ...state,
            nawayaWorkshop: openedWorkshopId && openedWorkshopTitle ? { id: openedWorkshopId, title: openedWorkshopTitle } : null,
        }, '');
    }, [openedWorkshopId, openedWorkshopTitle]);

    // --- Effects ---

    useEffect(() => {
        if (currentUser) {
            if (postLoginPaymentIntent) {
                if (postLoginPaymentIntent.type === 'workshop') {
                    // Re-trigger enroll request to create subscription and get real price
                    handleEnrollRequest(postLoginPaymentIntent.item as Workshop, postLoginPaymentIntent.pkg || null);
                } else {
                    setPaymentModalIntent(postLoginPaymentIntent);
                    setIsPaymentModalOpen(true);
                }
                setPostLoginPaymentIntent(null);
            }
            if (postLoginGiftIntent) { setGiftModalIntent(postLoginGiftIntent); setIsGiftModalOpen(true); setPostLoginGiftIntent(null); }
            if (postLoginAnnualPackageIntent) {
                setCurrentPage(Page.ANNUAL_PACKAGE);
                // No need to clear it here, it will be cleared when we leave the annual package page or use it
            }
        }
    }, [currentUser, postLoginPaymentIntent, postLoginGiftIntent, postLoginAnnualPackageIntent]);

    // A live broadcast exists (online workshop with the live link set in the dashboard) - this decides whether the hub shows the live button
    const liveLinkExists = !!(currentUser && earliestWorkshop && earliestWorkshop.package_type !== 'onsite' && String(earliestWorkshop.online_link || '').trim());
    // ...and this user is subscribed to it - she gets the live prompt instead of the hub
    const isSubscribedToEarliest = !!(earliestWorkshop && (earliestWorkshop.is_subscribed || (currentUser?.subscriptions || []).some(
        sub => Number(sub.workshopId) === Number(earliestWorkshop.id) && sub.status !== 'REFUNDED' && !sub.isPayItForwardDonation
    )));
    const hasLiveForUser = liveLinkExists && isSubscribedToEarliest;
    const hasLiveForUserRef = useRef(false);
    hasLiveForUserRef.current = hasLiveForUser;

    // "Where would you like to go?" opens automatically only for logged-in users (after the intro).
    // It waits a moment for the live data to load, and is skipped when the live prompt is shown instead.
    useEffect(() => {
        if (introStage !== 'done' || !currentUser || initialHubOpenRef.current) return;
        const timer = window.setTimeout(() => {
            if (initialHubOpenRef.current) return;
            initialHubOpenRef.current = true;
            if (!hasLiveForUserRef.current) setIsNavigationHubOpen(true);
        }, 1200);
        return () => window.clearTimeout(timer);
    }, [introStage, currentUser]);

    // Live-stream prompt: for subscribers only, and only when the live link is set in the dashboard.
    // It shows on every page load / login while the link exists; closing it only hides it until the next load.
    const livePromptDismissedRef = useRef(false);
    useEffect(() => {
        if (!currentUser) { livePromptDismissedRef.current = false; setShowLivePrompt(false); return; }
        if (!earliestWorkshop || livePromptDismissedRef.current) return;
        const isPreview = (import.meta as any).env?.DEV && new URLSearchParams(window.location.search).get('preview_live_prompt') === '1';
        if (isPreview) { setShowLivePrompt(true); return; }
        if (!hasLiveForUser) { setShowLivePrompt(false); return; }
        setShowLivePrompt(true);
        setIsNavigationHubOpen(false);
    }, [currentUser, earliestWorkshop, hasLiveForUser]);

    const closeLivePrompt = () => {
        livePromptDismissedRef.current = true;
        setShowLivePrompt(false);
    };

    // Open the profile after returning from the payment result page (/?open=profile)
    useEffect(() => {
        if (!currentUser) return;
        const params = new URLSearchParams(window.location.search);
        if (params.get('open') !== 'profile') return;
        window.history.replaceState({}, '', window.location.pathname);
        fetchProfile();
        setIsProfileOpen(true);
    }, [currentUser]);

    // Handle Admin Impersonation Link
    useEffect(() => {
        const searchParams = new URLSearchParams(window.location.search);
        const authParam = searchParams.get('auth');

        if (authParam) {
            try {
                // Decode Base64 with robust UTF-8 support for Arabic characters
                const binString = atob(authParam.replace(/-/g, '+').replace(/_/g, '/'));
                const decodedJson = decodeURIComponent(
                    binString.split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
                );
                const authData = JSON.parse(decodedJson);

                if (authData && authData.token && authData.user) {


                    // Call UserContext to set user
                    adminLogin(authData);

                    // Clean URL
                    const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
                    window.history.replaceState({ path: newUrl }, '', newUrl);

                    // Open Profile
                    setIsProfileOpen(true);
                    setIsNavigationHubOpen(false); // Close hub if open to focus on profile
                    initialHubOpenRef.current = true; // Mark as opened to prevent auto-hub opening



                    showToast(`تم تسجيل الدخول كـ ${authData.user.name}`, 'success');
                }
            } catch (e) {

                showToast('رابط الدخول غير صالح', 'error');
            }
        }
    }, []);

    // Determine if user is subscribed to the earliest workshop
    const isSubscribedToLive = useMemo(() => {
        if (!earliestWorkshop) return false;

        // Priority 1: Check if API directly says subscribed
        if (earliestWorkshop.is_subscribed) return true;

        if (!currentUser) return false;

        // Priority 2: Manual check in current user subscriptions
        return (currentUser.subscriptions || []).some(
            sub => Number(sub.workshopId) === Number(earliestWorkshop.id) &&
                sub.status !== SubscriptionStatus.REFUNDED &&
                !sub.isPayItForwardDonation
        );
    }, [currentUser, earliestWorkshop]);



    // Determine if there is an active live stream right now


    // --- Handlers ---

    const showToast = (message: string, type: 'success' | 'warning' | 'error' = 'success') => {
        const id = Date.now().toString();
        setToasts(prev => [...prev, { id, message, type }]);
    };

    useEffect(() => { if (is404) updatePath('/', true); }, [is404, updatePath]);

    const handleLoginClick = (hideRegister = false) => {
        setAuthModalInitialView('login');
        setAuthModalHideRegister(false);
        setIsAuthModalOpen(true);
    };

    const handleRegisterClick = () => {
        setAuthModalInitialView('register');
        setAuthModalHideRegister(false);
        setIsAuthModalOpen(true);
    };

    // Ref to track the opened payment window
    const paymentWindowRef = useRef<Window | null>(null);

    const handleOpenPayment = useCallback((url?: string) => {
        if (url === 'CLOSE') {
            if (paymentWindowRef.current && !paymentWindowRef.current.closed) {
                paymentWindowRef.current.close();
            }
            paymentWindowRef.current = null;
            return;
        }

        if (url) {
            // If we have a pending window open, redirect it
            if (paymentWindowRef.current && !paymentWindowRef.current.closed) {
                try {
                    paymentWindowRef.current.location.href = url;
                    paymentWindowRef.current = null; // Clear ref after use
                } catch (e) {
                    // If window was closed or disconnected in between
                    window.location.href = url;
                }
            } else {
                // Fallback: Open new window if no pending window exists
                // If it fails (blocked), we redirect the current window
                const newWin = window.open(url, '_blank');
                if (!newWin || newWin.closed || typeof newWin.closed === 'undefined') {
                    window.location.href = url;
                }
            }
        } else {
            // Open a loading window immediately (triggered by user click)
            const w = window.open('', '_blank');
            if (w) {
                paymentWindowRef.current = w;
                w.document.write(`
                    <html>
                        <head>
                            <title>جاري التحويل...</title>
                            <meta charset="UTF-8">
                            <meta name="viewport" content="width=device-width, initial-scale=1.0">
                            <style>
                                body { font-family: sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8fafc; color: #334155; text-align: center; padding: 20px; }
                                .loader { width: 48px; height: 48px; border: 5px solid #e2e8f0; border-bottom-color: #d946ef; border-radius: 50%; display: inline-block; box-sizing: border-box; animation: rotation 1s linear infinite; margin-bottom: 20px; }
                                @keyframes rotation { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
                                h2 { margin: 0 0 10px; color: #4a1d64; font-size: 20px; }
                                p { font-size: 14px; margin: 0; opacity: 0.8; line-height: 1.5; }
                            </style>
                        </head>
                        <body>
                            <span class="loader"></span>
                            <h2>جاري تحويلك لبوابة الدفع الإلكتروني</h2>
                            <p>يرجى الانتظار ولا تغلق هذه الصفحة، سيتم توجيهك الآن لإتمام العملية بأمان...</p>
                        </body>
                    </html>
                `);
            } else {
                // Pop-up blocked? We'll handle it when the URL comes back by using location.href
                console.warn('Pop-up blocked or not supported');
            }
        }
    }, []);

    const handleAttachmentView = useCallback((note: NoteResource) => {
        setAttachmentToView(note);
    }, []);

    const handleAttachmentClose = useCallback(() => {
        setAttachmentToView(null);
    }, []);

    // Helper to process Live Stream Access Logic
    const processLiveStreamAccess = (user: User, freshEarliest?: EarliestWorkshopData | null) => {
        const activeEarliest = freshEarliest !== undefined ? freshEarliest : earliestWorkshop;

        let targetWorkshop: Workshop | null = null;
        let isSubscribed = false;

        // Option A: Check activeEarliest first if subscribed
        if (activeEarliest && activeEarliest.is_subscribed) {
            const found = workshops.find(w => Number(w.id) === Number(activeEarliest.id));
            if (found) {
                targetWorkshop = found;
                isSubscribed = true;
            } else {
                targetWorkshop = {
                    id: activeEarliest.id,
                    title: activeEarliest.title || 'بث مباشر',
                    instructor: 'مدرب نوايا',
                    startDate: activeEarliest.start_date || '',
                    startTime: activeEarliest.start_time || '',
                    location: (activeEarliest.package_type === 'online' ? 'أونلاين' : activeEarliest.package_type === 'onsite' ? 'حضوري' : 'أونلاين وحضوري') as any,
                    isRecorded: false,
                    zoomLink: activeEarliest.online_link || '',
                    online_link: activeEarliest.online_link || '',
                    country: 'الإمارات',
                    isVisible: true,
                } as Workshop;
                isSubscribed = true;
            }
        }

        // Option B: Check user.subscriptions if no activeEarliest target found
        if (!targetWorkshop && user?.subscriptions?.length) {
            const userSubscribedLiveWorkshops = user.subscriptions
                .filter(sub => sub.status !== 'REFUNDED' && !sub.isPayItForwardDonation)
                .map(sub => workshops.find(w => Number(w.id) === Number(sub.workshopId)))
                .filter((w): w is Workshop => !!w && !w.isRecorded && !isWorkshopExpired(w))
                .sort((a, b) => new Date(`${a.startDate}T${a.startTime}:00Z`).getTime() - new Date(`${b.startDate}T${b.startTime}:00Z`).getTime());

            if (userSubscribedLiveWorkshops.length > 0) {
                targetWorkshop = userSubscribedLiveWorkshops[0];
                isSubscribed = true;
            }
        }

        // Option C: Fallback to earliest upcoming public workshop
        if (!targetWorkshop) {
            targetWorkshop = workshops
                .filter(w => w.isVisible && !w.isRecorded && !isWorkshopExpired(w))
                .sort((a, b) => new Date(`${a.startDate}T${a.startTime}:00Z`).getTime() - new Date(`${b.startDate}T${b.startTime}:00Z`).getTime())[0] || null;

            if (targetWorkshop) {
                isSubscribed = (user.subscriptions || []).some(
                    sub => Number(sub.workshopId) === Number(targetWorkshop!.id) &&
                        sub.status !== 'REFUNDED' &&
                        !sub.isPayItForwardDonation
                );
            }
        }

        if (!targetWorkshop) {
            showToast('لا توجد ورش مباشرة متاحة حالياً', 'warning');
            return;
        }

        if (isSubscribed) {
            if (activeEarliest && Number(activeEarliest.id) === Number(targetWorkshop.id) && activeEarliest.package_type === 'onsite') {
                showToast('هذه الورشة حضورياً بمقر الورشة فقط', 'success');
                return;
            }

            const bestLink = targetWorkshop.online_link ||
                (activeEarliest && Number(activeEarliest.id) === Number(targetWorkshop.id) ? activeEarliest.online_link : null) ||
                targetWorkshop.zoomLink;

            if (bestLink) {
                const targetWithSub = { ...targetWorkshop, is_subscribed: true };
                setWatchData({ workshop: targetWithSub, recording: { name: 'بث مباشر', url: bestLink } as Recording });
            } else {
                showToast('الرابط سوف يظهر قريباً', 'warning');
            }
        } else {
            setShowSubscriptionAlert(true);
            setCurrentPage(Page.WORKSHOPS);
            setTimeout(() => handleScrollToSection('live_stream_card'), 100);
        }
    };

    // Dedicated handler for clicking "Enter Broadcast" from the Card
    const handleLiveStreamCardLogin = () => {
        setPendingHubAction('live'); // Set intent to 'live'
        setReturnToHub(false); // Do not return to hub on cancel, just stay on page
        handleLoginClick(false);
    };

    // Handles Auth Modal Closing (X button)
    const handleAuthModalClose = useCallback(() => {
        setIsAuthModalOpen(false);
        // If the user came from Navigation Hub and closed without logging in
        if (returnToHub) {
            setReturnToHub(false);
            setPendingHubAction(null);
            // Small delay to ensure smooth transition
            setTimeout(() => setIsNavigationHubOpen(true), 100);
        } else {
            // If simply closing modal and had a pending action (like from Card), clear it
            setPendingHubAction(null);
        }
    }, [returnToHub]);

    // Handles Auth Modal Success (Login/Register)
    const handleAuthModalSuccess = useCallback(async (user: User, message?: string) => {
        setIsAuthModalOpen(false);
        showToast(message || `مرحباً ${user.fullName}`);

        // IMPORTANT: Refresh earliest workshop and profile data immediately after login 
        // We use Promise.all to fetch fresh data to avoid closure issues with state
        const [freshEarliest] = await Promise.all([
            fetchEarliestWorkshop(),
            fetchProfile()
        ]);

        // Small delay to ensure state and DOM are ready
        setTimeout(() => {
            if (pendingHubAction === 'profile') {
                setIsProfileOpen(true);
            } else if (pendingHubAction === 'live') {
                processLiveStreamAccess(user, freshEarliest);
            }
            // Cleanup intents
            setReturnToHub(false);
            setPendingHubAction(null);
        }, 100);
    }, [fetchEarliestWorkshop, fetchProfile, pendingHubAction, processLiveStreamAccess, showToast]);

    const handleNavigate = useCallback((target: Page | string) => {
        if (target === Page.PROFILE) {
            if (currentUser) {
                fetchProfile(); // Sync profile data before opening
                setIsProfileOpen(true);
            } else {
                handleLoginClick(false);
            }
        }
        else if (target === Page.REVIEWS) setIsReviewsModalOpen(true);
        else if (target === Page.PARTNERS) setIsPartnersModalOpen(true);
        else if (target === Page.BOUTIQUE) updatePath('/boutique');
        else if (target === 'cart') updatePath('/boutique/cart');
        else if (target === Page.WORKSHOPS) updatePath('/');
    }, [currentUser, fetchProfile, handleLoginClick, updatePath]);

    const openDestination = useCallback((path: string) => {
        switch (path) {
            case '/drhope/contact': setContactOpen(true); break;
            case '/drhope/private-workshop': setPrivateWorkshopOpen(true); break;
            case '/drhope/consultation': setIsConsultationRequestModalOpen(true); break;
            case '/partners': setIsPartnersModalOpen(true); break;
            case '/instagram-lives': setIsInstagramModalOpen(true); break;
            case '/reviews': setIsReviewsModalOpen(true); break;
            default: updatePath(path);
        }
    }, [updatePath]);

    useEffect(() => {
        const directPath = window.location.pathname;
        if (!directDialogs.includes(directPath)) return;
        updatePath('/', true);
        openDestination(directPath);
    }, [openDestination, updatePath]);

    const handleScrollToSection = useCallback((sectionId: string) => {
        if (currentPage !== Page.WORKSHOPS || !isWorkshopPath) {
            if (!isWorkshopPath) updatePath('/');
            else setCurrentPage(Page.WORKSHOPS);
            // Wait for WorkshopsPage to mount if it was lazy-loaded or not active
            setTimeout(() => {
                const element = document.getElementById(sectionId);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                }
            }, 150);
        } else {
            const element = document.getElementById(sectionId);
            if (element) element.scrollIntoView({ behavior: 'smooth' });
        }
    }, [currentPage, isWorkshopPath, updatePath]);



    const handleCheckout = () => { if (currentUser) setIsProductCheckoutOpen(true); else handleLoginClick(false); };

    const handleProductOrderConfirm = useCallback((isCard: boolean) => {
        if (!currentUser || !cart || !cart.items) return;
        const cartItems = cart.items.map(item => ({ productId: item.product.id || item.product_id, quantity: item.quantity, price: item.price || item.product.price }));
        const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const taxAmount = subtotal * 0.05;
        const totalAmount = subtotal + taxAmount;
        placeOrder(currentUser.id, { products: cartItems, totalAmount, taxAmount }, isCard ? OrderStatus.COMPLETED : OrderStatus.PENDING);
        showToast(isCard ? 'تمت عملية الشراء بنجاح!' : 'تم استلام طلبك وهو قيد المراجعة.', 'success');
        setIsProductCheckoutOpen(false);
        // Cart clearing is handled by server or context refresh usually, but placeOrder mock might need update or we rely on backend.
        // For now assuming placeOrder handles it or we manually refresh cart.
        // Actually API placeOrder should clear cart on backend.
    }, [currentUser, cart, placeOrder, showToast]);

    const isExclusiveWorkshop = (workshop: Workshop) =>
        workshop.is_exclusive === true || workshops.some(item => item.id === workshop.id && item.is_exclusive === true);

    const showWorkshopBookingError = (message: string) => {
        showToast(message, 'error');
        if (message === EXCLUSIVE_WORKSHOP_MESSAGE) void refreshWorkshops();
    };

    const handleEnrollRequest = useCallback(async (workshop: Workshop, selectedPackage: Package | null) => {
        if (isExclusiveWorkshop(workshop)) {
            showToast(EXCLUSIVE_WORKSHOP_MESSAGE, 'warning');
            return;
        }
        if (!selectedPackage || isCreatingSubscription.current) return;

        if (!currentUser) {
            setOpenedWorkshopId(null);
            setPostLoginPaymentIntent({
                type: 'workshop',
                item: workshop,
                pkg: selectedPackage,
                amount: getPackageEffectivePrice(selectedPackage)
            });
            handleLoginClick(false);
            return;
        }

        isCreatingSubscription.current = true;
        let failureMessage = 'فشل إنشاء طلب الاشتراك، يرجى المحاولة لاحقاً.';
        const result = await createSubscription({
            package_id: selectedPackage.id,
            subscription_type: 'myself'
        }, message => { failureMessage = message; });
        isCreatingSubscription.current = false;

        if (result) {
            setOpenedWorkshopId(null);
            setSubscriptionApiResponse(result);
            const apiPrice = result.subscriptions[0]?.subscription_details.price;

            // Prioritize package price (especially if discounted and offer is active)
            const packagePrice = getPackageEffectivePrice(selectedPackage);

            // Fix: handle 0 case strictly. If API says 0 OR package says 0 (free), use 0.
            // Also handle potential string '0' response
            const isApiFree = String(apiPrice) === '0';
            const isPackageFree = packagePrice === 0;
            const isWorkshopFree = workshop.isFree === true;

            const finalPrice = (isApiFree || isPackageFree || isWorkshopFree) ? 0 : packagePrice;

            if (finalPrice === 0) {
                // For free workshops, we now open the modal with 0 amount to show internal success
                setIsPaymentSuccess(false);
                const intent: PaymentIntent = {
                    type: 'workshop',
                    item: workshop,
                    pkg: selectedPackage,
                    amount: 0
                };
                setPaymentModalIntent(intent);
                setIsPaymentModalOpen(true);
                return;
            }

            setIsPaymentSuccess(false);
            const intent: PaymentIntent = {
                type: 'workshop',
                item: workshop,
                pkg: selectedPackage,
                amount: finalPrice
            };
            setPaymentModalIntent(intent);
            setIsPaymentModalOpen(true);
        } else {
            showWorkshopBookingError(failureMessage);
        }
    }, [currentUser, createSubscription, handleLoginClick, isExclusiveWorkshop, showToast, showWorkshopBookingError]);

    const handleGiftRequest = useCallback((workshop: Workshop, selectedPackage: Package | null) => {
        if (isExclusiveWorkshop(workshop)) {
            showToast(EXCLUSIVE_WORKSHOP_MESSAGE, 'warning');
            return;
        }
        setOpenedWorkshopId(null);
        setGiftModalIntent({ workshop, pkg: selectedPackage });
        setIsGiftModalOpen(true);
    }, [isExclusiveWorkshop, showToast]);

    const handleWatchBack = useCallback(() => {
        setWatchData(null);
    }, []);

    const handlePaymentSubmit = async (method: 'CARD' | 'BANK_TRANSFER') => {
        if (!paymentModalIntent || !currentUser || !subscriptionApiResponse) return;
        const { item } = paymentModalIntent;
        if (isExclusiveWorkshop(item as Workshop)) {
            showToast(EXCLUSIVE_WORKSHOP_MESSAGE, 'warning');
            return;
        }

        const subscriptionIds = subscriptionApiResponse.subscriptions.map(s => s.subscription_id);
        if (subscriptionIds.length === 0) {
            showToast('خطأ في بيانات الاشتراك.', 'error');
            return;
        }

        // Show loading message and open window immediately
        if (method === 'CARD') {
            showToast('جاري تجهيز بوابة الدفع...', 'success');
            handleOpenPayment(); // Open loading window
        }

        const paymentResult = await processSubscriptionPayment({
            subscription_id: subscriptionIds.length === 1 ? subscriptionIds[0] : subscriptionIds,
            payment_type: method === 'CARD' ? 'online' : 'bank_transfer'
        });

        if (paymentResult?.key === 'success') {
            if (method === 'CARD' && paymentResult.data.invoice_url) {
                handleOpenPayment(paymentResult.data.invoice_url);
                return;
            }

            showToast(paymentResult.data?.message || paymentResult.msg || 'تم الاشتراك بنجاح!', 'success');
            setIsPaymentSuccess(true);
            fetchProfile(); // Refresh profile in background
        } else {
            showWorkshopBookingError(paymentResult?.msg || 'فشل إتمام العملية لبدء الدفع.');
            if (method === 'CARD' && paymentWindowRef.current) {
                paymentWindowRef.current.close();
                paymentWindowRef.current = null;
            }
        }
    };

    const handleCharityPaymentSubmit = async (method: 'CARD' | 'BANK_TRANSFER') => {
        if (!paymentModalIntent || !currentUser || !charityApiResponse) return;
        if (isExclusiveWorkshop(paymentModalIntent.item as Workshop)) {
            showToast(EXCLUSIVE_WORKSHOP_MESSAGE, 'warning');
            return;
        }

        const charityId = charityApiResponse.charity_id;

        // Show loading message and open window immediately
        if (method === 'CARD') {
            showToast('جاري تجهيز بوابة الدفع...', 'success');
            handleOpenPayment(); // Open loading window
        }

        const paymentResult = await processCharityPayment({
            charity_id: charityId,
            payment_type: method === 'CARD' ? 'online' : 'bank_transfer'
        });

        if (paymentResult?.key === 'success') {
            if (method === 'CARD' && paymentResult.data.invoice_url) {
                handleOpenPayment(paymentResult.data.invoice_url);
                return;
            }

            showToast(paymentResult.data?.message || paymentResult.msg || 'تمت المساهمة بنجاح!', 'success');
            setIsPaymentSuccess(true);
            fetchProfile();
        } else {
            showWorkshopBookingError(paymentResult?.msg || 'فشل إتمام العملية.');
            if (method === 'CARD' && paymentWindowRef.current) {
                paymentWindowRef.current.close();
                paymentWindowRef.current = null;
            }
        }
    };

    const handleGiftProceed = async (data: { type: 'friend' | 'fund'; recipients?: any[]; giftMessage?: string; seats?: number; totalAmount: number }) => {
        if (!giftModalIntent) return;
        const { workshop, pkg } = giftModalIntent;
        if (isExclusiveWorkshop(workshop)) {
            showToast(EXCLUSIVE_WORKSHOP_MESSAGE, 'warning');
            return;
        }

        if (!currentUser) {
            setIsGiftModalOpen(false);
            setPostLoginGiftIntent({ workshop, pkg, initialData: data });
            handleLoginClick(false);
            return;
        }

        if (!pkg || isCreatingSubscription.current) return;

        if (data.type === 'friend') {
            isCreatingSubscription.current = true;
            let failureMessage = 'فشل إنشاء طلب الإهداء.';
            const createResult = await createSubscription({
                package_id: pkg.id,
                subscription_type: 'gift',
                recipient_name: data.recipients?.map(r => r.name),
                recipient_phone: data.recipients?.map(r => r.originalPhone || r.phone),
                recipient_email: data.recipients?.map(r => r.email),
                country_id: data.recipients?.map(r => r.countryId || 1)
            }, message => { failureMessage = message; });
            isCreatingSubscription.current = false;

            if (createResult) {
                setIsGiftModalOpen(false);
                setSubscriptionApiResponse(createResult);
                const intent: PaymentIntent = {
                    type: 'gift',
                    item: workshop,
                    pkg: pkg,
                    amount: createResult.subscriptions.reduce((sum, s) => sum + s.subscription_details.price, 0),
                    recipientDetails: data
                };
                setPaymentModalIntent(intent);
                setIsPaymentModalOpen(true);
            } else {
                showWorkshopBookingError(failureMessage);
            }
        } else if (data.type === 'fund') {
            isCreatingSubscription.current = true;
            let failureMessage = 'فشل إنشاء طلب مساهمة خيرية.';
            const createResult = await buyCharitySeats({
                package_id: pkg.id,
                number_of_seats: data.seats || 1
            }, message => { failureMessage = message; });
            isCreatingSubscription.current = false;

            if (createResult) {
                setIsGiftModalOpen(false);
                setCharityApiResponse(createResult);
                const intent: PaymentIntent = {
                    type: 'payItForward',
                    item: workshop,
                    pkg: pkg,
                    amount: createResult.charity_details.price,
                    recipientDetails: data
                };
                setPaymentModalIntent(intent);
                setIsPaymentModalOpen(true);
            } else {
                showWorkshopBookingError(failureMessage);
            }
        }
    };

    const isHomePage = currentPage === Page.WORKSHOPS || currentPage === Page.ANNUAL_PACKAGE;

    return (
        <div className={`min-h-screen flex flex-col font-sans selection:bg-fuchsia-500/30 ${isHomePage ? 'bg-white text-slate-900' : 'bg-theme-gradient text-slate-200'}`}>

            {showLivePrompt && currentUser && earliestWorkshop && (
                <Suspense fallback={null}>
                    <LiveJoinPrompt
                        isOpen={showLivePrompt}
                        title={earliestWorkshop.title}
                        startDate={earliestWorkshop.start_date}
                        startTime={earliestWorkshop.start_time}
                        onClose={closeLivePrompt}
                        onJoin={() => { closeLivePrompt(); processLiveStreamAccess(currentUser); }}
                    />
                </Suspense>
            )}

            {showSubscriptionAlert && currentUser && earliestWorkshop && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-6 pointer-events-none">
                    <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm pointer-events-auto transition-opacity duration-500 animate-fadeIn" onClick={() => setShowSubscriptionAlert(false)}></div>

                    <div className="relative w-full max-w-lg bg-theme-gradient rounded-[2rem] shadow-[0_0_50px_rgba(192,38,211,0.3)] border border-fuchsia-500/50 overflow-hidden transform animate-zoomIn pointer-events-auto">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-fuchsia-600/10 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2"></div>
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600/10 blur-[100px] rounded-full translate-y-1/2 -translate-x-1/2"></div>

                        <div className="relative z-10 p-8 sm:p-10 flex flex-col items-center text-center">
                            <button
                                onClick={() => setShowSubscriptionAlert(false)}
                                className="absolute top-6 right-6 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all transform hover:rotate-90"
                            >
                                <CloseIcon className="w-5 h-5" />
                            </button>

                            <div className="mb-6 relative">
                                <div className="w-20 h-20 bg-gradient-to-tr from-fuchsia-500 to-purple-600 rounded-2xl rotate-12 flex items-center justify-center shadow-2xl shadow-fuchsia-500/20">
                                    <SparklesIcon className="w-10 h-10 text-white animate-pulse" />
                                </div>
                            </div>

                            <h3 className="text-white text-2xl sm:text-3xl font-black mb-4 tracking-tight leading-tight">
                                أنتِ غير مشتركة
                            </h3>
                            <p className="text-slate-300 text-base sm:text-lg mb-8 leading-relaxed font-medium">
                                للاستمتاع بكافة مميزات الورشة وحضور البث المباشر، يُرجى إكمال عملية الاشتراك.
                            </p>

                            <button
                                onClick={() => {
                                    setOpenedWorkshopId(Number(earliestWorkshop.id));
                                    setShowSubscriptionAlert(false);
                                }}
                                className="group relative w-full sm:w-auto px-10 py-4 bg-white text-purple-900 font-extrabold text-lg rounded-2xl hover:bg-pink-100 transition-all duration-300 transform hover:scale-105 shadow-xl active:scale-95 flex items-center justify-center gap-3 overflow-hidden"
                            >
                                <span className="relative z-10">يمكنكِ الاشتراك</span>
                                <svg className="w-5 h-5 transform group-hover:translate-x-1 transition-transform relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
                                </svg>
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showLinkSoonAlert && currentUser && earliestWorkshop && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-6 pointer-events-none">
                    <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm pointer-events-auto transition-opacity duration-500 animate-fadeIn" onClick={() => setShowLinkSoonAlert(false)}></div>

                    <div className="relative w-full max-w-lg bg-theme-gradient rounded-[2rem] shadow-[0_0_50px_rgba(192,38,211,0.3)] border border-fuchsia-500/50 overflow-hidden transform animate-zoomIn pointer-events-auto">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-fuchsia-600/10 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2"></div>
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600/10 blur-[100px] rounded-full translate-y-1/2 -translate-x-1/2"></div>

                        <div className="relative z-10 p-8 sm:p-10 flex flex-col items-center text-center">
                            <button
                                onClick={() => setShowLinkSoonAlert(false)}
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
                                    {earliestWorkshop.start_date} | {earliestWorkshop.start_time}
                                </p>
                                <p className="text-pink-200 text-sm font-bold">
                                    بتوقيت دولة الإمارات العربية المتحدة
                                </p>
                            </div>

                            <button
                                onClick={() => setShowLinkSoonAlert(false)}
                                className="group relative w-full sm:w-auto px-10 py-4 bg-white text-purple-900 font-extrabold text-lg rounded-2xl hover:bg-pink-100 transition-all duration-300 transform hover:scale-105 shadow-xl active:scale-95 flex items-center justify-center gap-3 overflow-hidden"
                            >
                                <span className="relative z-10">حسناً</span>
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                            </button>
                        </div>
                    </div>
                </div>
            )}



            {introStage !== 'done' && <IntroAnimation stage={introStage} />}
            <Header
                onLoginClick={handleLoginClick}
                onRegisterClick={handleRegisterClick}
                onNavigate={handleNavigate}
                onScrollToSection={handleScrollToSection}
                onShowVideo={() => openDestination('/drhope/media')}
                onShowBio={() => openDestination('/drhope/about')}
                onShowWorkshopMedia={() => openDestination('/drhope/workshop-media')}
                onShowResources={() => openDestination('/drhope/exercises-content')}
                onShowPhotoAlbum={() => openDestination('/drhope/moments-album')}
                onShowInstagram={() => openDestination('/instagram-lives')}
                onShowPress={() => openDestination('/drhope/press')}
                onShowLetters={() => openDestination('/drhope/hope-messages')}
                onShowSocial={() => openDestination('/drhope/contact')}
                isMobileMenuOpen={isMobileMenuOpen}
                setIsMobileMenuOpen={setIsMobileMenuOpen}
                onBoutiqueClick={() => openDestination('/boutique')}
                onRequestConsultationClick={() => openDestination('/drhope/consultation')}
                onOpenNavigationHub={() => setIsNavigationHubOpen(true)}
                isHomePage={publicPath === '/'}
                isVisible={introStage === 'done'}
            />

            <main dir="rtl" style={{ paddingTop: 'max(6rem, calc(var(--nawaya-header-h, 6rem) + var(--nawaya-ticker-pad, 0px)))' }} className="nawaya-public flex-1 pb-8">
                <SiteNotices onRoute={openDestination} />
                {isBoutiquePath && <Suspense fallback={null}>
                    {createPortal(<div className="relative z-[100]"><BoutiqueModal isOpen onClose={() => updatePath('/')} initialView={publicPath === '/boutique/cart' ? 'cart' : 'products'}
                        onCheckout={() => { updatePath('/'); handleCheckout(); }} onRequestLogin={() => handleLoginClick(false)} /></div>, document.body)}
                </Suspense>}
                {modalPath && <Suspense fallback={null}><OverTop>
                    {modalPath === '/drhope/about' && <CvModal isOpen onClose={() => updatePath('/')} />}
                    {modalPath === '/drhope/media' && <VideoModal isOpen onClose={() => updatePath('/')} />}
                    {modalPath === '/drhope/moments-album' && <PhotoAlbumModal isOpen onClose={() => updatePath('/')} />}
                    {modalPath === '/drhope/press' && <DrHopeInfoModal kind="press" onClose={() => updatePath('/')} />}
                    {modalPath === '/drhope/hope-messages' && <DrHopeInfoModal kind="letters" onClose={() => updatePath('/')} />}
                    {modalPath === '/drhope/workshop-media' && <WorkshopMediaModal isOpen onClose={() => updatePath('/')} />}
                    {modalPath === '/drhope/exercises-content' && <ResourcesModal isOpen onClose={() => updatePath('/')} />}
                </OverTop></Suspense>}
                {modalPath === '/offers' && <DestinationModal title="عروض الورش" onClose={() => updatePath('/')}>
                    <OffersContent onWorkshop={(id, title) => { setOfferWorkshop({ id, title }); setOpenedWorkshopId(id); }} />
                </DestinationModal>}
                {!isWorkshopPath && knownPath && !publicPath.startsWith('/boutique') && <PublicDestination
                    key={publicPath} path={publicPath} onRoute={openDestination}
                    onWorkshop={(id, title) => { setOfferWorkshop({ id, title }); setOpenedWorkshopId(id); }}
                />}
                <Suspense fallback={<LoadingFallback />}>
                    {(currentPage === Page.WORKSHOPS || currentPage === Page.ANNUAL_PACKAGE) && isWorkshopPath && (
                        <WorkshopsPage
                            key={publicPath}
                            onRoute={updatePath}
                            mode={publicPath === '/workshops/recorded' ? 'recorded' : publicPath === '/workshops/live' ? 'live' : publicPath === '/workshops' ? 'all' : 'home'}
                            onLiveStreamLoginRequest={handleLiveStreamCardLogin}
                            onScrollToSection={handleScrollToSection}
                            onOpenWorkshopDetails={(id) => {
                                if (id && Number(earliestWorkshop?.id) === id) setOfferWorkshop({ id, title: earliestWorkshop.title });
                                else setOfferWorkshop(null);
                                setOpenedWorkshopId(id);
                            }}
                            onPlayRecording={(w, r) => setWatchData({ workshop: w, recording: r as Recording })}
                            showToast={showToast}
                            onShowSubscriptionAlert={() => setShowSubscriptionAlert(true)}
                            onShowLinkSoonAlert={() => setShowLinkSoonAlert(true)}
                            onNavigateToAnnualPackage={() => {
                                setLastScrollPos(window.scrollY);
                                setCurrentPage(Page.ANNUAL_PACKAGE);
                            }}
                        />
                    )}
                    {currentPage === Page.ANNUAL_PACKAGE && (
                        <AnnualPackageModalShell onClose={() => { setPostLoginAnnualPackageIntent(null); setCurrentPage(Page.WORKSHOPS); }}>
                        <AnnualPackageSelection
                            onClose={() => {
                                setPostLoginAnnualPackageIntent(null);
                                setCurrentPage(Page.WORKSHOPS);
                                setTimeout(() => {
                                    window.scrollTo({ top: lastScrollPos, behavior: 'instant' });
                                }, 50);
                            }}
                            onRequestLogin={(selectedIds) => {
                                setPostLoginAnnualPackageIntent(selectedIds);
                                handleLoginClick(false);
                            }}
                            onOpenPayment={handleOpenPayment}
                            onShowToast={showToast}
                            initialSelectedIds={postLoginAnnualPackageIntent || []}
                        />
                        </AnnualPackageModalShell>
                    )}
                </Suspense>
            </main>

            <Footer
                onRoute={openDestination}
                onShippingClick={() => setLegalModalContent({ title: 'سياسة الشحن والتوصيل', content: <ShippingPolicyContent /> })}
                onTermsClick={() => setLegalModalContent({ title: 'الشروط والأحكام', content: <TermsContent /> })}
                onAboutClick={() => setLegalModalContent({ title: 'من نحن', content: <AboutContent /> })}
                onPrivacyClick={() => setLegalModalContent({ title: 'سياسة الخصوصية', content: <PrivacyPolicyContent /> })}
            />

            <AuthModal
                isOpen={isAuthModalOpen}
                onClose={handleAuthModalClose}
                onSuccess={handleAuthModalSuccess}
                initialView={authModalInitialView}
                showRegisterView={true}
            />
            {openedWorkshopId && (
                <Suspense fallback={null}>
                    <WorkshopDetailsModal
                        key={openedWorkshopId}
                        workshop={workshops.find(workshop => Number(workshop.id) === openedWorkshopId) || {
                            id: openedWorkshopId,
                            title: openedWorkshopTitle || 'تفاصيل الورشة',
                            packages: [],
                            isVisible: true,
                        } as Workshop}
                        onClose={() => setOpenedWorkshopId(null)}
                        onEnrollRequest={handleEnrollRequest}
                        onGiftRequest={handleGiftRequest}
                        showToast={showToast}
                    />
                </Suspense>
            )}
            {isPaymentModalOpen && paymentModalIntent && (
                <Suspense fallback={null}>
                    <PaymentModal
                        isOpen={isPaymentModalOpen}
                        onClose={() => {
                            setIsPaymentModalOpen(false);
                            if (isPaymentSuccess) {
                                setPaymentModalIntent(null);
                                setSubscriptionApiResponse(null);
                                setCharityApiResponse(null);
                                setIsPaymentSuccess(false);
                            }
                        }}
                        onCardPaymentSubmit={() => paymentModalIntent.type === 'payItForward' ? handleCharityPaymentSubmit('CARD') : handlePaymentSubmit('CARD')}
                        onBankPaymentSubmit={() => paymentModalIntent.type === 'payItForward' ? handleCharityPaymentSubmit('BANK_TRANSFER') : handlePaymentSubmit('BANK_TRANSFER')}
                        itemTitle={paymentModalIntent.item.title || paymentModalIntent.item.subject}
                        itemPackageName={paymentModalIntent.pkg?.name}
                        amount={paymentModalIntent.amount || 0}
                        currency={paymentModalIntent.pkg?.currency || paymentModalIntent.item?.currency || 'درهم'}
                        currentUser={currentUser}
                        onRequestLogin={() => { setIsPaymentModalOpen(false); handleLoginClick(false); setPostLoginPaymentIntent(paymentModalIntent); }}
                        paymentType={paymentModalIntent.type}
                        paymentOptions={paymentModalIntent.type === 'payItForward' ? charityApiResponse?.payment_options : subscriptionApiResponse?.payment_options}
                        bankAccount={paymentModalIntent.type === 'payItForward' ? charityApiResponse?.bank_account : subscriptionApiResponse?.bank_account}
                        recipientDetails={paymentModalIntent.recipientDetails}
                        externalSuccess={isPaymentSuccess}
                        onBack={() => {
                            // Close payment modal
                            setIsPaymentModalOpen(false);
                            // Re-open previous modal based on paymentType
                            if (paymentModalIntent.type === 'workshop') {
                                setOpenedWorkshopId(paymentModalIntent.item.id);
                            } else if (paymentModalIntent.type === 'gift' || paymentModalIntent.type === 'payItForward') {
                                setGiftModalIntent({
                                    workshop: paymentModalIntent.item as Workshop,
                                    pkg: paymentModalIntent.pkg || (paymentModalIntent.item as Workshop).packages?.[0] || null
                                });
                                setIsGiftModalOpen(true);
                            }
                        }}
                    />
                </Suspense>
            )}
            {isGiftModalOpen && giftModalIntent && (
                <Suspense fallback={null}>
                    <UnifiedGiftModal
                        workshop={giftModalIntent.workshop}
                        selectedPackage={giftModalIntent.pkg}
                        onClose={() => setIsGiftModalOpen(false)}
                        onBack={() => {
                            setIsGiftModalOpen(false);
                            setOpenedWorkshopId(giftModalIntent.workshop.id);
                        }}
                        onProceed={handleGiftProceed}
                        initialData={giftModalIntent.initialData}
                    />
                </Suspense>
            )}
            {isProductCheckoutOpen && (
                <Suspense fallback={null}>
                    <ProductCheckoutModal
                        isOpen={isProductCheckoutOpen}
                        onClose={() => setIsProductCheckoutOpen(false)}
                        onBack={() => {
                            setIsProductCheckoutOpen(false);
                            updatePath('/boutique/cart');
                        }}
                        onConfirm={() => handleProductOrderConfirm(false)}
                        onCardPaymentConfirm={() => handleProductOrderConfirm(true)}
                        onRequestLogin={() => { setIsProductCheckoutOpen(false); handleLoginClick(false); }}
                        currentUser={currentUser}
                        onOpenPayment={handleOpenPayment}
                        showToast={showToast}
                    />
                </Suspense>
            )}
            {isProfileOpen && <Suspense fallback={null}><ProfilePage isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} user={currentUser} onPlayRecording={(w, r) => setWatchData({ workshop: w, recording: r as Recording })} onViewAttachment={handleAttachmentView} onDownloadNote={(note) => { setNoteToDownload(note); }} onViewRecommendedWorkshop={(id) => { setIsProfileOpen(false); setOpenedWorkshopId(id); }} showToast={showToast} onPayForConsultation={() => { }} onViewInvoice={(details) => setInvoiceToView(details)} onViewCertificate={(details) => setCertificateToView(details)} onOpenPayment={handleOpenPayment} /></Suspense>}



            {isVideoModalOpen && <Suspense fallback={null}><VideoModal isOpen={isVideoModalOpen} onClose={() => setIsVideoModalOpen(false)} /></Suspense>}
            {isPhotoAlbumModalOpen && <Suspense fallback={null}><PhotoAlbumModal isOpen={isPhotoAlbumModalOpen} onClose={() => setIsPhotoAlbumModalOpen(false)} /></Suspense>}
            {isInstagramModalOpen && <Suspense fallback={null}><InstagramModal isOpen={isInstagramModalOpen} onClose={() => setIsInstagramModalOpen(false)} /></Suspense>}
            {contactOpen && <Suspense fallback={null}><DrHopeInfoModal kind="social" onClose={() => setContactOpen(false)} /></Suspense>}
            {privateWorkshopOpen && <Suspense fallback={null}><PrivateWorkshopRequestModal onClose={() => setPrivateWorkshopOpen(false)} /></Suspense>}
            {isConsultationRequestModalOpen && <Suspense fallback={null}><ConsultationRequestModal isOpen={isConsultationRequestModalOpen} onClose={() => setIsConsultationRequestModalOpen(false)} onRequestLogin={() => handleLoginClick(false)} onSuccess={() => { setIsConsultationRequestModalOpen(false); showToast('تم إرسال طلبك بنجاح', 'success'); }} /></Suspense>}
            {isReviewsModalOpen && <Suspense fallback={null}><ReviewsModal isOpen={isReviewsModalOpen} onClose={() => setIsReviewsModalOpen(false)} /></Suspense>}
            {isPartnersModalOpen && <Suspense fallback={null}><PartnersModal isOpen={isPartnersModalOpen} onClose={() => setIsPartnersModalOpen(false)} /></Suspense>}
            {attachmentToView && <Suspense fallback={null}><AttachmentViewerModal note={attachmentToView} onClose={handleAttachmentClose} /></Suspense>}
            {/* Removed ZoomRedirectModal in favor of in-app player */}
            {invoiceToView && <Suspense fallback={null}><InvoiceModal isOpen={!!invoiceToView} onClose={() => setInvoiceToView(null)} user={invoiceToView.user} subscription={invoiceToView.subscription} workshop={workshops.find(w => Number(w.id) === Number(invoiceToView.subscription.workshopId))!} /></Suspense>}
            {certificateToView && currentUser && <Suspense fallback={null}><CertificateModal isOpen={!!certificateToView} onClose={() => setCertificateToView(null)} user={currentUser} subscription={certificateToView.subscription} workshop={certificateToView.workshop} /></Suspense>}
            {isCvModalOpen && <Suspense fallback={null}><CvModal isOpen={isCvModalOpen} onClose={() => setIsCvModalOpen(false)} /></Suspense>}
            {isNavigationHubOpen && <Suspense fallback={null}><NavigationHubModal
                onClose={() => setIsNavigationHubOpen(false)}
                hasActiveLiveStream={liveLinkExists}
                userFullName={currentUser?.fullName}
                onNavigate={(target) => {
                    setIsNavigationHubOpen(false);
                    if (target === 'profile') {
                        if (currentUser) {
                            setIsProfileOpen(true);
                        } else {
                            setReturnToHub(true);
                            setPendingHubAction('profile');
                            handleLoginClick(false);
                        }
                    } else if (target === 'live') {
                        if (currentUser) {
                            processLiveStreamAccess(currentUser);
                        } else {
                            setReturnToHub(true);
                            setPendingHubAction('live');
                            handleLoginClick(false);
                        }
                    } else if (target === 'new') {
                        handleScrollToSection('workshops_section');
                    }
                }}
            /></Suspense>}
            {legalModalContent && <Suspense fallback={null}><LegalModal isOpen={!!legalModalContent} onClose={() => setLegalModalContent(null)} title={legalModalContent.title} content={legalModalContent.content} /></Suspense>}
            <Chatbot />
            <WhatsAppButton />
            <MusicPlayer />
            {watchData && (
                <Suspense fallback={<LoadingFallback />}>
                    <WatchPage
                        workshop={watchData.workshop}
                        recording={watchData.recording}
                        onBack={handleWatchBack}
                    />
                </Suspense>
            )}
            {noteToDownload && <Suspense fallback={null}><NoteDownloadModal isOpen={!!noteToDownload} onClose={() => { setNoteToDownload(null); }} note={noteToDownload} /></Suspense>}
            {toasts.map(t => <Toast key={t.id} message={t.message} type={t.type} onClose={() => setToasts(prev => prev.filter(item => item.id !== t.id))} />)}

        </div>
    );
};

export default PublicApp;
