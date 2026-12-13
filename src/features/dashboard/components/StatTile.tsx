import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/core/components';
import { colors, spacing, typography } from '@/core/theme';

export function StatTile({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card style={styles.tile}>
      <View style={styles.icon}>{icon}</View>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={typography.caption}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, padding: spacing.md },
  icon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  value: { fontSize: 20, fontWeight: '800', color: colors.navy },
});
