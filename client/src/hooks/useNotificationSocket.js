import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useAuth } from "@clerk/react";
import { io } from "socket.io-client";
import toast from "react-hot-toast";
import api from "../api/axios.js";
import {
  incrementUnread,
  setUnread,
} from "../features/notifications/notificationSlice.js";
import { notificationText } from "../utils/notificationText.js";

// Loads the unread count, then listens for live notifications
const useNotificationSocket = (enabled) => {
  const dispatch = useDispatch();
  const { getToken } = useAuth();

  useEffect(() => {
    if (!enabled) return;
    let socket;
    let cancelled = false;

    const start = async () => {
      try {
        const token = await getToken();
        if (!token || cancelled) return;

        const { data } = await api.get("/api/notification", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (data.success) dispatch(setUnread(data.unread));

        socket = io(import.meta.env.VITE_BASEURL, { auth: { token } });
        socket.on("notification", (item) => {
          dispatch(incrementUnread());
          toast(
            `${item.actor?.full_name || "Someone"} ${notificationText[item.type] || ""}`,
          );
        });
      } catch (error) {
        console.error("Notifications error:", error.message);
      }
    };
    start();

    // Safety net: if the live connection is not available, refresh the unread counter every 20 seconds
    const fallback = setInterval(async () => {
      if (socket?.connected) return;
      try {
        const { data } = await api.get("/api/notification", {
          headers: { Authorization: `Bearer ${await getToken()}` },
        });
        if (data.success) dispatch(setUnread(data.unread));
      } catch {
        // ignore: the next tick will try again
      }
    }, 20000);

    return () => {
      cancelled = true;
      clearInterval(fallback);
      socket?.disconnect();
    };
  }, [enabled, getToken, dispatch]);
};

export default useNotificationSocket;
