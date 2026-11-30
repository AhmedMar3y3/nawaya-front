import EmptyState from '../components/EmptyState';
import React, { useEffect, useRef, useState } from 'react';
import { CalendarIcon, ChevronDownIcon, SparklesIcon, CollectionIcon, ExternalLinkIcon, GlobeAltIcon, LinkIcon, VideoIcon, ArchiveBoxIcon, EnvelopeIcon, ArrowLeftIcon, DocumentTextIcon, PaperClipIcon } from '../components/icons';
import { API_BASE_URL } from '../constants';
import { PublicImagePreview, PublicVideo } from '../components/PublicMedia';
import { useUser } from '../context/UserContext';
import { followRoute } from '../components/Header';
import BackToHomeLink from '../components/BackToHomeLink';
import { activeDiscounts, publicLinks } from '../publicNavigation';

const panelClass = 'rounded-2xl border border-slate-200 bg-white p-5 sm:p-8';

function safeUrl(value?: string | null) {
  try {
    const url = new URL(value || '');
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined;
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

interface ContentEntry {
  id: number;
  title: string | null;
  content_type: 'image' | 'text' | 'video' | 'link' | 'file';
  value: string;
  created_at?: string;
}

interface WorkshopFolder {
  id: number;
  name: string;
  image_count: number;
  video_count: number;
  items: ContentEntry[];
}

const contentSections = ['/drhope/moments-album', '/drhope/hope-messages', '/drhope/exercises-content', '/drhope/workshop-media'];

const letterDateFormat = new Intl.DateTimeFormat('ar-EG', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

function HopeLetters({ entries }: { entries: ContentEntry[] }) {
  const letters = entries.filter(entry => entry.content_type === 'text' && entry.value.trim());
  if (!letters.length) return <EmptyState title="لا توجد رسائل منشورة حاليًا" />;

  return <ul className="nawaya-hope-letters">
    {letters.map(({ id, value, created_at }, index) => {
      const featured = index === 0;
      const long = value.length > 260 || value.split(/\r?\n/).length > 4;
      const date = created_at?.slice(0, 10);
      const timestamp = date ? Date.parse(date) : NaN;

      return <li key={id} className="nawaya-hope-letter" data-featured={featured} data-long={long}>
        <article>
          <div className="nawaya-hope-letter-meta">
            <span className="nawaya-hope-letter-seal" aria-hidden="true"><EnvelopeIcon className="h-5 w-5" /></span>
            {Number.isFinite(timestamp) && <time dateTime={date}>{letterDateFormat.format(timestamp)}</time>}
          </div>
          <p dir="auto">{value}</p>
        </article>
      </li>;
    })}
  </ul>;
}

const exerciseFormats = [
  { type: 'text', label: 'تمارين مكتوبة', Icon: DocumentTextIcon, empty: 'لا توجد تمارين مكتوبة حاليًا', description: 'ستجدين هنا التمارين التي يمكنك قراءتها وتطبيقها.' },
  { type: 'video', label: 'فيديوهات', Icon: VideoIcon, empty: 'لا توجد فيديوهات حاليًا', description: 'ستظهر هنا التمارين والإرشادات المصوّرة عند نشرها.' },
  { type: 'image', label: 'صور', Icon: CollectionIcon, empty: 'لا توجد صور حاليًا', description: 'ستظهر هنا البطاقات والتمارين المصوّرة عند نشرها.' },
  { type: 'file', label: 'ملفات', Icon: PaperClipIcon, empty: 'لا توجد ملفات حاليًا', description: 'ستجدين هنا أوراق العمل والملفات عند إتاحتها.' },
  { type: 'link', label: 'روابط', Icon: LinkIcon, empty: 'لا توجد روابط حاليًا', description: 'ستظهر هنا روابط المصادر والتمارين الخارجية عند إضافتها.' },
] as const;

function MediaFormatFilter<T extends ContentEntry['content_type']>({ label, formats, selected, onSelect, onClear }: {
  label: string;
  formats: readonly { type: T; label: string; count: number }[];
  selected: T;
  onSelect: (type: T) => void;
  onClear: () => void;
}) {
  return <div className="nawaya-media-filter flex flex-wrap items-stretch gap-3 sm:gap-4">
    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-1.5" role="group" aria-label={label}>
      {formats.map(format => <button key={format.type} type="button"
        aria-pressed={selected === format.type} onClick={() => onSelect(format.type)}
        className={`rounded-md px-4 py-2 text-sm font-bold transition-all duration-300 ${selected === format.type
          ? 'bg-gradient-to-r from-purple-800 to-pink-600 text-white shadow-md'
          : 'text-slate-500 hover:bg-slate-200 hover:text-slate-800'}`}>
        {format.label}<span className="sr-only"> ({format.count})</span>
      </button>)}
    </div>
    <button type="button" className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-bold text-purple-800 hover:bg-purple-50"
      onClick={onClear}>مسح الفلاتر</button>
  </div>;
}

function ExercisesLibrary({ entries }: { entries: ContentEntry[] }) {
  const formats = exerciseFormats.map(format => ({
    ...format,
    entries: entries.filter(entry => entry.content_type === format.type &&
      (format.type === 'text' ? entry.value.trim() : safeUrl(entry.value))),
  }));
  const initialType = formats.find(format => format.entries.length)?.type ?? 'text';
  const [type, setType] = useState<ContentEntry['content_type']>(initialType);
  const selected = formats.find(format => format.type === type)!;
  const { Icon } = selected;
  const isResource = type === 'file' || type === 'link';

  return <section className="nawaya-exercises">
    <MediaFormatFilter label="نوع التمرين"
      formats={formats.map(format => ({ ...format, count: format.entries.length }))}
      selected={type} onSelect={setType} onClear={() => setType(initialType)} />
    {selected.entries.length ? <ul key={type} className="nawaya-exercise-grid" data-format={type}>
      {selected.entries.map(({ id, title, value }) => {
        const url = type === 'text' ? undefined : safeUrl(value);
        const heading = title || selected.label;
        return <li key={id}>
          <article className="nawaya-exercise-card">
            {type === 'image' && url && <PublicImagePreview src={url} title={heading} />}
            {type === 'video' && url && <PublicVideo src={url} title={heading} />}
            <div className="nawaya-exercise-card-copy">
              {isResource && <span className="nawaya-exercise-icon" aria-hidden="true"><Icon className="h-5 w-5" /></span>}
              {title && <h2 dir="auto">{title}</h2>}
              {type === 'text' && <p dir="auto">{value}</p>}
              {isResource && url && <a className="nawaya-exercise-action" href={url} target="_blank" rel="noopener noreferrer">
                {type === 'file' ? 'فتح الملف' : 'زيارة الرابط'} <ExternalLinkIcon className="h-4 w-4" aria-hidden="true" />
              </a>}
            </div>
          </article>
        </li>;
      })}
    </ul> : <div className="nawaya-exercise-empty" role="status">
      <span className="nawaya-exercise-icon" aria-hidden="true"><Icon className="h-7 w-7" /></span>
      <h2>{selected.empty}</h2>
      <p>{selected.description}</p>
    </div>}
  </section>;
}

function ContentEntries({ entries }: { entries: ContentEntry[] }) {
  if (!entries.length) return <EmptyState title="لا يوجد محتوى منشور حاليًا" />;
  return <div className="nawaya-photo-grid">
    {entries.map(({ id, title, content_type: type, value }) => {
      const url = safeUrl(value);
      if (!url || (type !== 'image' && type !== 'video')) return null;
      return <article key={id} className="nawaya-media-card">
        {title && <h2 className="nawaya-media-caption" dir="auto">{title}</h2>}
        {type === 'image' ? <PublicImagePreview src={url} title={title || 'صورة'} /> : <PublicVideo src={url} title={title || 'فيديو'} />}
      </article>;
    })}
  </div>;
}

function WorkshopFolderView({ folder, onBack }: { folder: WorkshopFolder; onBack: () => void }) {
  const initialType = folder.image_count || !folder.video_count ? 'image' : 'video';
  const [mediaType, setMediaType] = useState<'image' | 'video'>(initialType);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const entries = folder.items.filter(item => item.content_type === mediaType && safeUrl(item.value));
  const filters = [
    { type: 'image', label: 'الصور', count: folder.image_count },
    { type: 'video', label: 'الفيديوهات', count: folder.video_count },
  ] as const;

  return <section className="nawaya-folder-view" aria-labelledby="nawaya-folder-title">
    <header className="nawaya-folder-banner">
      <button type="button" className="nawaya-folder-back" onClick={onBack}>
        <ArrowLeftIcon className="h-4 w-4 rotate-180" aria-hidden="true" /> كل المجلدات
      </button>
      <h2 id="nawaya-folder-title" ref={heading} tabIndex={-1} dir="auto">{folder.name}</h2>
    </header>
    <div className="nawaya-folder-body">
      <MediaFormatFilter label="نوع الوسائط" formats={filters}
        selected={mediaType} onSelect={setMediaType} onClear={() => setMediaType(initialType)} />
      <div className="nawaya-folder-media" data-media={mediaType}>
        {entries.length ? <ContentEntries key={mediaType} entries={entries} /> : <EmptyState
          title={mediaType === 'image' ? 'لا توجد صور في هذا المجلد' : 'لا توجد فيديوهات في هذا المجلد'} />}
      </div>
    </div>
  </section>;
}

function WorkshopFolders({ folders }: { folders: WorkshopFolder[] }) {
  const [openFolderId, setOpenFolderId] = useState<number | null>(null);
  const openedFrom = useRef<number | null>(null);
  const folder = folders.find(item => item.id === openFolderId);
  const folderButtons = useRef(new Map<number, HTMLButtonElement>());

  useEffect(() => {
    if (openFolderId === null && openedFrom.current !== null) folderButtons.current.get(openedFrom.current)?.focus();
  }, [openFolderId]);

  if (!folders.length) return <EmptyState title="لا توجد مجلدات منشورة حاليًا" />;
  if (folder) return <WorkshopFolderView key={folder.id} folder={folder} onBack={() => setOpenFolderId(null)} />;
  return <ul className="nawaya-folder-grid">
    {folders.map(item => <li key={item.id}>
      <button type="button" className="nawaya-folder-card" ref={element => {
        if (element) folderButtons.current.set(item.id, element);
        else folderButtons.current.delete(item.id);
      }} onClick={() => {
        openedFrom.current = item.id;
        setOpenFolderId(item.id);
      }}>
        <span className="nawaya-folder-card-top" aria-hidden="true">
          <span className="nawaya-folder-icon"><ArchiveBoxIcon className="h-6 w-6" /></span>
          <ArrowLeftIcon className="h-5 w-5" />
        </span>
        <strong dir="auto">{item.name}</strong>
        <span className="nawaya-folder-counts">
          <span>الصور <bdi>{item.image_count}</bdi></span>
          <span>الفيديوهات <bdi>{item.video_count}</bdi></span>
        </span>
      </button>
    </li>)}
  </ul>;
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
  if (endpoint === '/api/drhope/workshop-media') {
    return <WorkshopFolders folders={Array.isArray(state.data) ? state.data : []} />;
  }
  if (endpoint === '/api/drhope/hope-messages') {
    return <HopeLetters entries={Array.isArray(state.data) ? state.data : []} />;
  }
  if (endpoint === '/api/drhope/exercises-content') {
    return <ExercisesLibrary entries={Array.isArray(state.data) ? state.data : []} />;
  }
  if (endpoint === '/api/drhope/moments-album') {
    return <ContentEntries entries={Array.isArray(state.data) ? state.data : []} />;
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

export default function PublicDestination({ path, onWorkshop, onRoute, embedded = false }: {
  path: string; onRoute: (path: string) => void; onWorkshop: (id: number, title: string) => void; embedded?: boolean;
}) {
  const { publicSettings, cairoDate } = useUser();
  const offers = activeDiscounts(publicSettings, cairoDate);
  const title = publicLinks.find(link => link.path === path)?.label || 'عروض الورش';


  return <section className="nawaya-editorial-page">
    {!embedded && <header className={`nawaya-page-masthead nawaya-masthead-with-home ${path === '/offers' ? 'nawaya-offers-masthead' : path === '/drhope/about' ? 'nawaya-bio-masthead' : ''}`}>
      <div><h1>{title}</h1><BackToHomeLink onRoute={onRoute} /></div>
    </header>}
    <div className="nawaya-page-content">
    {['/drhope/about', '/drhope/media', '/drhope/press', ...contentSections].includes(path) && <PublicFeed key={path} endpoint={`/api${path}`} onRoute={onRoute} />}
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
