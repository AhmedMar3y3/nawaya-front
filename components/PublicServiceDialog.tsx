import React, { useEffect, useId, useRef } from 'react';
import { CloseIcon } from './icons';

export default function PublicServiceDialog({ title, description, Icon, onClose, children, className }: {
  className?: string;
  title: string;
  description?: string;
  Icon: React.ComponentType<{ className?: string }>;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);

  return <dialog ref={dialog} className={`nawaya-modal-panel nawaya-service-panel nawaya-request-dialog ${className ?? ''}`} dir="rtl"
    aria-labelledby={titleId} onCancel={event => { event.preventDefault(); onClose(); }}>
    <header>
      <Icon className="h-6 w-6 shrink-0 text-fuchsia-300" />
      <h2 id={titleId}>{title}</h2>
      <button type="button" className="nawaya-header-icon" aria-label="إغلاق" title="إغلاق" onClick={onClose}>
        <CloseIcon className="h-5 w-5" />
      </button>
    </header>
    {description && <p className="nawaya-service-description">{description}</p>}
    {children}
  </dialog>;
}
