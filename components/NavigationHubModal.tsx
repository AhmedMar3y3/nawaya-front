import React from 'react';
import { AcademicCapIcon, VideoIcon, UserCircleIcon, ArrowLeftIcon } from './icons';
import PublicServiceDialog from './PublicServiceDialog';

interface NavigationHubModalProps {
  userFullName?: string;
  onNavigate: (target: 'new' | 'profile' | 'live') => void;
  onClose: () => void;
}

const destinations = [
  { id: 'new', title: 'استكشفي الورش', detail: 'الورش المباشرة والمسجلة', Icon: AcademicCapIcon },
  { id: 'profile', title: 'ملفي الشخصي', detail: 'الاشتراكات والتسجيلات', Icon: UserCircleIcon },
  { id: 'live', title: 'البث المباشر عبر زوم', detail: 'خاص بالمشتركات', Icon: VideoIcon },
] as const;

export default function NavigationHubModal({ userFullName, onNavigate, onClose }: NavigationHubModalProps) {
  const firstName = userFullName?.trim().split(/\s+/)[0];

  return <PublicServiceDialog title={firstName ? `أهلاً بك، ${firstName}` : 'أهلاً بك'}
    description="إلى أين تودّين الذهاب؟" Icon={AcademicCapIcon} onClose={onClose}>
    <div className="nawaya-welcome-destinations">
      {destinations.map(({ id, title, detail, Icon }) => (
        <button type="button" key={id} onClick={() => onNavigate(id)}>
          <span className="nawaya-welcome-symbol"><Icon className="h-6 w-6" /></span>
          <span><strong>{title}</strong><small>{detail}</small></span>
          <ArrowLeftIcon className="h-5 w-5 shrink-0" />
        </button>
      ))}
    </div>
  </PublicServiceDialog>;
}
