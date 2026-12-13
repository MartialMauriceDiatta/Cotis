import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme';
import { currentMonth, isValidDate, monthRange, type Period } from '../utils/dates';
import { MonthSwitcher, TextField } from './index';

export type PeriodMode = 'month' | 'range' | 'all';

export interface PeriodValue {
  mode: PeriodMode;
  month: string;
  start: string;
  end: string;
}

export const defaultPeriodValue = (mode: PeriodMode = 'month'): PeriodValue => ({
  mode,
  month: currentMonth(),
  start: '',
  end: '',
});

/** Retourne la période (undefined = toutes) ou un message d'erreur. */
export function resolvePeriod(v: PeriodValue): { period?: Period; error?: string } {
  if (v.mode === 'all') return {};
  if (v.mode === 'month') return { period: monthRange(v.month) };
  if (!v.start && !v.end) return { error: 'Saisissez une date de début et une date de fin.' };
  if (!isValidDate(v.start) || !isValidDate(v.end)) return { error: 'Dates attendues au format AAAA-MM-JJ.' };
  if (v.start > v.end) return { error: 'La date de début doit précéder la date de fin.' };
  return { period: { start: v.start, end: v.end } };
}

const MODES: { key: PeriodMode; label: string }[] = [
  { key: 'month', label: 'Mois' },
  { key: 'range', label: 'Période' },
  { key: 'all', label: 'Tout' },
];

export function PeriodFilter({
  value,
  onChange,
  modes = ['month', 'range', 'all'],
}: {
  value: PeriodValue;
  onChange: (v: PeriodValue) => void;
  modes?: PeriodMode[];
}) {
  const error = value.mode === 'range' && (value.start || value.end) ? resolvePeriod(value).error : undefined;
  return (
    <View>
      <View style={styles.chips}>
        {MODES.filter((m) => modes.includes(m.key)).map((m) => (
          <Pressable key={m.key} onPress={() => onChange({ ...value, mode: m.key })} style={[styles.chip, value.mode === m.key && styles.chipOn]}>
            <Text style={{ color: value.mode === m.key ? colors.white : colors.navy, fontWeight: '600' }}>{m.label}</Text>
          </Pressable>
        ))}
      </View>
      {value.mode === 'month' ? <MonthSwitcher month={value.month} onChange={(month) => onChange({ ...value, month })} /> : null}
      {value.mode === 'range' ? (
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <TextField label="Du" value={value.start} onChangeText={(start) => onChange({ ...value, start })} placeholder="AAAA-MM-JJ" keyboardType="numbers-and-punctuation" />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="Au" value={value.end} onChangeText={(end) => onChange({ ...value, end })} placeholder="AAAA-MM-JJ" keyboardType="numbers-and-punctuation" error={error} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  chip: { paddingHorizontal: spacing.lg, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
});
