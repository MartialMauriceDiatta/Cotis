import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import type { CryptoProvider } from '../types';

const PEPPER_KEY = 'cotispro.pepper';

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export const expoCryptoProvider: CryptoProvider = {
  randomHex: (n) => toHex(Crypto.getRandomBytes(n)),
  async getPepper() {
    let pepper = await SecureStore.getItemAsync(PEPPER_KEY);
    if (!pepper) {
      pepper = toHex(Crypto.getRandomBytes(32));
      await SecureStore.setItemAsync(PEPPER_KEY, pepper);
    }
    return pepper;
  },
};
