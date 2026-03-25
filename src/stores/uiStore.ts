import { create } from 'zustand';

type RightPanel = 'properties' | 'styles' | 'data';

interface UIState {
  zoom: number;
  rightPanel: RightPanel;
  showGrid: boolean;

  setZoom: (zoom: number) => void;
  setRightPanel: (panel: RightPanel) => void;
  toggleGrid: () => void;
}

export const useUIStore = create<UIState>()((set) => ({
  zoom: 1,
  rightPanel: 'properties',
  showGrid: false,

  setZoom: (zoom) => set({ zoom: Math.max(0.25, Math.min(2, zoom)) }),
  setRightPanel: (panel) => set({ rightPanel: panel }),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
}));
