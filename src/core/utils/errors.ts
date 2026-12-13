export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorMessage(e: unknown): string {
  if (e instanceof AppError) return e.message;
  if (e instanceof Error) return `Une erreur est survenue : ${e.message}`;
  return 'Une erreur inconnue est survenue.';
}
