import React, { useEffect, useRef, useState } from 'react';
import { useUser } from '../context/UserContext';
import { API_BASE_URL, API_ENDPOINTS } from '../constants';
import { CloseIcon, StarIcon, AcademicCapIcon, ChatBubbleLeftRightIcon } from './icons';

interface ReviewsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PublicReview {
  id: number;
  user_name_and_date: string;
  workshop_title: string;
  rating: number;
  review: string | null;
}

const RatingStars: React.FC<{ rating: number }> = ({ rating }) => (
  <div className="flex items-center">
    {[...Array(5)].map((_, i) => (
      <StarIcon key={i} className="w-4 h-4 text-yellow-400" filled={i < rating} />
    ))}
  </div>
);

const ReviewsModal: React.FC<ReviewsModalProps> = ({ isOpen, onClose }) => {
  const { workshops } = useUser();
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [nextPage, setNextPage] = useState<number | null>(1);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const request = useRef<AbortController | null>(null);

  async function loadPage(page: number) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setStatus('loading');
    try {
      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.DRHOPE.REVIEWS}?page=${page}`, {
        headers: { Accept: 'application/json' }, signal: controller.signal,
      });
      const result = await response.json();
      if (!response.ok || result.key !== 'success' || !Array.isArray(result.data)) throw new Error();
      if (controller.signal.aborted) return;
      setReviews(previous => page === 1 ? result.data : [...new Map<number, PublicReview>(
        [...previous, ...result.data].map(review => [review.id, review]),
      ).values()]);
      const pagination = result.pagination;
      setNextPage(pagination?.has_more_pages ? pagination.current_page + 1 : null);
      setStatus('ready');
    } catch {
      if (!controller.signal.aborted) setStatus('error');
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  useEffect(() => {
    if (!isOpen) return;
    setReviews([]);
    setNextPage(1);
    void loadPage(1);
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [isOpen]);

  const allReviews = reviews.length ? reviews.map(review => {
    const rawName = review.user_name_and_date?.trim() || '';
    const date = rawName.match(/\s+(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    return {
      id: String(review.id),
      fullName: (date ? rawName.slice(0, date.index) : rawName) || 'مشتركة',
      rating: review.rating,
      comment: review.review,
      workshopTitle: review.workshop_title,
      date: date ? `${date[3]}-${date[2].padStart(2, '0')}-${date[1].padStart(2, '0')}` : '',
    };
  }) : status !== 'loading' ? workshops
    .flatMap(workshop => (workshop.reviews || []).map(review => ({ ...review, workshopTitle: workshop.title })))
    .filter(review => !review.isDeleted)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) : [];

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center z-50 p-4 transition-opacity cursor-pointer"
      onClick={onClose}
    >
      <div
        className="bg-gradient-to-br from-[#2e0235] via-[#3b0764] to-[#4c1d95] text-slate-200 rounded-2xl shadow-2xl w-full max-w-4xl border border-fuchsia-500/30 flex flex-col h-[85dvh] sm:h-[90vh] pb-[env(safe-area-inset-bottom)] cursor-default"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'fade-in-up 0.3s ease-out forwards' }}
      >
        <header className="p-5 flex justify-between items-center border-b border-fuchsia-500/20 flex-shrink-0 bg-black/20">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <ChatBubbleLeftRightIcon className="w-6 h-6 text-fuchsia-400" />
            <span>آراء المشتركات</span>
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-slate-300 hover:bg-white/20 transition-colors"
            aria-label="إغلاق"
          >
            <CloseIcon className="w-6 h-6" />
          </button>
        </header>

        <div className="flex-grow p-6 overflow-y-auto custom-scrollbar bg-black/10">
          {allReviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allReviews.map(review => (
                <div key={review.id} className="bg-slate-800/40 p-5 rounded-xl border border-fuchsia-500/10 hover:border-fuchsia-500/30 transition-all hover:bg-slate-800/60 shadow-md">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-fuchsia-600 to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-inner">
                        {review.fullName.charAt(0)}
                      </div>
                      <div>
                        <h3 className="font-bold text-white text-sm">{review.fullName}</h3>
                        <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                          <AcademicCapIcon className="w-3 h-3 text-fuchsia-400" />
                          <span className="truncate max-w-[150px]">{review.workshopTitle}</span>
                        </div>
                      </div>
                    </div>
                    <RatingStars rating={review.rating} />
                  </div>

                  <div className="relative">
                    <span className="absolute -top-2 -right-1 text-4xl text-fuchsia-500/20 font-serif leading-none">"</span>
                    <p className="text-slate-200 text-sm leading-relaxed px-2 py-1 italic relative z-10">{review.comment}</p>
                    <span className="absolute -bottom-4 left-0 text-4xl text-fuchsia-500/20 font-serif leading-none rotate-180">"</span>
                  </div>

                  <div className="text-left text-[10px] text-slate-500 mt-4 font-medium">
                    {review.date && Number.isFinite(Date.parse(review.date)) && new Date(review.date).toLocaleDateString('ar-EG-u-nu-latn')}
                  </div>
                </div>
              ))}
            </div>
          ) : status === 'ready' && (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 opacity-60">
              <ChatBubbleLeftRightIcon className="w-16 h-16 mb-4 text-slate-500" />
              <p>لا توجد آراء متاحة حالياً.</p>
            </div>
          )}
          {status === 'loading' && <p className="py-4 text-center" role="status">جارٍ تحميل الآراء…</p>}
          {status === 'error' && <p className="py-4 text-center" role="status">تعذّر تحميل الآراء.</p>}
          {nextPage !== null && status !== 'loading' && <div className="mt-4 text-center">
            <button type="button" className="rounded-lg bg-fuchsia-700 px-4 py-2 font-bold text-white hover:bg-fuchsia-600"
              onClick={() => void loadPage(nextPage)}>
              {status === 'error' ? 'إعادة المحاولة' : 'تحميل المزيد من الآراء'}
            </button>
          </div>}
        </div>
      </div>
    </div>
  );
};

export default ReviewsModal;
