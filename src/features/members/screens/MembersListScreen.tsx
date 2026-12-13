import { useRouter } from 'expo-router';
import { Plus, Search } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, EmptyState, ErrorState, Loading, Screen } from '@/core/components';
import { colors, radius, spacing } from '@/core/theme';
import { useQuery } from '@/hooks/useQuery';
import { MemberRow } from '../components/MemberRow';
import { listMembers } from '../services/memberService';

type Filter = 'active' | 'inactive' | 'all';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'active', label: 'Actifs' },
  { key: 'inactive', label: 'Inactifs' },
  { key: 'all', label: 'Tous' },
];

export default function MembersListScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('active');
  const { data, loading, error, reload } = useQuery((db) => listMembers(db, { search, status: filter }), [search, filter]);

  return (
    <Screen
      title="Membres"
      right={
        <Pressable style={styles.add} onPress={() => router.push('/members/form')} accessibilityLabel="Ajouter un membre">
          <Plus color={colors.white} size={22} />
        </Pressable>
      }
    >
      <View style={styles.search}>
        <Search color={colors.textSecondary} size={18} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher un nom ou un téléphone"
          placeholderTextColor={colors.textSecondary}
          style={{ flex: 1, fontSize: 15, color: colors.text }}
        />
      </View>
      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <Pressable key={f.key} onPress={() => setFilter(f.key)} style={[styles.chip, filter === f.key && styles.chipOn]}>
            <Text style={{ color: filter === f.key ? colors.white : colors.navy, fontWeight: '600' }}>{f.label}</Text>
          </Pressable>
        ))}
      </View>
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data && data.length === 0 ? (
        <EmptyState
          title={search ? 'Aucun résultat' : 'Aucun membre'}
          message={search ? 'Aucun membre ne correspond à votre recherche.' : 'Ajoutez les personnes qui participent à la cotisation.'}
          action={!search ? <Button label="Ajouter un membre" onPress={() => router.push('/members/form')} /> : undefined}
        />
      ) : (
        data?.map((m) => <MemberRow key={m.id} m={m} onPress={() => router.push(`/members/${m.id}`)} />)
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  add: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: spacing.lg, height: 48, borderWidth: 1.5, borderColor: colors.border },
  chips: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.lg },
  chip: { paddingHorizontal: spacing.lg, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
});
