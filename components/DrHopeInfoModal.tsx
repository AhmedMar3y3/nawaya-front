import { safeExternalUrl } from '../utils';
import React from 'react';
import { CloseIcon, DocumentTextIcon, EnvelopeIcon, GlobeAltIcon, ExternalLinkIcon, InstagramIcon, TwitterIcon, FacebookIcon, SnapchatIcon, TikTokIcon } from './icons';
import { useUser } from '../context/UserContext';

interface Props {
  kind: 'press' | 'letters' | 'social';
  onClose: () => void;
}

const SOCIAL: { key: 'instagram' | 'snapchat' | 'tiktok' | 'twitter' | 'facebook'; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { key: 'instagram', label: 'انستجرام', Icon: InstagramIcon },
  { key: 'snapchat', label: 'سناب شات', Icon: SnapchatIcon },
  { key: 'tiktok', label: 'تيك توك', Icon: TikTokIcon },
  { key: 'twitter', label: 'إكس (تويتر)', Icon: TwitterIcon },
  { key: 'facebook', label: 'فيسبوك', Icon: FacebookIcon },
];

const DrHopeInfoModal: React.FC<Props> = ({ kind, onClose }) => {
  const { drhopeData } = useUser();
  const titles = { press: 'د. هوب في الإعلام', letters: 'رسائل أسرار الأمل', social: 'تابعيها على منصاتها' };
  const HeadIcon = kind === 'press' ? DocumentTextIcon : kind === 'letters' ? EnvelopeIcon : GlobeAltIcon;
  const items = kind === 'press' ? drhopeData.press || [] : kind === 'letters' ? drhopeData.letters || [] : [];
  const socials = SOCIAL.filter(s => (drhopeData.socialMediaLinks as any)?.[s.key]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-theme-gradient backdrop-blur-2xl rounded-2xl shadow-2xl w-full max-w-lg border border-violet-500/50 relative flex flex-col max-h-[85vh] overflow-hidden"
        onClick={e => e.stopPropagation()}
        dir="rtl"
      >
        <header className="p-4 flex justify-between items-center border-b border-violet-500/30 flex-shrink-0">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <HeadIcon className="w-6 h-6 text-pink-400" />
            {titles[kind]}
          </h2>
          <button
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="text-slate-300 bg-slate-800/70 hover:bg-fuchsia-500/80 hover:text-white rounded-full p-2 transition-all duration-300"
          >
            <CloseIcon className="w-6 h-6" />
          </button>
        </header>
        <div className="p-5 overflow-y-auto custom-scrollbar flex-grow space-y-3">
          {kind === 'social' ? (
            socials.length > 0 ? (
              socials.map(({ key, label, Icon }) => (
                <a
                  key={key}
                  href={safeExternalUrl((drhopeData.socialMediaLinks as any)[key])}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                >
                  <Icon className="w-7 h-7 text-pink-400" />
                  <span className="font-bold text-white flex-grow">{label}</span>
                  <ExternalLinkIcon className="w-4 h-4 text-slate-400" />
                </a>
              ))
            ) : (
              <p className="text-center text-slate-400 py-8">لم تتم إضافة الحسابات بعد.</p>
            )
          ) : items.length > 0 ? (
            items.map(item => {
              const Wrapper: any = item.url ? 'a' : 'div';
              const extra = item.url ? { href: item.url, target: '_blank', rel: 'noopener noreferrer' } : {};
              return (
                <Wrapper key={item.id} {...extra} className="block rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 overflow-hidden transition-colors">
                  {item.image && <img src={item.image} alt={item.title} loading="lazy" className="w-full max-h-56 object-cover" />}
                  <div className="p-3">
                    <h3 className="font-bold text-white text-sm">{item.title}</h3>
                    {item.description && <p className="text-slate-300 text-xs mt-1 leading-relaxed whitespace-pre-line">{item.description}</p>}
                    {(item.source || item.date) && (
                      <p className="text-[11px] text-slate-400 mt-2">{[item.source, item.date].filter(Boolean).join(' · ')}</p>
                    )}
                  </div>
                </Wrapper>
              );
            })
          ) : (
            <p className="text-center text-slate-400 py-8">سيتم إضافة المحتوى قريباً.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default DrHopeInfoModal;
