
import React from 'react';
import { InstagramIcon, TwitterIcon, FacebookIcon, SnapchatIcon, TikTokIcon, PhoneIcon, EnvelopeIcon } from './icons';
import { useUser } from '../context/UserContext';
import { SocialMediaLinks } from '../types';

interface FooterProps {
  onShippingClick: () => void;
  onTermsClick: () => void;
  onAboutClick: () => void;
  onPrivacyClick: () => void;
}

const socialPlatforms: { key: keyof SocialMediaLinks; icon: React.FC<{ className?: string }>; hoverClasses: string; ariaLabel: string }[] = [
  { key: 'instagram', icon: InstagramIcon, hoverClasses: 'hover:bg-pink-600 hover:shadow-[0_0_15px_rgba(219,39,119,0.6)]', ariaLabel: 'Instagram' },
  { key: 'snapchat', icon: SnapchatIcon, hoverClasses: 'hover:bg-yellow-400 hover:text-black hover:shadow-[0_0_15px_rgba(250,204,21,0.6)]', ariaLabel: 'Snapchat' },
  { key: 'twitter', icon: TwitterIcon, hoverClasses: 'hover:bg-sky-500 hover:shadow-[0_0_15px_rgba(14,165,233,0.6)]', ariaLabel: 'Twitter' },
  { key: 'facebook', icon: FacebookIcon, hoverClasses: 'hover:bg-blue-600 hover:shadow-[0_0_15px_rgba(37,99,235,0.6)]', ariaLabel: 'Facebook' },
  { key: 'tiktok', icon: TikTokIcon, hoverClasses: 'hover:bg-[#00f2ea] hover:text-black hover:shadow-[0_0_15px_rgba(0,242,234,0.6)]', ariaLabel: 'TikTok' },
];

const formatPhone = (raw?: string) => {
  if (!raw) return '';
  const t = raw.trim();
  if (t.startsWith('+')) return t;
  const d = t.replace(/\D/g, '');
  return /^\d{10,}$/.test(d) ? `+${d}` : t;
};

const Footer: React.FC<FooterProps> = ({ onShippingClick, onTermsClick, onAboutClick, onPrivacyClick }) => {
  const { drhopeData } = useUser();
  const { socialMediaLinks } = drhopeData;

  return (
    <footer className="relative mt-10 pt-6 pb-3 bg-theme-header-gradient text-slate-300 overflow-hidden border-t border-fuchsia-500/30">

      {/* Top Glow Effect */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-fuchsia-400 to-transparent shadow-[0_0_20px_rgba(232,121,249,0.8)]"></div>

      {/* Ambient Background Glows */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-pink-600/10 blur-[80px] rounded-full pointer-events-none mix-blend-screen"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600/10 blur-[80px] rounded-full pointer-events-none mix-blend-screen"></div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-7 mb-4">

          {/* Brand + social */}
          <div className="md:col-span-5 flex flex-col items-center md:items-start text-center md:text-right gap-3">
            <div
              className="font-black text-white text-[22px] leading-[28px] tracking-wider"
              style={{ fontFamily: 'system-ui, sans-serif' }}
            >
              NAWAYA
            </div>
            <p className="text-sm leading-relaxed text-slate-300/90 font-medium max-w-sm">
              منصة رائدة لإدارة الندوات والفعاليات وورش العمل التطويرية، نسعى لتقديم محتوى يلهمك لتكون أفضل نسخة من نفسك.
            </p>
            <div className="flex gap-3 pt-1 justify-center md:justify-start">
              {socialPlatforms.map(platform => {
                const link = socialMediaLinks?.[platform.key];
                if (link) {
                  const Icon = platform.icon;
                  return (
                    <a
                      key={platform.key}
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={platform.ariaLabel}
                      className={`w-10 h-10 rounded-full flex items-center justify-center bg-white/5 text-white backdrop-blur-sm transition-all duration-300 border border-white/10 hover:-translate-y-1 ${platform.hoverClasses}`}
                    >
                      <Icon className="w-5 h-5" />
                    </a>
                  );
                }
                return null;
              })}
            </div>
          </div>

          {/* Quick links */}
          <div className="md:col-span-3 flex flex-col items-center md:items-start">
            <h3 className="text-white font-bold mb-3 text-base relative inline-block">
              روابط تهمك
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-0 w-6 h-0.5 bg-fuchsia-500 rounded-full"></span>
            </h3>
            <ul className="grid grid-cols-2 md:grid-cols-1 gap-2 w-full text-sm">
              {[
                { label: 'من نحن', onClick: onAboutClick },
                { label: 'الخصوصية', onClick: onPrivacyClick },
                { label: 'الشروط والأحكام', onClick: onTermsClick },
                { label: 'سياسة الشحن', onClick: onShippingClick },
              ].map(item => (
                <li key={item.label}>
                  <button onClick={item.onClick} className="w-full min-h-[44px] md:min-h-0 px-3 py-2 md:p-0 rounded-xl md:rounded-none bg-white/5 md:bg-transparent border border-white/10 md:border-0 text-center md:text-right hover:text-fuchsia-300 hover:bg-white/10 md:hover:bg-transparent transition-all duration-200 font-medium">
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="md:col-span-4 flex flex-col items-center md:items-start">
            <h3 className="text-white font-bold mb-3 text-base relative inline-block">
              تواصل معنا
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-0 w-6 h-0.5 bg-fuchsia-500 rounded-full"></span>
            </h3>
            <div className="space-y-2 w-full">
              <a href={`tel:${(drhopeData.companyPhone || drhopeData.whatsappNumber || '').replace(/[^0-9]/g, '')}`} className="flex items-center gap-3 group p-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-fuchsia-500/30 transition-all">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-fuchsia-600 to-purple-600 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform flex-shrink-0">
                  <PhoneIcon className="w-4 h-4" />
                </div>
                <div className="overflow-hidden text-right">
                  <p className="text-xs text-fuchsia-300 font-bold">هاتف</p>
                  <p dir="ltr" className="text-white font-bold tracking-wide text-sm text-right">{formatPhone(drhopeData.companyPhone || drhopeData.whatsappNumber)}</p>
                </div>
              </a>

              <a href="mailto:info@nawayaevent.com" className="flex items-center gap-3 group p-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-fuchsia-500/30 transition-all">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-fuchsia-600 to-purple-600 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform flex-shrink-0">
                  <EnvelopeIcon className="w-4 h-4" />
                </div>
                <div className="overflow-hidden text-right">
                  <p className="text-xs text-fuchsia-300 font-bold">البريد</p>
                  <p dir="ltr" className="text-white font-sans font-bold text-sm truncate text-right">info@nawayaevent.com</p>
                </div>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom bar: extra bottom padding on phones so the floating WhatsApp button never covers it */}
        <div className="border-t border-white/10 pt-4 pb-20 sm:pb-3 flex flex-col items-center justify-center">
          <p className="text-sm text-slate-300/80 font-medium text-center">
            &copy; {new Date().getFullYear()} <span className="text-white">نوايا</span>. جميع الحقوق محفوظة.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
