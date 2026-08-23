/**
 * NotificationContext.jsx
 * Fetches notifications from the real backend. Polls every 15 seconds
 * so new application/message/verification notifications appear without
 * requiring a page reload.
 */
import React, { createContext, useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "./AuthContext";
import {
  apiGetNotifications,
  apiMarkNotificationRead,
  apiMarkAllNotificationsRead,
  apiDeleteNotification
} from "../services/api";

export const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const { currentUser } = useContext(AuthContext);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!currentUser) { setNotifications([]); return; }
    try {
      const data = await apiGetNotifications();
      setNotifications(data.notifications || []);
    } catch {
      // Silent fail — don't break the UI if the server is unavailable
    }
  }, [currentUser]);

  // Fetch on login / user change
  useEffect(() => {
    setLoading(true);
    fetchNotifications().finally(() => setLoading(false));
  }, [fetchNotifications]);

  // Poll every 15 seconds for new notifications
  useEffect(() => {
    if (!currentUser) return;
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, [currentUser, fetchNotifications]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markAsRead = async (notifId) => {
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, is_read: 1 } : n))
    );
    try {
      await apiMarkNotificationRead(notifId);
    } catch {
      fetchNotifications(); // rollback by re-fetching
    }
  };

  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    try {
      await apiMarkAllNotificationsRead();
    } catch {
      fetchNotifications();
    }
  };

  const deleteNotification = async (notifId) => {
    setNotifications((prev) => prev.filter((n) => n.id !== notifId));
    try {
      await apiDeleteNotification(notifId);
    } catch {
      fetchNotifications();
    }
  };

  // Normalise DB row fields to the shape components expect
  const normalisedNotifications = notifications.map((n) => ({
    id:          n.id,
    userId:      n.user_id,
    title:       n.title,
    message:     n.message,
    type:        n.type,
    referenceId: n.reference_id,
    isRead:      Boolean(n.is_read),
    createdAt:   n.created_at
  }));

  const userNotifications = normalisedNotifications; // already filtered to current user by API

  return (
    <NotificationContext.Provider
      value={{
        notifications: normalisedNotifications,
        userNotifications,
        unreadCount,
        loading,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        fetchNotifications
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
