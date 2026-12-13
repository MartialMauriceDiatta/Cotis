import { create } from 'zustand';
import { getDb } from '@/core/database/expoDb';
import { errorMessage } from '@/core/utils/errors';
import * as auth from '@/features/auth/services/authService';
import { expoCryptoProvider } from '@/features/auth/services/cryptoProvider';

export type AuthStatus = 'loading' | 'setup' | 'login' | 'unlocked' | 'error';

const MAX_ATTEMPTS = 5;
const LOCK_MS = 30_000;

interface AuthState {
  status: AuthStatus;
  username: string | null;
  failedAttempts: number;
  lockedUntil: number;
  initError: string | null;
  init: () => Promise<void>;
  setup: (username: string, password: string) => Promise<void>;
  signIn: (username: string, password: string) => Promise<void>;
  lock: () => void;
  changePassword: (current: string, next: string) => Promise<void>;
}

export const useAuth = create<AuthState>((set, get) => ({
  status: 'loading',
  username: null,
  failedAttempts: 0,
  lockedUntil: 0,
  initError: null,

  async init() {
    try {
      const db = await getDb();
      set({ status: (await auth.isInitialized(db)) ? 'login' : 'setup', initError: null });
    } catch (e) {
      set({ status: 'error', initError: errorMessage(e) });
    }
  },

  async setup(username, password) {
    const db = await getDb();
    const m = await auth.setupManager(db, expoCryptoProvider, username, password);
    set({ status: 'unlocked', username: m.username });
  },

  async signIn(username, password) {
    const { lockedUntil, failedAttempts } = get();
    const now = Date.now();
    if (now < lockedUntil) {
      throw new Error(`Trop de tentatives. Réessayez dans ${Math.ceil((lockedUntil - now) / 1000)} secondes.`);
    }
    try {
      const db = await getDb();
      const m = await auth.login(db, expoCryptoProvider, username, password);
      set({ status: 'unlocked', username: m.username, failedAttempts: 0, lockedUntil: 0 });
    } catch (e) {
      const n = failedAttempts + 1;
      set(n >= MAX_ATTEMPTS ? { failedAttempts: 0, lockedUntil: now + LOCK_MS } : { failedAttempts: n });
      throw e;
    }
  },

  lock() {
    if (get().status === 'unlocked') set({ status: 'login' });
  },

  async changePassword(current, next) {
    const db = await getDb();
    await auth.changePassword(db, expoCryptoProvider, current, next);
  },
}));
