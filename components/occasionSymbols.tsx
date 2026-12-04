import React from 'react';
import { Advertisement } from '../utils/advertisements';

// Symbols for occasion greetings (national flags and religious marks).
// In the dashboard an announcement picks one by writing its key in the badge value (badge type: icon),
// e.g. "qatar" or "crescent". Saudi Arabia and Oman need their official emblem files and are not here yet.

const svgClass = 'h-12 w-auto md:h-14';

const QatarFlag: React.FC = () => (
  <svg className={svgClass} viewBox="0 0 70 28" role="img" aria-label="علم دولة قطر">
    <rect width="70" height="28" fill="#8a1538" />
    <polygon
      points="0,0 18,0 26,1.56 18,3.11 26,4.67 18,6.22 26,7.78 18,9.33 26,10.89 18,12.44 26,14 18,15.56 26,17.11 18,18.67 26,20.22 18,21.78 26,23.33 18,24.89 26,26.44 18,28 0,28"
      fill="#ffffff"
    />
  </svg>
);

const UaeFlag: React.FC = () => (
  <svg className={svgClass} viewBox="0 0 60 30" role="img" aria-label="علم دولة الإمارات">
    <rect width="60" height="10" y="0" fill="#009739" />
    <rect width="60" height="10" y="10" fill="#ffffff" />
    <rect width="60" height="10" y="20" fill="#000000" />
    <rect width="15" height="30" fill="#ce1126" />
  </svg>
);

const KuwaitFlag: React.FC = () => (
  <svg className={svgClass} viewBox="0 0 60 30" role="img" aria-label="علم دولة الكويت">
    <rect width="60" height="10" y="0" fill="#007a3d" />
    <rect width="60" height="10" y="10" fill="#ffffff" />
    <rect width="60" height="10" y="20" fill="#ce1126" />
    <polygon points="0,0 15,10 15,20 0,30" fill="#000000" />
  </svg>
);

const BahrainFlag: React.FC = () => (
  <svg className={svgClass} viewBox="0 0 60 36" role="img" aria-label="علم مملكة البحرين">
    <rect width="60" height="36" fill="#ce1126" />
    <polygon points="0,0 18,0 26,3.6 18,7.2 26,10.8 18,14.4 26,18 18,21.6 26,25.2 18,28.8 26,32.4 18,36 0,36" fill="#ffffff" />
  </svg>
);

const Crescent: React.FC = () => (
  <svg className="h-12 w-12 md:h-14 md:w-14" viewBox="0 0 40 40" role="img" aria-label="هلال">
    <defs>
      <mask id="occasionCrescentMask">
        <rect width="40" height="40" fill="#ffffff" />
        <circle cx="24" cy="16" r="12" fill="#000000" />
      </mask>
    </defs>
    <circle cx="18" cy="21" r="14" fill="#a21caf" mask="url(#occasionCrescentMask)" />
    <polygon points="29,9 30.4,12.6 34,13 31.2,15.4 32,19 29,17 26,19 26.8,15.4 24,13 27.6,12.6" fill="#a21caf" />
  </svg>
);

export const OCCASION_SYMBOLS: Record<string, React.ReactNode> = {
  qatar: <QatarFlag />,
  uae: <UaeFlag />,
  kuwait: <KuwaitFlag />,
  bahrain: <BahrainFlag />,
  crescent: <Crescent />,
  ramadan: <Crescent />,
};

// Dev-only sample for `npm run dev`: add ?preview_occasion=qatar (or ramadan) to the address.
export function previewOccasionAd(kind: string): Advertisement | null {
  const samples: Record<string, { title: string; sub_title: string; badge_value: string }> = {
    qatar: {
      title: 'كل عام وقطر بخير',
      sub_title: 'نهنّئ دولة قطر وشعبها الكريم بمناسبة اليوم الوطني، وكل عام وخليجنا بخير.',
      badge_value: 'qatar',
    },
    ramadan: {
      title: 'رمضان كريم',
      sub_title: 'أهلَّ علينا شهر الخير، نسأل الله أن يتقبّل منكِ الصيام والقيام، وكل عام وأنتِ بخير.',
      badge_value: 'crescent',
    },
  };
  const sample = samples[kind];
  if (!sample) return null;
  return {
    id: -1, type: 'greeting', title: sample.title, sub_title: sample.sub_title,
    badge_type: 'icon', badge_value: sample.badge_value,
    button_text: '', button_target_type: '', button_target: '',
    sort_order: 0, is_active: true, start_date: null, end_date: null,
  };
}
