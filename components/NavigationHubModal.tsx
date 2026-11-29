import React from 'react';
import { AcademicCapIcon, VideoIcon, UserCircleIcon } from './icons';
import PublicServiceDialog from './PublicServiceDialog';

interface NavigationHubModalProps {
  userFullName?: string;
  onNavigate: (target: 'new' | 'profile' | 'live') => void;
  onClose: () => void;
}

const destinations = [
  { id: 'live', title: 'البث المباشر - Zoom', detail: '( خاص بالمشتركات )', Icon: VideoIcon },
  { id: 'profile', title: 'ملفي الشخصي', detail: '( خاص بالمشتركات )', Icon: UserCircleIcon },
  { id: 'new', title: 'استكشف الورش', detail: '( التسجيل في الورش )', Icon: AcademicCapIcon },
] as const;

export default function NavigationHubModal({ userFullName, onNavigate, onClose }: NavigationHubModalProps) {
  const firstName = userFullName?.trim().split(/\s+/)[0];

  return <PublicServiceDialog title={firstName ? `أهلاً بك، ${firstName}` : 'أهلاً بك'}
    description="إلى أين تود الذهاب؟" Icon={AcademicCapIcon} onClose={onClose} className="nawaya-welcome-dialog">
    <div className="nawaya-welcome-destinations">
      {destinations.map(({ id, title, detail, Icon }) => (
        <button type="button" key={id} onClick={() => onNavigate(id)}>
          <span className="nawaya-welcome-symbol"><Icon className="h-6 w-6" /></span>
          <span><strong>{title}</strong><small>{detail}</small></span>
        </button>
      ))}
    </div>
  </PublicServiceDialog>;
}
