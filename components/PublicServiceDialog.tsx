import React from 'react';
import DestinationModal from './DestinationModal';

export default function PublicServiceDialog({ title, description, Icon, onClose, children }: {
  className?: string;
  title: string;
  description?: string;
  Icon?: React.ComponentType<{ className?: string }>;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return <DestinationModal title={title} Icon={Icon} onClose={onClose}>
    {description && <p className="mb-5 text-sm text-center text-slate-300 bg-white/5 p-4 rounded-xl border border-white/10">{description}</p>}
    {children}
  </DestinationModal>;
}
