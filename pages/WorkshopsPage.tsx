import EmptyState from '../components/EmptyState';

import React, { useState, useMemo } from 'react';
import { Workshop, Recording } from '../types';
import WorkshopCard from '../components/WorkshopCard';
import LiveStreamCard from '../components/LiveStreamCard';
import { ArrowLeftIcon, SparklesIcon } from '../components/icons';
import { useUser } from '../context/UserContext';
import { isWorkshopExpired, parseWorkshopDateTime } from '../utils';
import HowToAttendModal from '../components/HowToAttendModal';
import AnnualPackageSection from '../components/AnnualPackageSection';
import AnnualPackageSelection from '../components/AnnualPackageSelection';
import BackToHomeLink from '../components/BackToHomeLink';

type WorkshopFilter = 'all' | 'أونلاين' | 'حضوري' | 'أونلاين وحضوري' | 'مسجلة';
const filterToType: Record<WorkshopFilter, string> = {
  all: '', أونلاين: 'online', حضوري: 'onsite', 'أونلاين وحضوري': 'online_onsite', مسجلة: 'recorded',
};

interface WorkshopsPageProps {
  mode: 'home' | 'all' | 'live' | 'recorded';
  onRoute: (path: string) => void;
  onLiveStreamLoginRequest: () => void;
  onScrollToSection: (sectionId: string) => void;
  onOpenWorkshopDetails: (workshopId: number | null) => void;
  onPlayRecording: (workshop: Workshop, recording: Partial<Recording> & { name?: string, url: string }, index?: number) => void;
  showToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
  onShowSubscriptionAlert: () => void;
  onShowLinkSoonAlert: () => void;
  onNavigateToAnnualPackage: () => void;
}

const WorkshopsPage: React.FC<WorkshopsPageProps> = ({
  mode,
  onRoute,
  onLiveStreamLoginRequest,
  onScrollToSection,
  onOpenWorkshopDetails,
  onPlayRecording,
  showToast,
  onShowSubscriptionAlert,
  onShowLinkSoonAlert,
  onNavigateToAnnualPackage
}) => {
  const { currentUser: user, workshops, fetchWorkshops, paginationMeta, earliestWorkshop, isInitialLoading, drhopeData } = useUser();
  const savedFilters = window.history.state?.nawayaWorkshopFilters;
  const [searchTerm, setSearchTerm] = useState(() => typeof savedFilters?.search === 'string' ? savedFilters.search : '');
  const [activeFilter, setActiveFilter] = useState<WorkshopFilter>(() =>
    Object.hasOwn(filterToType, savedFilters?.type) ? savedFilters.type : mode === 'recorded' ? 'مسجلة' : 'all');
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(() =>
    Number.isSafeInteger(savedFilters?.page) && savedFilters.page > 0 ? savedFilters.page : 1);

  React.useEffect(() => {
    window.history.replaceState({
      ...window.history.state,
      nawayaWorkshopFilters: { search: searchTerm, type: activeFilter, page: currentPage },
    }, '');
  }, [searchTerm, activeFilter, currentPage]);

  React.useEffect(() => {
    let active = true;
    setIsLoading(true);
    const timer = window.setTimeout(async () => {
      await fetchWorkshops({
        page: currentPage,
        search: searchTerm.trim(),
        type: filterToType[activeFilter],
      });
      if (active) setIsLoading(false);
    }, searchTerm ? 300 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [fetchWorkshops, searchTerm, activeFilter, currentPage]);

  const handlePageChange = (page: number) => {
    if (page < 1 || (paginationMeta && page > paginationMeta.last_page)) return;
    setCurrentPage(page);
    onScrollToSection('workshops_section');
  };

  const visibleWorkshops = workshops.filter(workshop => workshop.isVisible &&
    (mode === 'home' || mode === 'all' || workshop.isRecorded === (mode === 'recorded')));

  // Split for sectional display - ensure upcoming live workshops are sorted with closest upcoming first
  const paginatedUpcoming = useMemo(() => {
    return visibleWorkshops
      .filter(w => !w.isRecorded)
      .sort((a, b) => {
        // If earliestWorkshop exists and matches an ID, prioritize it first
        if (earliestWorkshop && earliestWorkshop.id) {
          if (Number(a.id) === Number(earliestWorkshop.id)) return -1;
          if (Number(b.id) === Number(earliestWorkshop.id)) return 1;
        }
        const timeA = a.startDate ? parseWorkshopDateTime(a.startDate, a.startTime || a.start_time).getTime() : Infinity;
        const timeB = b.startDate ? parseWorkshopDateTime(b.startDate, b.startTime || b.start_time).getTime() : Infinity;
        const validTimeA = isNaN(timeA) || timeA === 0 ? Infinity : timeA;
        const validTimeB = isNaN(timeB) || timeB === 0 ? Infinity : timeB;
        return validTimeA - validTimeB;
      });
  }, [visibleWorkshops, earliestWorkshop]);

  const paginatedRecorded = visibleWorkshops.filter(w => w.isRecorded);

  const totalItems = paginationMeta?.total || visibleWorkshops.length;
  const totalPages = paginationMeta?.last_page || 1;

  const liveStreamWorkshop = useMemo(() => {
    const startTimestamp = (workshop: Workshop) =>
      workshop.startDate ? parseWorkshopDateTime(workshop.startDate, workshop.startTime || workshop.start_time).getTime() : NaN;

    if (earliestWorkshop?.id) {
      const inList = workshops.find(workshop => Number(workshop.id) === Number(earliestWorkshop.id));
      const earliest = {
        ...inList,
        ...earliestWorkshop,
        id: Number(earliestWorkshop.id),
        startDate: earliestWorkshop.start_date,
        startTime: earliestWorkshop.start_time,
        zoomLink: earliestWorkshop.online_link || inList?.zoomLink,
      } as Workshop;
      if (Number.isFinite(startTimestamp(earliest)) && !isWorkshopExpired(earliest)) return earliest;
    }

    return workshops
      .filter(workshop => workshop.isVisible && !workshop.isRecorded && startTimestamp(workshop) > Date.now())
      .sort((a, b) => startTimestamp(a) - startTimestamp(b))[0] ?? null;
  }, [earliestWorkshop, workshops]);

  const filters: WorkshopFilter[] = ['all', 'أونلاين', 'حضوري', 'أونلاين وحضوري'];
  if (mode === 'home' || mode === 'all') filters.push('مسجلة');
  const filterLabels = {
    'all': 'الكل',
    'أونلاين': 'أونلاين',
    'حضوري': 'حضوري',
    'أونلاين وحضوري': 'أونلاين وحضوري',
    'مسجلة': 'مسجلة'
  };


  // No early return here - we want inline display

  return (
    <>
      {mode !== 'home' && <header className="nawaya-page-masthead nawaya-masthead-with-home"><div>
        <div>
          <h1>{mode === 'recorded' ? 'الورش المسجلة' : mode === 'live' ? 'الورش المباشرة' : 'الورش'}</h1>
          {mode !== 'all' && <p>{mode === 'recorded' ? 'اختاري ورشة وشاهديها في الوقت الذي يناسبك.' : 'اختاري بين الورش الأونلاين والحضورية حسب ما يناسبك.'}</p>}
        </div>
        <BackToHomeLink onRoute={onRoute} />
      </div></header>}

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">


        {mode === 'home' && liveStreamWorkshop && (
          <div id="live_stream_card">
            <LiveStreamCard
              workshopTitle={liveStreamWorkshop.title}
              workshopId={liveStreamWorkshop.id}
              zoomLink={liveStreamWorkshop.zoomLink}
              startDate={liveStreamWorkshop.startDate}
              startTime={liveStreamWorkshop.startTime}
              location={liveStreamWorkshop.location}
              onOpenDetails={() => onOpenWorkshopDetails(liveStreamWorkshop.id)}
              user={user}
              onLoginRequest={onLiveStreamLoginRequest}
              onPlayLive={(link, id) => {
                // Open in-app player instead of redirecting
                if (link) onPlayRecording(liveStreamWorkshop!, { name: 'بث مباشر', url: link });
              }}
              onShowToast={showToast}
              onShowHelp={() => setIsHelpModalOpen(true)}
              onShowSubscriptionAlert={onShowSubscriptionAlert}
              onShowLinkSoonAlert={onShowLinkSoonAlert}
              packageType={(liveStreamWorkshop as any).package_type}
              isLoading={isInitialLoading} // Pass global loading state
            />
          </div>
        )}

        {mode === 'home' && !isInitialLoading && !liveStreamWorkshop && (
          <section className="nawaya-home-reflection" aria-labelledby="home-reflection-title">
            <div className="nawaya-home-reflection-mark" aria-hidden="true"><SparklesIcon className="h-7 w-7" /></div>
            <h1 id="home-reflection-title">قبس من نور… <span>وكثيرٌ من حبٍّ وعافية…</span></h1>
            <p>أنا هنا لأذكّرك بما نسيت، لأطمئنك بما تعلم، وتسعى معي فنصل.</p>
            <blockquote>﴿ذَٰلِكَ فَضْلُ اللَّهِ يُؤْتِيهِ مَن يَشَاءُ ۚ وَاللَّهُ ذُو الْفَضْلِ الْعَظِيمِ﴾</blockquote>
            <a href="#workshops_section" className="nawaya-home-cta bg-theme-gradient-btn">
              تصفحي الورش <ArrowLeftIcon className="h-5 w-5" />
            </a>
          </section>
        )}

        {/* Search and Filter UI - Updated for Light Mode */}
        <div id="workshops_section" aria-busy={isLoading} className="mb-8 p-4 bg-white rounded-2xl border border-slate-200 relative overflow-hidden">
          <div className="flex flex-col md:flex-row gap-4 relative z-10">
            <div className="relative flex-grow">
              <input
                type="search"
                aria-label="البحث عن ورشة أو مدرب"
                placeholder="ابحث عن ورشة أو مدرب..."
                value={searchTerm}
                onChange={event => { setSearchTerm(event.target.value); setCurrentPage(1); }}
                className="w-full p-3 pr-10 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-fuchsia-500/50 focus:border-fuchsia-500 transition-all shadow-inner"
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <svg className="h-5 w-5 text-slate-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            {mode !== 'recorded' && <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-1.5">
              {filters.map(filter => (
                <button
                  key={filter}
                  aria-pressed={activeFilter === filter}
                  onClick={() => { setActiveFilter(filter); setCurrentPage(1); }}
                  className={`px-4 py-2 text-sm font-bold rounded-md transition-all duration-300 ${activeFilter === filter ? 'bg-gradient-to-r from-purple-800 to-pink-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-200 hover:text-slate-800'}`}
                >
                  {filterLabels[filter]}
                </button>
              ))}
            </div>}
            <button className="rounded-lg border border-slate-200 px-4 py-2 font-bold text-purple-800 hover:bg-purple-50"
              onClick={() => { setSearchTerm(''); setActiveFilter(mode === 'recorded' ? 'مسجلة' : 'all'); setCurrentPage(1); }}>مسح الفلاتر</button>
          </div>
        </div>

        {isLoading ? <p className="min-h-48 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-slate-600" role="status">جارٍ تحميل الورش…</p>
          : (visibleWorkshops.length === 0) ? (
          <EmptyState kind="workshops"
            title={searchTerm || activeFilter !== (mode === 'recorded' ? 'مسجلة' : 'all') ? 'لم نجد ورشًا تطابق بحثك' : 'لا توجد ورش متاحة حاليًا'}
            description={searchTerm || activeFilter !== (mode === 'recorded' ? 'مسجلة' : 'all') ? 'جرّبي كلمة مختلفة أو امسحي الفلاتر لعرض جميع الورش.' : 'ستظهر الورش هنا عند إتاحتها.'}
            action={searchTerm || activeFilter !== (mode === 'recorded' ? 'مسجلة' : 'all') ? {
              label: 'مسح الفلاتر', onClick: () => { setSearchTerm(''); setActiveFilter(mode === 'recorded' ? 'مسجلة' : 'all'); setCurrentPage(1); },
            } : undefined} />
        ) : (
          <>
            {paginatedUpcoming.length > 0 && (
              <section id="live_events" className="text-right mb-12">
                <div className="relative mb-6">
                  <h2 className="text-xl font-bold text-slate-900 pb-2 tracking-wider inline-flex items-center gap-2">
                    <span className="w-1.5 h-8 bg-pink-600 rounded-full"></span>
                    الورش المباشرة
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                  {paginatedUpcoming.map(workshop => (
                    <WorkshopCard key={workshop.id} workshop={workshop} user={user} onOpenDetails={onOpenWorkshopDetails} />
                  ))}
                </div>
              </section>
            )}

            {paginatedRecorded.length > 0 && (
              <section id="record_events" className="text-right">
                <div className="relative mb-6">
                  <h2 className="text-xl font-bold text-slate-900 pb-2 tracking-wider inline-flex items-center gap-2">
                    <span className="w-1.5 h-8 bg-violet-600 rounded-full"></span>
                    الورش المسجلة
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                  {paginatedRecorded.map(workshop => (
                    <WorkshopCard key={workshop.id} workshop={workshop} user={user} onOpenDetails={onOpenWorkshopDetails} />
                  ))}
                </div>
              </section>
            )}

            {/* Annual Package Section - Updated to Navigate to Page */}
            {drhopeData?.annualPackageSettings?.isEnabled && (
              <AnnualPackageSection onBuildPackage={onNavigateToAnnualPackage} />
            )}

            {/* Pagination Controls - Updated for client-side */}
            {totalPages > 1 && (
              <div className="mt-16 flex flex-col items-center gap-6 p-6 bg-slate-50 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-center gap-4 flex-wrap">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1 || isLoading}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl border-2 border-slate-200 text-slate-700 hover:border-pink-500 hover:text-pink-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all font-bold text-sm bg-white shadow-sm"
                    aria-label="Previous Page"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                    <span>السابق</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        disabled={isLoading}
                        className={`w-12 h-12 rounded-xl text-sm font-black transition-all transform hover:scale-105 ${currentPage === page
                          ? 'bg-gradient-to-r from-purple-800 to-pink-600 text-white shadow-xl scale-110 ring-4 ring-pink-500/20'
                          : 'bg-white text-slate-600 hover:bg-slate-100 border-2 border-slate-100 hover:border-slate-300'
                          }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages || isLoading}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl border-2 border-slate-200 text-slate-700 hover:border-pink-500 hover:text-pink-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all font-bold text-sm bg-white shadow-sm"
                    aria-label="Next Page"
                  >
                    <span>التالي</span>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <p className="text-slate-500 text-sm font-bold bg-white px-4 py-1.5 rounded-full border border-slate-100 shadow-inner">
                    عرض {visibleWorkshops.length} من {totalItems} ورشة
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium">الصفحة {currentPage} من {totalPages}</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <HowToAttendModal isOpen={isHelpModalOpen} onClose={() => setIsHelpModalOpen(false)} />
    </>
  );
};

export default WorkshopsPage;
