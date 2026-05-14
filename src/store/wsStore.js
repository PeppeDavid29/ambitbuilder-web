import { create } from "zustand";

const WS_URL = import.meta.env.VITE_WS_URL ?? "ws://localhost:8000";

export const useWSStore = create((set, get) => ({
  socket: null,
  connected: false,
  notifications: [],

  connect: (token) => {
    if (get().socket) return;

    const url = `${WS_URL}/api/notifications/ws${token ? `?token=${token}` : ""}`;
    const ws = new WebSocket(url);

    ws.onopen = () => {
      set({ connected: true });
      const ping = setInterval(() => {
        if (ws.readyState === 1) ws.send("ping");
      }, 25000);
      ws._ping = ping;
    };

    ws.onmessage = (e) => {
      if (e.data === "pong") return;
      try {
        const msg = JSON.parse(e.data);
        // Show browser toast-style alert
        if (msg.event && msg.data) {
          set((s) => ({ notifications: [msg, ...s.notifications].slice(0, 50) }));
        }
      } catch {}
    };

    ws.onclose = () => {
      clearInterval(ws._ping);
      set({ connected: false, socket: null });
      // Reconnect after 5s
      setTimeout(() => {
        const t = localStorage.getItem("access_token");
        if (t) get().connect(t);
      }, 5000);
    };

    ws.onerror = () => ws.close();
    set({ socket: ws });
  },

  disconnect: () => {
    const ws = get().socket;
    if (ws) { clearInterval(ws._ping); ws.close(); }
    set({ socket: null, connected: false, notifications: [] });
  },
}));
