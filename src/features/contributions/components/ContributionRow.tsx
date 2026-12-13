import React from 'react';
import { Text } from 'react-native';
import { Avatar, Badge, ListRow } from '@/core/components';
import { colors } from '@/core/theme';
import type { ContributionWithMember } from '@/core/database/types';
import { formatDateFr } from '@/core/utils/dates';
import { formatMoney, fullName, initials } from '@/core/utils/format';

export function ContributionRow({ c, onPress, hideName }: { c: ContributionWithMember; onPress?: () => void; hideName?: boolean }) {
  const cancelled = c.status === 'cancelled';
  return (
    <ListRow
      onPress={onPress}
      left={<Avatar text={initials(c)} muted={cancelled} />}
      title={hideName ? formatDateFr(c.payment_date) : fullName(c)}
      subtitle={hideName ? c.reference : `${formatDateFr(c.payment_date)} · ${c.reference}`}
      right={
        cancelled ? (
          <Badge label="Annulé" tone="danger" />
        ) : (
          <Text style={{ fontWeight: '700', color: colors.primary }}>{formatMoney(c.amount)}</Text>
        )
      }
    />
  );
}
