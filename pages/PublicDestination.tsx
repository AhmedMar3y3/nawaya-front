import EmptyState from '../components/EmptyState';
import React, { useEffect, useState } from 'react';
import { CalendarIcon, ChevronDownIcon, SparklesIcon, CollectionIcon, ExternalLinkIcon, GlobeAltIcon, LinkIcon, VideoIcon } from '../components/icons';
import { API_BASE_URL } from '../constants';
import { PublicImagePreview, PublicVideo } from '../components/PublicMedia';
import { useUser } from '../context/UserContext';
import { followRoute } from '../components/Header';
import { activeDiscounts, publicLinks } from '../publicNavigation';

const panelClass = 'rounded-2xl border border-slate-200 bg-white p-5 sm:p-8';

function safeUrl(value?: string | null) {
  try {
    const url = new URL(value || '');
    return url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function biography(html: string) {
  const document = new DOMParser().parseFromString(html, 'text/html');
  const allowedTags = new Set(['P', 'BR', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'STRONG', 'B', 'EM', 'I', 'U', 'BLOCKQUOTE', 'A', 'DIV', 'SPAN']);
  const blockedTags = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'TEMPLATE', 'SVG', 'MATH']);
  for (const element of Array.from(document.body.querySelectorAll('*'))) {
    if (blockedTags.has(element.tagName.toUpperCase())) {
      element.remove();
      continue;
    }
    if (!allowedTags.has(element.tagName)) {
      element.replaceWith(...element.childNodes);
      continue;
    }
    const href = element.tagName === 'A' ? safeUrl(element.getAttribute('href')) : undefined;
    for (const attribute of Array.from(element.attributes)) element.removeAttribute(attribute.name);
    if (href) element.setAttribute('href', href);
  }
  return document.body.textContent?.trim() ? document.body.innerHTML : '';
}

interface MediaItem {
  id: number;
  title: string | null;
  type: 'video' | 'image' | 'link';
  image_url: string | null;
  video_url: string | null;
  link_url: string | null;
}

function MediaCard({ item }: { item: MediaItem }) {
  const title = item.title || ({ image: 'صورة', video: 'فيديو', link: 'رابط خارجي' })[item.type];
  const image = safeUrl(item.image_url);
  const video = safeUrl(item.video_url);
  const link = safeUrl(item.link_url);
  const externalOnly = Boolean(link && !(item.type === 'image' && image) && !(item.type === 'video' && video));
  const source = link ? new URL(link).hostname.replace(/^www\./, '') : '';
  const TypeIcon = item.type === 'video' ? VideoIcon : item.type === 'image' ? CollectionIcon : LinkIcon;

  if (externalOnly && link) return <a className="nawaya-source-card" href={link} target="_blank" rel="noopener noreferrer">
    <span className="nawaya-source-icon" aria-hidden="true"><TypeIcon className="h-6 w-6" /></span>
    <span className="nawaya-source-copy"><strong dir="auto">{item.title || (item.type === 'video' ? 'مشاهدة الفيديو على موقع المصدر' : 'زيارة المصدر')}</strong><bdi>{source}</bdi></span>
    <ExternalLinkIcon className="h-5 w-5 shrink-0" />
  </a>;

  return <article className="nawaya-media-card">
    {item.type === 'image' && image && <PublicImagePreview src={image} title={title} />}
    {item.type === 'video' && video && <PublicVideo src={video} title={title} poster={image} />}
    <div className="nawaya-media-caption">
      <TypeIcon className="h-5 w-5 shrink-0" />
      <h2 dir="auto">{title}</h2>
      {link && <a href={link} target="_blank" rel="noopener noreferrer" aria-label="فتح المصدر" title="فتح المصدر">
        <ExternalLinkIcon className="h-5 w-5" />
      </a>}
    </div>
  </article>;
}

function PublicFeed({ endpoint, onRoute }: { endpoint: string; onRoute: (path: string) => void }) {
  const { drhopeData } = useUser();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ status: 'loading' | 'ready' | 'error'; data?: unknown }>({ status: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    async function load() {
      try {
        const response = await fetch(API_BASE_URL + endpoint, { headers: { Accept: 'application/json' }, signal: controller.signal });
        const result = await response.json();
        if (!response.ok || result.key !== 'success') throw new Error();
        if (!controller.signal.aborted) setState({ status: 'ready', data: result.data });
      } catch {
        if (!controller.signal.aborted) setState({ status: 'error' });
      }
    }
    void load();
    return () => controller.abort();
  }, [endpoint, attempt]);

  if (state.status === 'loading') return <p className={panelClass} role="status">جارٍ تحميل المحتوى…</p>;
  if (state.status === 'error') return <EmptyState kind="error" title="تعذّر تحميل المحتوى"
    action={{ label: 'إعادة المحاولة', onClick: () => setAttempt(value => value + 1) }} />;
  if (endpoint.endsWith('/about')) {
    const data = state.data as { html?: string } | undefined;
    const content = biography(data?.html || '');
    return content ? <div className="nawaya-bio-layout">
      <aside className="nawaya-bio-aside">
        <div className="nawaya-bio-identity">
          <img src={drhopeData.logoUrl || '/logo-icon.svg'} alt="" loading="lazy" />
          <strong>د. أمل العتيبي</strong>
        </div>
        <nav aria-label="المزيد عن دكتور هوب">
          {[
            { href: '/drhope/media', label: 'دكتور هوب في الميديا', Icon: VideoIcon },
            { href: '/drhope/press', label: 'الصحافة والإعلام', Icon: LinkIcon },
            { href: '/drhope/contact', label: 'أين تجد دكتور هوب', Icon: GlobeAltIcon },
          ].map(({ href, label, Icon }) => <a key={href} href={href} onClick={event => followRoute(event, onRoute)}>
            <Icon className="h-5 w-5 shrink-0" /><span>{label}</span><ChevronDownIcon className="h-4 w-4 shrink-0 rotate-90" />
          </a>)}
        </nav>
      </aside>
      <article className="nawaya-biography" dangerouslySetInnerHTML={{ __html: content }} />
    </div>
      : <EmptyState title="لا توجد نبذة منشورة حاليًا" />;
  }
  const items: MediaItem[] = Array.isArray(state.data) ? state.data : [];
  if (!items.length) return <EmptyState title="لا يوجد محتوى منشور حاليًا" description="ستظهر الصور ومقاطع الفيديو والروابط هنا عند نشرها." />;
  const videos = items.filter(item => item.type === 'video' && safeUrl(item.video_url));
  const images = items.filter(item => item.type === 'image' && safeUrl(item.image_url));
  const links = items.filter(item => !videos.includes(item) && !images.includes(item) && safeUrl(item.link_url));
  return <div className="nawaya-media-sections">
    {videos.length > 0 && <section><h2>الفيديو</h2><div className="nawaya-video-grid">{videos.map(item => <MediaCard key={item.id} item={item} />)}</div></section>}
    {images.length > 0 && <section><h2>الصور</h2><div className="nawaya-photo-grid">{images.map(item => <MediaCard key={item.id} item={item} />)}</div></section>}
    {links.length > 0 && <section><h2>{endpoint.endsWith('/press') ? 'التغطيات الصحفية' : 'روابط المشاهدة'}</h2>
      <div className="nawaya-source-list">{links.map(item => <MediaCard key={item.id} item={item} />)}</div>
    </section>}
  </div>;
}

export default function PublicDestination({ path, onWorkshop, onRoute }: {
  path: string; onRoute: (path: string) => void; onWorkshop: (id: number, title: string) => void;
}) {
  const { publicSettings, cairoDate } = useUser();
  const offers = activeDiscounts(publicSettings, cairoDate);
  const title = publicLinks.find(link => link.path === path)?.label || 'عروض الورش';


  return <section className="nawaya-editorial-page">
    <header className={`nawaya-page-masthead ${path === '/offers' ? 'nawaya-offers-masthead' : path === '/drhope/about' ? 'nawaya-bio-masthead' : ''}`}><div><h1>{title}</h1></div></header>
    <div className="nawaya-page-content">
    {['/drhope/about', '/drhope/media', '/drhope/press'].includes(path) && <PublicFeed key={path} endpoint={`/api${path}`} onRoute={onRoute} />}
    {path === '/offers' && (offers.length ? <div className="nawaya-offer-campaigns">
      {offers.map(offer => <article key={offer.id} className="nawaya-offer-campaign">
        <header className="nawaya-campaign-summary">
          <SparklesIcon className="h-7 w-7" aria-hidden="true" />
          <div className="nawaya-campaign-discount"><bdi>{offer.percentage}٪</bdi><span>خصم</span></div>
          <h2>{offer.title || 'خصم على الورش'}</h2>
          <p><CalendarIcon className="h-5 w-5 shrink-0" /> حتى <time dateTime={offer.end_date} dir="ltr">{offer.end_date}</time></p>
        </header>
        <div className="nawaya-campaign-workshops">
          <h3>الورش المشمولة</h3>
          <ul>
            {offer.allowed_workshops.map(workshop => {
              const Icon = workshop.type === 'recorded' ? VideoIcon : CalendarIcon;
              return <li key={workshop.id}>
                <button type="button" onClick={() => onWorkshop(workshop.id, workshop.title)}>
                  <span className="nawaya-campaign-icon" aria-hidden="true"><Icon className="h-5 w-5" /></span>
                  <span>{workshop.title}</span>
                  <ChevronDownIcon className="h-4 w-4 rotate-90" />
                </button>
              </li>;
            })}
          </ul>
        </div>
      </article>)}
    </div> : <EmptyState kind="workshops" title="لا توجد عروض سارية حاليًا" description="ستظهر الورش المشمولة هنا عند إطلاق عرض جديد." />)}
    </div>
  </section>;
}
