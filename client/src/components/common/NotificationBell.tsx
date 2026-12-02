import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { notificationService } from '@/services/notificationService';
import useAuthStore from '@/store/authStore';

const NotificationBell: React.FC = () => {
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  const loadSummary = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await notificationService.getNotifications({ page: 1, limit: 6 });
      setItems(res.data || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadSummary();
  }, [isAuthenticated]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  if (!isAuthenticated) return null;

  const handleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next) loadSummary();
  };

  const handleItemClick = async (item: any) => {
    if (!item.is_read) {
      await notificationService.markRead(item.id).catch(() => {});
      setUnreadCount((c) => Math.max(0, c - 1));
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, is_read: 1 } : x)));
    }
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  const handleMarkAll = async () => {
    await notificationService.markAllRead().catch(() => {});
    setUnreadCount(0);
    setItems((prev) => prev.map((x) => ({ ...x, is_read: 1 })));
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Thông báo"
        className="relative p-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition-colors"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 z-50 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <span className="font-bold text-sm text-gray-900 dark:text-white">
              Thông báo ({unreadCount} chưa đọc)
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="text-[11px] font-semibold text-primary-600 hover:underline inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Đọc tất cả
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800">
            {items.length === 0 ? (
              <p className="p-6 text-center text-xs text-gray-400">Chưa có thông báo mới.</p>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className={`w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors ${
                    !item.is_read ? 'bg-primary-50/40 dark:bg-primary-950/20' : ''
                  }`}
                >
                  <p className={`text-xs line-clamp-1 ${!item.is_read ? 'font-bold text-gray-900 dark:text-white' : 'font-medium text-gray-700 dark:text-gray-300'}`}>
                    {item.title}
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-2 mt-0.5">
                    {item.message}
                  </p>
                  <p className="text-[10px] text-gray-400 mt-1">
                    {new Date(item.created_at).toLocaleString('vi-VN')}
                  </p>
                </button>
              ))
            )}
          </div>

          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="block py-2.5 text-center text-xs font-bold text-primary-600 hover:bg-gray-50 dark:hover:bg-gray-800 border-t border-gray-100 dark:border-gray-800"
          >
            Xem tất cả thông báo
          </Link>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
