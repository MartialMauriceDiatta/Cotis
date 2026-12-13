const ALPHABET = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function randomChars(n: number): string {
  let out = '';
  for (let i = 0; i < n; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return out;
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${randomChars(6)}`.toLowerCase();
}

export function newReference(paymentDate: string): string {
  return `COT-${paymentDate.replace(/-/g, '')}-${randomChars(5)}`;
}
