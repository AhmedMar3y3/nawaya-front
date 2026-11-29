
import React from 'react';
import { InstagramIcon, TwitterIcon, FacebookIcon, SnapchatIcon, TikTokIcon, PhoneIcon, EnvelopeIcon } from './icons';
import { useUser } from '../context/UserContext';
import { SocialMediaLinks } from '../types';
import { followRoute } from './Header';

interface FooterProps {
  onRoute: (path: string) => void;
  onShippingClick: () => void;
  onTermsClick: () => void;
  onAboutClick: () => void;
  onPrivacyClick: () => void;
}

const socialPlatforms: { key: keyof SocialMediaLinks; icon: React.FC<{ className?: string }>; ariaLabel: string }[] = [
  { key: 'instagram', icon: InstagramIcon, ariaLabel: 'Instagram' },
  { key: 'snapchat', icon: SnapchatIcon, ariaLabel: 'Snapchat' },
  { key: 'twitter', icon: TwitterIcon, ariaLabel: 'Twitter' },
  { key: 'facebook', icon: FacebookIcon, ariaLabel: 'Facebook' },
  { key: 'tiktok', icon: TikTokIcon, ariaLabel: 'TikTok' },
];

const Footer: React.FC<FooterProps> = ({ onRoute, onShippingClick, onTermsClick, onAboutClick, onPrivacyClick }) => {
  const { drhopeData } = useUser();
  const { socialMediaLinks } = drhopeData;

  const phone = drhopeData.companyPhone || drhopeData.whatsappNumber;
  const services = [
    ['/workshops/live', 'الورش المباشرة'], ['/workshops/recorded', 'الورش المسجلة'],
    ['/drhope/contact', 'أين تجد دكتور هوب'],
  ];
  const information = [
    { label: 'من نحن', action: onAboutClick }, { label: 'الشروط والأحكام', action: onTermsClick },
    { label: 'سياسة الشحن', action: onShippingClick }, { label: 'الخصوصية', action: onPrivacyClick },
  ];

  return <footer dir="rtl" className="nawaya-footer bg-theme-header-gradient">
    <div className="nawaya-footer-inner">
      <div className="nawaya-footer-grid">
        <div className="nawaya-footer-brand">
          <a href="/" aria-label="نوايا، الصفحة الرئيسية" onClick={event => followRoute(event, onRoute)}>
            <img src={drhopeData.logoUrl || '/logo-icon.svg'} alt="" loading="lazy" />
          </a>
          <p>نوايا منصة للورش المباشرة والمسجلة والفعاليات التطويرية.</p>
          <div className="nawaya-footer-social">
            {socialPlatforms.map(({ key, icon: Icon, ariaLabel }) => socialMediaLinks?.[key] && (
              <a key={key} href={socialMediaLinks[key]} target="_blank" rel="noopener noreferrer" aria-label={ariaLabel} title={ariaLabel}>
                <Icon className="h-5 w-5" />
              </a>
            ))}
          </div>
        </div>
        <nav aria-label="خدمات نوايا">
          <h2>استكشفي نوايا</h2>
          <ul>{services.map(([path, label]) => <li key={path}><a href={path}
            onClick={event => followRoute(event, onRoute)}>{label}</a></li>)}</ul>
        </nav>
        <nav aria-label="معلومات الموقع">
          <h2>معلومات الموقع</h2>
          <ul>{information.map(({ label, action }) => <li key={label}><button type="button" onClick={action}>{label}</button></li>)}</ul>
        </nav>
        <div className="nawaya-footer-contact">
          <h2>تواصلي معنا</h2>
          {phone && <a href={`tel:${phone.replace(/[^+0-9]/g, '')}`}><PhoneIcon className="h-5 w-5 shrink-0" /><bdi dir="ltr">{phone}</bdi></a>}
          <a href="mailto:info@nawayaevent.com"><EnvelopeIcon className="h-5 w-5 shrink-0" /><bdi dir="ltr">info@nawayaevent.com</bdi></a>
        </div>
      </div>
      <div className="nawaya-footer-bottom">© {new Date().getFullYear()} نوايا. جميع الحقوق محفوظة.</div>
    </div>
  </footer>;
};

export default Footer;
