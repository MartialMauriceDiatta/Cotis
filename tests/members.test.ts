import { createMember, getMember, listMembers, setMemberStatus, updateMember } from '@/features/members/services/memberService';
import { createTestDb } from './helpers';

describe('membres', () => {
  it('crée un membre', async () => {
    const db = await createTestDb();
    const m = await createMember(db, { firstName: ' Awa ', lastName: 'Diop', phone: '+221 77 000 00 00' });
    expect(m.first_name).toBe('Awa');
    expect(m.status).toBe('active');
    expect((await getMember(db, m.id))?.last_name).toBe('Diop');
  });

  it('refuse un prénom vide ou un téléphone invalide', async () => {
    const db = await createTestDb();
    await expect(createMember(db, { firstName: '', lastName: 'Diop' })).rejects.toThrow('prénom');
    await expect(createMember(db, { firstName: 'A', lastName: 'B', phone: 'abc' })).rejects.toThrow('téléphone');
  });

  it('modifie un membre', async () => {
    const db = await createTestDb();
    const m = await createMember(db, { firstName: 'Awa', lastName: 'Diop' });
    const u = await updateMember(db, m.id, { firstName: 'Aïssatou', lastName: 'Diop', note: 'Trésorière' });
    expect(u.first_name).toBe('Aïssatou');
    expect((await getMember(db, m.id))?.note).toBe('Trésorière');
  });

  it('refuse de modifier un membre inexistant', async () => {
    const db = await createTestDb();
    await expect(updateMember(db, 'nope', { firstName: 'A', lastName: 'B' })).rejects.toThrow('introuvable');
  });

  it('recherche, désactive et réactive', async () => {
    const db = await createTestDb();
    const a = await createMember(db, { firstName: 'Awa', lastName: 'Diop' });
    await createMember(db, { firstName: 'Moussa', lastName: 'Fall' });
    expect(await listMembers(db, { search: 'fall' })).toHaveLength(1);
    await setMemberStatus(db, a.id, 'inactive');
    expect(await listMembers(db, { status: 'active' })).toHaveLength(1);
    expect(await listMembers(db, { status: 'all' })).toHaveLength(2);
    await setMemberStatus(db, a.id, 'active');
    expect(await listMembers(db, { status: 'active' })).toHaveLength(2);
  });

  it('base vide', async () => {
    const db = await createTestDb();
    expect(await listMembers(db)).toEqual([]);
  });
});
