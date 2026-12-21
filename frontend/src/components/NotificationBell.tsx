
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  type Notification,
} from "@/lib/notifications";

function formatNotificationDate(date: string) {
  return new Date(date).toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    try {
      const data = await getNotifications();
      setNotifications(data);
      setUnreadCount(data.filter((item) => !item.isRead).length);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load notifications.",
      );
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  async function handleOpen() {
    const nextOpen = !open;
    setOpen(nextOpen);

    if (nextOpen) {
        setLoading(true);

        try {
        await loadNotifications();
        } finally {
        setLoading(false);
        }
    }
    }

  async function handleMarkRead(id: string) {
    try {
      await markNotificationAsRead(id);
      await loadNotifications();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update notification.",
      );
    }
  }

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsAsRead();
      await loadNotifications();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update notifications.",
      );
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteNotification(id);
      await loadNotifications();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete notification.",
      );
    }
  }

  return (
    <div className="relative">
      <button
        onClick={handleOpen}
        aria-label="Notifications"
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-xl text-gray-600 transition hover:bg-indigo-50 hover:text-indigo-600"
      >
        🔔

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            aria-label="Close notifications"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />

          <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-4">
              <div>
                <h3 className="font-bold text-gray-900">
                  Notifications
                </h3>
                <p className="text-xs text-gray-500">
                  {unreadCount} unread
                </p>
              </div>

              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  Mark all as read
                </button>
              )}
            </div>

            <div className="max-h-[400px] overflow-y-auto">
              {loading ? (
                <p className="p-6 text-center text-sm text-gray-500">
                  Loading notifications...
                </p>
              ) : error ? (
                <p className="p-5 text-center text-sm text-red-500">
                  {error}
                </p>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="mb-2 text-3xl">🔔</div>
                  <p className="text-sm font-medium text-gray-700">
                    No notifications yet
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    You're all caught up!
                  </p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`border-b border-gray-50 p-4 transition hover:bg-gray-50 ${
                      notification.isRead ? "bg-white" : "bg-indigo-50/50"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-1 text-lg">
                        {notification.type === "TRIP_INVITATION"
                          ? "✉️"
                          : notification.type.includes("PROPOSAL")
                            ? "💡"
                            : notification.type === "INVITATION_ACCEPTED"
                              ? "🎉"
                              : "🔔"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-gray-900">
                            {notification.title}
                          </p>

                          {!notification.isRead && (
                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />
                          )}
                        </div>

                        <p className="mt-1 text-xs leading-5 text-gray-600">
                          {notification.message}
                        </p>

                        <p className="mt-2 text-[11px] text-gray-400">
                          {formatNotificationDate(notification.createdAt)}
                        </p>

                        <div className="mt-3 flex gap-3">
                          {!notification.isRead && (
                            <button
                              onClick={() =>
                                handleMarkRead(notification.id)
                              }
                              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                            >
                              Mark as read
                            </button>
                          )}

                          <button
                            onClick={() =>
                              handleDelete(notification.id)
                            }
                            className="text-xs font-semibold text-red-500 hover:text-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-gray-100 p-3 text-center">
              <button
                onClick={() => {
                  setOpen(false);
                  loadNotifications();
                }}
                className="text-xs font-medium text-gray-500 hover:text-indigo-600"
              >
                Refresh notifications
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
