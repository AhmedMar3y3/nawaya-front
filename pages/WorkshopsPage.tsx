
import React, { useState, useMemo, useEffect } from 'react';
import { Workshop, Recording } from '../types';
import WorkshopCard from '../components/WorkshopCard';
import LiveStreamCard from '../components/LiveStreamCard';
import Hero from '../components/Hero';
import { useUser } from '../context/UserContext';
import { isWorkshopExpired, parseWorkshopDateTime, canWatchRecordedWorkshop } from '../utils';
import HowToAttendModal from '../components/HowToAttendModal';
import AnnualPackageSection from '../components/AnnualPackageSection';
import OfferAnnouncementCard from '../components/OfferAnnouncementCard';

interface WorkshopsPageProps {
  mode?: 'home' | 'all' | 'live' | 'recorded';
  onRoute?: (path: string) => void;
  onLiveStreamLoginRequest: () => void;
  onScrollToSection: (sectionId: string) => void;
  onOpenWorkshopDetails: (workshopId: number | null) => void;
  onWatchWorkshop?: (workshopId: number) => void;
  onPlayRecording: (workshop: Workshop, recording: Partial<Recording> & { name?: string, url: string }, index?: number) => void;
  showToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
  onShowSubscriptionAlert: () => void;
  onShowLinkSoonAlert: () => void;
  onNavigateToAnnualPackage: () => void;
}

const WorkshopsPage: React.FC<WorkshopsPageProps> = ({
  mode = 'home',
  onRoute,
  onLiveStreamLoginRequest,
  onScrollToSection,
  onOpenWorkshopDetails,
  onWatchWorkshop,
  onPlayRecording,
  showToast,
  onShowSubscriptionAlert,
  onShowLinkSoonAlert,
  onNavigateToAnnualPackage
}) => {
  const { currentUser: user, workshops, fetchWorkshops, fetchWorkshopDetails, paginationMeta, workshopListStatus, earliestWorkshop, drhopeData } = useUser();
  const [featuredExclusivity, setFeaturedExclusivity] = useState<{ id: number; exclusive: boolean } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'أونلاين' | 'حضوري' | 'أونلاين وحضوري' | 'مسجلة'>(mode === 'recorded' ? 'مسجلة' : 'all');
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const isLoading = workshopListStatus === 'loading';
  const [currentPage, setCurrentPage] = useState(1);

  // Map filters to API slugs
  const filterToType: Record<string, string> = {
    'all': '',
    'أونلاين': 'online',
    'حضوري': 'onsite',
    'أونلاين وحضوري': 'online_onsite',
    'مسجلة': 'recorded'
  };

  const workshopType = filterToType[activeFilter];
  const query = { page: currentPage, search: searchQuery, type: workshopType };

  useEffect(() => {
    void fetchWorkshops({ page: currentPage, search: searchQuery, type: workshopType });
  }, [fetchWorkshops, currentPage, searchQuery, workshopType]);

  const trimmedSearch = searchTerm.trim();
  useEffect(() => {
    if (trimmedSearch === searchQuery) return;
    const timer = setTimeout(() => {
      setCurrentPage(1);
      setSearchQuery(trimmedSearch);
    }, 500);
    return () => clearTimeout(timer);
  }, [trimmedSearch, searchQuery]);

  const handlePageChange = (page: number) => {
    if (page < 1 || (paginationMeta && page > paginationMeta.last_page)) return;
    setCurrentPage(page);
    onScrollToSection('workshops_section');
  };

  // We display what's in the 'workshops' state because it's already filtered/paginated by server
  const visibleWorkshops = workshops.filter(w => w.isVisible);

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

  // أحدث ورشة مسجّلة (بتاريخ الإقامة) تستطيع المشتركة مشاهدتها الآن: يبقى زر «مشاهدة الورشة» عليها ينبض نبضًا خفيفًا،
  // ويتوقف النبض (ويختفي الزر) حين تنتهي فترة مشاهدتها.
  const pulseWatchWorkshopId = useMemo(() => {
    const watchable = (workshops || []).filter(wk => canWatchRecordedWorkshop(user, wk));
    if (watchable.length === 0) return null;
    watchable.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime() || Number(b.id) - Number(a.id));
    return watchable[0].id;
  }, [workshops, user]);

  const totalItems = paginationMeta?.total || visibleWorkshops.length;
  const totalPages = paginationMeta?.last_page || 1;

  // Live stream card logic - Use the public upcoming workshop for everyone
  const earliestId = Number(earliestWorkshop?.id);
  const earliestInCatalog = workshops.some(workshop => Number(workshop.id) === earliestId);
  useEffect(() => {
    if (!earliestId || earliestInCatalog) return;
    let cancelled = false;
    void fetchWorkshopDetails(earliestId).then(workshop => {
      if (!cancelled && workshop) {
        setFeaturedExclusivity({ id: earliestId, exclusive: workshop.is_exclusive === true });
      }
    });
    return () => { cancelled = true; };
  }, [earliestId, earliestInCatalog, fetchWorkshopDetails]);

  const liveStreamWorkshop = useMemo(() => {
    // If API provides an earliest workshop, it should be the absolute priority
    if (earliestWorkshop && earliestWorkshop.id) {
      // Find if we have more details for this workshop in our main list
      const inList = workshops.find(w => Number(w.id) === Number(earliestWorkshop.id));

      return {
        ...(inList || {}),
        ...earliestWorkshop,
        id: Number(earliestWorkshop.id),
        is_exclusive: inList?.is_exclusive ?? (featuredExclusivity?.id === earliestId ? featuredExclusivity.exclusive : false),
        startDate: earliestWorkshop.start_date,
        startTime: earliestWorkshop.start_time,
        zoomLink: earliestWorkshop.online_link || (inList as any)?.zoomLink,
      } as Workshop;
    }

    if (workshops && workshops.length > 0) {
      const nextLive = workshops.find(w => !w.isRecorded && !isWorkshopExpired(w));
      if (nextLive) {
        return {
          ...nextLive,
          isVisible: true,
        } as Workshop;
      }
    }

    return null;
  }, [earliestWorkshop, workshops, featuredExclusivity, earliestId]);

  const filters: Array<'all' | 'أونلاين' | 'حضوري' | 'أونلاين وحضوري' | 'مسجلة'> = ['all', 'أونلاين', 'حضوري', 'أونلاين وحضوري', 'مسجلة'];
  const filterLabels = {
    'all': 'الكل',
    'أونلاين': 'أونلاين',
    'حضوري': 'حضوري',
    'أونلاين وحضوري': 'أونلاين وحضوري',
    'مسجلة': 'مسجلة'
  };


  // No early return here - we want inline display

  useEffect(() => {
    if (mode === 'home') return;
    const timer = window.setTimeout(() => document.getElementById('workshops_section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400);
    return () => window.clearTimeout(timer);
  }, [mode]);

  return (
    <>
      <Hero
        onExploreClick={() => onScrollToSection('workshops_section')}
        onOpenWorkshopDetails={onOpenWorkshopDetails}
        onLoginRequest={onLiveStreamLoginRequest}
        onPlayRecording={onPlayRecording}
        workshop={liveStreamWorkshop}
      />

      <div className="container mx-auto px-4 py-3 sm:py-8">


        {liveStreamWorkshop && (
          <div id="live_stream_card">
            <LiveStreamCard
              workshopTitle={liveStreamWorkshop.title}
              isExclusive={liveStreamWorkshop.is_exclusive === true}
              workshopId={liveStreamWorkshop.id}
              zoomLink={liveStreamWorkshop.zoomLink}
              startDate={liveStreamWorkshop.startDate}
              startTime={liveStreamWorkshop.startTime}
              location={liveStreamWorkshop.location}
              address={liveStreamWorkshop.address || liveStreamWorkshop.city}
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
              isLoading={isLoading}
            />
          </div>
        )}

        {/* Limited-time offer announcement (from the dashboard; hides itself after the end date) */}
        {onRoute && <OfferAnnouncementCard onRoute={onRoute} onOpenWorkshop={onOpenWorkshopDetails} revisit={`${mode}:${window.location.pathname}`} />}

        {/* Search and Filter UI - Updated for Light Mode */}
        <div id="workshops_section" className="scroll-mt-36 my-3 sm:my-8 p-4 bg-white shadow-xl rounded-2xl border border-slate-200 relative overflow-hidden">
          <div className="flex flex-col md:flex-row gap-4 relative z-10">
            <div className="relative flex-grow">
              <input
                type="text"
                placeholder="ابحث عن ورشة أو مدرب..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full p-3 pr-10 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-fuchsia-500/50 focus:border-fuchsia-500 transition-all shadow-inner"
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <svg className="h-5 w-5 text-slate-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-1.5 md:flex md:flex-wrap md:items-center md:justify-center md:gap-2 bg-slate-50 p-1.5 rounded-lg border border-slate-200">
              {filters.map((filter, idx) => (
                <button
                  key={filter}
                  onClick={() => {
                    if (filter === activeFilter) return;
                    setActiveFilter(filter);
                    setSearchQuery(trimmedSearch);
                    setCurrentPage(1);
                  }}
                  className={`${idx < 3 ? 'col-span-2' : 'col-span-3'} md:col-auto px-2 sm:px-4 py-2 text-sm font-bold text-center rounded-md transition-all duration-300 ${activeFilter === filter ? 'bg-gradient-to-r from-purple-800 to-pink-600 text-white shadow-md border border-transparent' : 'bg-white border border-slate-200 text-slate-500 hover:bg-slate-200 hover:text-slate-800 md:bg-transparent md:border-transparent'}`}
                >
                  {filterLabels[filter]}
                </button>
              ))}
              {(searchTerm || activeFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSearchQuery('');
                    setActiveFilter('all');
                    setCurrentPage(1);
                  }}
                  className="px-4 py-2 text-sm font-bold rounded-md text-purple-800 hover:bg-slate-200"
                >
                  مسح الفلاتر
                </button>
              )}
            </div>
          </div>
        </div>

        {(workshopListStatus !== 'success' || visibleWorkshops.length === 0) ? (
          <div className="text-center text-lg sm:text-2xl text-slate-500 bg-slate-50 py-16 rounded-xl border border-slate-200">
            <p role="status">
              {isLoading
                ? 'جارٍ تحميل الورش...'
                : workshopListStatus === 'error'
                  ? 'تعذّر تحميل الورش.'
                  : searchQuery || activeFilter !== 'all'
                    ? 'عفواً، لم نجد ورشات تطابق بحثك. حاول بكلمات أخرى.'
                    : 'انتظرونا قريبا...'}
            </p>
            {workshopListStatus === 'error' && (
              <button
                type="button"
                onClick={() => void fetchWorkshops(query)}
                className="mt-4 rounded-lg border border-purple-200 bg-white px-4 py-2 text-sm font-bold text-purple-800 hover:bg-purple-50"
              >
                إعادة المحاولة
              </button>
            )}
          </div>
        ) : (
          <>
            {paginatedUpcoming.length > 0 && (
              <section id="live_events" className="text-right mb-12">
                <div className="relative mb-8">
                  <h2 className="text-xl font-bold text-slate-900 pb-2 tracking-wider inline-flex items-center gap-2">
                    <span className="w-1.5 h-8 bg-pink-600 rounded-full"></span>
                    الورش المباشرة
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  {paginatedUpcoming.map(workshop => (
                    <WorkshopCard key={workshop.id} workshop={workshop} user={user} onEnroll={() => { }} onOpenDetails={onOpenWorkshopDetails} onWatchWorkshop={onWatchWorkshop} pulseWatch={workshop.id === pulseWatchWorkshopId} />
                  ))}
                </div>
              </section>
            )}

            {paginatedRecorded.length > 0 && (
              <section id="record_events" className="text-right">
                <div className="relative mb-8">
                  <h2 className="text-xl font-bold text-slate-900 pb-2 tracking-wider inline-flex items-center gap-2">
                    <span className="w-1.5 h-8 bg-fuchsia-600 rounded-full"></span>
                    الورش المسجلة
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  {paginatedRecorded.map(workshop => (
                    <WorkshopCard key={workshop.id} workshop={workshop} user={user} onEnroll={() => { }} onOpenDetails={onOpenWorkshopDetails} onWatchWorkshop={onWatchWorkshop} pulseWatch={workshop.id === pulseWatchWorkshopId} />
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
