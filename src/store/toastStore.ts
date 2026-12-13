import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';

interface ToastState {
  id: number;
  type: ToastType;
  text: string;
  show: (type: ToastType, text: string) => void;
  hide: () => void;
}

export const useToast = create<ToastState>((set) => ({
  id: 0,
  type: 'info',
  text: '',
  show: (type, text) => set((s) => ({ id: s.id + 1, type, text })),
  hide: () => set({ text: '' }),
}));
