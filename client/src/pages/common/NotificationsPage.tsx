import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, CircleDot, Clock } from 'lucide-react';
import { notificationService } from '@/services/notificationService';
import Pagination from '@/components/common/Pagination';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import toast from 'react-hot-toast';

const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async (targetPage = page, filterUnread = unreadOnly) => {
    try {
      setLoading(true);
      const res = await notificationService.getNotifications({
        page: targetPage,
        limit: 15,
        unreadOnly: filterUnread,
      });
      setItems(res.data || []);
      setUnreadCount(res.unreadCount || 0);
      if (res.pagination) {
        setTotal(res.pagination.total || 0);
        setTotalPages(res.pagination.totalPages || 1);
      }
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications(page, unreadOnly);
  }, [page, unreadOnly]);

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      toast.success('Đã đánh dấu toàn bộ thông báo là đã đọc.');
      loadNotifications(page, unreadOnly);
    } catch {
      toast.error('Không thể cập nhật thông báo.');
    }
  };

  const handleClickItem = async (item: any) => {
    if (!item.is_read) {
      await notificationService.markRead(item.id).catch(() => {});
    }
    if (item.link) {
      navigate(item.link);
    } else {
      loadNotifications(page, unreadOnly);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2.5">
            <Bell className="w-7 h-7 text-primary-600" />
            <span>Trung tâm Thông báo</span>
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Tổng {total.toLocaleString('vi-VN')} thông báo • {unreadCount.toLocaleString('vi-VN')} chưa đọc
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setUnreadOnly(!unreadOnly);
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              unreadOnly
                ? 'bg-primary-600 text-white border-primary-600'
                : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
            }`}
          >
            Chỉ xem chưa đọc
          </button>
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white inline-flex items-center gap-1.5"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Đánh dấu đã đọc hết</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Không có thông báo nào"
          description={unreadOnly ? 'Bạn đã đọc hết toàn bộ thông báo!' : 'Các cập nhật về hồ sơ và tin tuyển dụng sẽ hiển thị tại đây.'}
        />
      ) : (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm divide-y divide-gray-100 dark:divide-gray-800 overflow-hidden">
          {items.map((item) => {
            const isUnread = !Boolean(item.is_read);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleClickItem(item)}
                className={`w-full text-left p-5 transition-colors flex items-start gap-3 ${
                  isUnread
                    ? 'bg-primary-50/40 dark:bg-primary-950/20 hover:bg-primary-50 dark:hover:bg-primary-950/30'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                }`}
              >
                <CircleDot
                  className={`w-4 h-4 mt-1 flex-shrink-0 ${
                    isUnread ? 'text-primary-600' : 'text-gray-300 dark:text-gray-700'
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`text-sm ${isUnread ? 'font-bold text-gray-900 dark:text-white' : 'font-medium text-gray-700 dark:text-gray-300'}`}>
                      {item.title}
                    </p>
                    <span className="text-[11px] text-gray-400 inline-flex items-center gap-1 flex-shrink-0">
                      <Clock className="w-3 h-3" />
                      {new Date(item.created_at).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                    {item.message}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}
    </div>
  );
};

export default NotificationsPage;
