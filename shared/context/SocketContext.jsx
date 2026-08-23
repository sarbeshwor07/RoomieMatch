import React, { createContext, useContext, useEffect, useState } from "react";
import { AuthContext } from "./AuthContext";
import {
  apiGetThreads,
  apiSendMessage,
  apiGetOrCreateThread
} from "../services/api";

export const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { currentUser } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchThreads = async () => {
    if (!currentUser) {
      setMessages([]);
      setLoading(false);
      return;
    }
    try {
      const res = await apiGetThreads();
      setMessages(res.threads);
    } catch (err) {
      console.error("Failed to fetch messages/threads:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchThreads();
  }, [currentUser]);

  // Polling every 4 seconds to simulate socket-based real-time updates
  useEffect(() => {
    if (!currentUser) return;
    const interval = setInterval(() => {
      fetchThreads();
    }, 4000);
    return () => clearInterval(interval);
  }, [currentUser]);

  const sendMockMessage = async (threadId, senderId, text) => {
    try {
      await apiSendMessage(threadId, text);
      await fetchThreads();
    } catch (err) {
      console.error("Failed to send message:", err);
    }
  };

  const createNewThread = async (otherUserId, propertyId = null) => {
    if (!currentUser) return null;
    try {
      const res = await apiGetOrCreateThread(otherUserId, propertyId);
      await fetchThreads();
      return res.threadId;
    } catch (err) {
      console.error("Failed to get or create thread:", err);
      return null;
    }
  };

  return (
    <SocketContext.Provider value={{ messages, setMessages, sendMockMessage, createNewThread, loading, fetchThreads }}>
      {children}
    </SocketContext.Provider>
  );
};
