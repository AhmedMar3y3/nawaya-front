import React from 'react';
import { useUser } from '../context/UserContext';
import { activeDiscounts } from '../publicNavigation';

export default function OffersContent({ onWorkshop }: { onWorkshop: (id: number, title: string) => void }) {
  const { publicSettings, cairoDate } = useUser();
  const offers = activeDiscounts(publicSettings, cairoDate);
  if (!offers.length) return (
    <div className="p-6 text-center flex flex-col items-center">
      <h3 className="text-xl font-bold text-white mb-3">لا توجد عروض سارية حاليًا</h3>
      <p className="text-slate-300 text-sm">ستظهر الورش المشمولة هنا عند إطلاق عرض جديد.</p>
    </div>
  );
  return (
    <div className="space-y-5">
      {offers.map(offer => (
        <article key={offer.id} className="bg-white/5 rounded-xl border border-white/10 p-4">
          <header className="flex items-center justify-between gap-3 mb-3">
            <h3 className="text-lg font-bold text-white">{offer.title || 'خصم على الورش'}</h3>
            <span className="rounded-full bg-gradient-to-r from-purple-800 to-pink-600 px-3 py-1 text-sm font-bold text-white"><bdi>{offer.percentage}٪</bdi> خصم</span>
          </header>
          <p className="mb-3 text-xs text-slate-400">حتى <time dateTime={offer.end_date} dir="ltr">{offer.end_date}</time></p>
          <ul className="space-y-2">
            {offer.allowed_workshops.map(workshop => (
              <li key={workshop.id}>
                <button type="button" onClick={() => onWorkshop(workshop.id, workshop.title)}
                  className="w-full text-right p-3 rounded-xl bg-black/20 border border-white/10 hover:border-fuchsia-500/50 text-white font-bold text-sm transition-colors">
                  {workshop.title}
                </button>
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}
