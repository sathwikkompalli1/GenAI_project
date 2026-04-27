/**
 * ConfigPilot AI — Zustand Global State Store
 */

import { create } from 'zustand';

const useAppStore = create((set) => ({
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

  // Reset
  resetState: () => set({
    activeDocId: null,
    activeSessionId: null,
    chatMode: 'standard',
    deviceFilter: null,
  }),
}));

export default useAppStore;
