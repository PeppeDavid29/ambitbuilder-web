import { create } from "zustand";
import { api } from "../api/client";

export const useAuthStore = create((set, get) => ({
  user: null,
  loading: true,

  init: async () => {
    const token = localStorage.getItem("access_token");
    if (!token) { set({ loading: false }); return; }
    try {
      const { data } = await api.me();
      set({ user: data, loading: false });
    } catch {
      localStorage.clear();
      set({ user: null, loading: false });
    }
  },

  login: async (email, password) => {
    const { data } = await api.login(email, password);
    localStorage.setItem("access_token", data.access_token);
    localStorage.setItem("refresh_token", data.refresh_token);
    set({ user: data.user });
    return data.user;
  },

  logout: () => {
    localStorage.clear();
    set({ user: null });
  },

  isRole: (...roles) => {
    const user = get().user;
    return user && roles.includes(user.role);
  },
}));
