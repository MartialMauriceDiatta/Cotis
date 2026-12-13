import React from 'react';
import { Avatar, Badge, ListRow } from '@/core/components';
import type { MemberRow as Member } from '@/core/database/types';
import { fullName, initials } from '@/core/utils/format';

export function MemberRow({ m, onPress }: { m: Member; onPress: () => void }) {
  return (
    <ListRow
      onPress={onPress}
      left={<Avatar text={initials(m)} muted={m.status === 'inactive'} />}
      title={fullName(m)}
      subtitle={m.phone || 'Aucun téléphone'}
      right={m.status === 'inactive' ? <Badge label="Inactif" tone="muted" /> : undefined}
    />
  );
}
