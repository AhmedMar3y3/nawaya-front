import EmptyState from './EmptyState';

import React from 'react';
import { useUser } from '../context/UserContext';
import { BellIcon, CloseIcon, TrashIcon } from './icons';
import { timeSince } from '../utils';

interface NotificationsPanelProps {
  onClose: () => void;
}

const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ onClose }) => {
  const { notifications, deleteNotification } = useUser();
  const [expandedId, setExpandedId] = React.useState<string | number | null>(null);

  const content = (
    <>
      <div className="p-4 border-b border-fuchsia-500/30 flex justify-between items-center flex-shrink-0 bg-black/20 backdrop-blur-xl">
        <h3 className="font-bold text-white text-base">الإشعارات</h3>
        <button
          onClick={onClose}
          className="p-2 -m-2 rounded-full text-slate-300 hover:bg-white/20 hover:text-white transition-colors"
          aria-label="إغلاق الإشعارات"
        >
          <CloseIcon className="w-6 h-6" />
        </button>
      </div>
      <div className="nawaya-notification-list custom-scrollbar">
        {notifications.length > 0 ? (
          [...notifications].reverse().map(notification => {
            const isExpanded = expandedId === notification.id;
            // Use title if available, otherwise message
            const displayTitle = notification.title || notification.message;
            const displayBody = notification.body;

            return (
              <div
                key={notification.id}
                className={`p-4 border-b border-white/5 hover:bg-white/5 transition-all duration-300 flex gap-x-4 items-start relative group ${!notification.read ? 'bg-fuchsia-900/10' : ''} ${isExpanded ? 'bg-white/5 shadow-inner' : ''}`}
              >
                <div className="flex-shrink-0 pt-1">
                  <div className={`p-2 rounded-full transition-colors duration-300 ${!notification.read ? 'bg-fuchsia-500/20 text-fuchsia-300' : 'bg-slate-700/30 text-slate-500 group-hover:text-slate-300'}`}>
                    <BellIcon className="w-5 h-5" />
                  </div>
                </div>
                <button type="button" className="flex-grow min-w-0 text-start rounded-lg" aria-expanded={isExpanded}
                  onClick={() => setExpandedId(isExpanded ? null : notification.id)}>
                  <p className={`text-sm mb-1 break-words ${!notification.read ? 'text-white font-bold' : 'text-slate-200'} ${notification.body && !isExpanded ? 'line-clamp-1' : ''}`}>{displayTitle}</p>

                  {displayBody && (
                    <div className={`text-xs overflow-hidden transition-all duration-500 ease-in-out ${isExpanded
                      ? 'opacity-100 mt-3 p-3 bg-gradient-to-r from-fuchsia-900/40 to-purple-900/40 border border-fuchsia-500/30 rounded-lg text-white shadow-lg leading-relaxed'
                      : 'max-h-5 opacity-70 line-clamp-1 text-slate-400'}`}>
                      {displayBody}
                    </div>
                  )}

                  <p className="text-fuchsia-400/60 text-[10px] font-medium mt-2">{timeSince(notification.timestamp)}</p>
                </button>
                <button
                  type="button" onClick={() => void deleteNotification(notification.id)}
                  className="flex-shrink-0 p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
                  aria-label="حذف الإشعار"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            )
          })
        ) : (
          <div className="p-3">
            <EmptyState kind="notifications" compact title="لا توجد إشعارات جديدة" description="ستظهر تحديثات الورش وحسابك هنا." />
          </div>
        )}
      </div>
    </>
  );

  return <section className="nawaya-notification-popover" aria-label="الإشعارات">{content}</section>;
};

export default NotificationsPanel;
