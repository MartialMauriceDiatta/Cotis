export interface CryptoProvider {
  /** Secret propre à l'appareil, conservé dans Expo SecureStore. */
  getPepper(): Promise<string>;
  randomHex(bytes: number): string;
}

export interface ManagerRow {
  id: string;
  username: string;
  password_hash: string;
  created_at: string;
}
