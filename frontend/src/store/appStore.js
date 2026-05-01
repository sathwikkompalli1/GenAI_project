/**
 * ConfigPilot AI — Zustand Global State Store
 * Persists chat state across page navigation.
 */

import { create } from 'zustand';

const useAppStore = create((set, get) => ({
  // Active document
  activeDocId: null,
  setActiveDocId: (id) => set({ activeDocId: id }),

  // Active session
  activeSessionId: null,
  setActiveSessionId: (id) => set({ activeSessionId: id }),

  // Chat mode
  chatMode: 'standard',
  setChatMode: (mode) => set({ chatMode: mode }),

  // Device filter
  deviceFilter: null,
  setDeviceFilter: (filter) => set({ deviceFilter: filter }),

  // Sidebar
  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  // ── Chat messages (persisted across navigation) ──
  messages: [],
  setMessages: (msgs) => set({ messages: typeof msgs === 'function' ? msgs(get().messages) : msgs }),
  clearMessages: () => set({ messages: [] }),

  // Reset
  resetState: () => set({
    activeDocId: null,
    activeSessionId: null,
    chatMode: 'standard',
    deviceFilter: null,
    messages: [],
  }),
}));

export default useAppStore;
