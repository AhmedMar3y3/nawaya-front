import React from 'react';
import EmptyState from './EmptyState';
import PublicServiceDialog from './PublicServiceDialog';
import { ExternalLinkIcon, FacebookIcon, GlobeAltIcon, InstagramIcon, SnapchatIcon, TikTokIcon, TwitterIcon, WhatsAppIcon } from './icons';
import { useUser } from '../context/UserContext';

function safeUrl(value?: string | null) {
  try {
    const url = new URL(value || '');
    return url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

const socialIcons = { facebook: FacebookIcon, instagram: InstagramIcon, tiktok: TikTokIcon, snapchat: SnapchatIcon, whatsapp: WhatsAppIcon, twitter: TwitterIcon };
const socialLabels: Record<keyof typeof socialIcons, string> = {
  facebook: 'فيسبوك', instagram: 'إنستجرام', tiktok: 'تيك توك', snapchat: 'سناب شات', whatsapp: 'واتساب', twitter: 'إكس',
};

export default function DrHopeContactModal({ onClose }: { onClose: () => void }) {
  const { publicSettings } = useUser();
  const social = Object.entries(socialLabels).flatMap(([key, label]) => {
    const value = publicSettings.social[key]?.trim();
    const url = safeUrl(value) || (key === 'whatsapp' && value && /^\+?[0-9 ()-]+$/.test(value) ? `https://wa.me/${value.replace(/\D/g, '')}` : undefined);
    return url ? [{ label, url, Icon: socialIcons[key as keyof typeof socialIcons] }] : [];
  });
  return <PublicServiceDialog title="أين تجد دكتور هوب" Icon={GlobeAltIcon} onClose={onClose}>
    <div className="nawaya-contact-dialog-content">
      {social.length ? <div className="nawaya-contact-dialog-grid">
        {social.map(({ label, url, Icon }) => <a key={label} href={url} target="_blank" rel="noopener noreferrer">
          <span><Icon className="h-6 w-6" /></span><strong>{label}</strong><ExternalLinkIcon className="h-4 w-4 shrink-0" />
        </a>)}
      </div> : <EmptyState kind="contact" title="لا توجد روابط تواصل منشورة حاليًا" />}
    </div>
  </PublicServiceDialog>;
}
