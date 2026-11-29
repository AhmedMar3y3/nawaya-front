import React from 'react';
import { BellIcon, CalendarIcon, ChatBubbleLeftRightIcon, CollectionIcon, GlobeAltIcon, InformationCircleIcon, ShoppingCartIcon, VideoIcon } from './icons';
import './public-empty-state.css';

const icons = {
  workshops: CalendarIcon, cart: ShoppingCartIcon, content: CollectionIcon, video: VideoIcon,
  contact: GlobeAltIcon, reviews: ChatBubbleLeftRightIcon, notifications: BellIcon, error: InformationCircleIcon,
};

interface EmptyStateProps {
  title: string;
  description?: string;
  kind?: keyof typeof icons;
  compact?: boolean;
  action?: { label: string; onClick: () => void };
}

export default function EmptyState({ title, description, kind = 'content', compact = false, action }: EmptyStateProps) {
  const Icon = icons[kind];
  return <div className="nawaya-empty" data-compact={compact} data-kind={kind} dir="rtl">
    <div role={kind === 'error' ? 'alert' : 'status'} className="nawaya-empty-message">
      <span className="nawaya-empty-icon" aria-hidden="true"><Icon className="h-6 w-6" /></span>
      <p className="nawaya-empty-title">{title}</p>
      {description && <p className="nawaya-empty-description">{description}</p>}
    </div>
    {action && <button type="button" className="bg-theme-gradient-btn nawaya-empty-action" onClick={action.onClick}>{action.label}</button>}
  </div>;
}
