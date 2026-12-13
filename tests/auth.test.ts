import { changePassword, isInitialized, login, setupManager } from '@/features/auth/services/authService';
import { createTestDb, testCrypto } from './helpers';

describe('authentification', () => {
  it('initialise le compte et ne stocke pas le mot de passe en clair', async () => {
    const db = await createTestDb();
    expect(await isInitialized(db)).toBe(false);
    const m = await setupManager(db, testCrypto, 'chef', 'secret123');
    expect(m.password_hash).not.toContain('secret123');
    expect(await isInitialized(db)).toBe(true);
    await expect(setupManager(db, testCrypto, 'autre', 'secret123')).rejects.toThrow('existe déjà');
  });

  it('connecte avec les bons identifiants et refuse les mauvais', async () => {
    const db = await createTestDb();
    await setupManager(db, testCrypto, 'chef', 'secret123');
    await expect(login(db, testCrypto, 'Chef', 'secret123')).resolves.toBeTruthy();
    await expect(login(db, testCrypto, 'chef', 'mauvais')).rejects.toThrow('incorrect');
    await expect(login(db, testCrypto, 'autre', 'secret123')).rejects.toThrow('incorrect');
  });

  it('modifie le mot de passe', async () => {
    const db = await createTestDb();
    await setupManager(db, testCrypto, 'chef', 'secret123');
    await expect(changePassword(db, testCrypto, 'faux', 'nouveau123')).rejects.toThrow('actuel');
    await expect(changePassword(db, testCrypto, 'secret123', '123')).rejects.toThrow('au moins');
    await changePassword(db, testCrypto, 'secret123', 'nouveau123');
    await expect(login(db, testCrypto, 'chef', 'secret123')).rejects.toThrow();
    await expect(login(db, testCrypto, 'chef', 'nouveau123')).resolves.toBeTruthy();
  });

  it('refuse des identifiants trop courts', async () => {
    const db = await createTestDb();
    await expect(setupManager(db, testCrypto, 'ab', 'secret123')).rejects.toThrow('identifiant');
  });
});
