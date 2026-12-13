import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Screen } from '@/core/components';
import { FormInput } from '@/core/components/FormInput';
import { getDb } from '@/core/database/expoDb';
import { errorMessage } from '@/core/utils/errors';
import { useToast } from '@/store/toastStore';
import { memberSchema, createMember, getMember, updateMember } from '../services/memberService';
import type { MemberInput } from '../types';

export default function MemberFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const toast = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit, reset } = useForm<MemberInput>({
    resolver: zodResolver(memberSchema) as never,
    defaultValues: { firstName: '', lastName: '', phone: '', note: '' },
  });

  useEffect(() => {
    if (!id) return;
    (async () => {
      const m = await getMember(await getDb(), id);
      if (m) reset({ firstName: m.first_name, lastName: m.last_name, phone: m.phone ?? '', note: m.note ?? '', registeredAt: m.registered_at });
    })().catch((e) => toast('error', errorMessage(e)));
  }, [id, reset, toast]);

  const onSubmit = handleSubmit(async (v) => {
    setBusy(true);
    try {
      const db = await getDb();
      if (id) {
        await updateMember(db, id, v);
        toast('success', 'Membre modifié.');
      } else {
        await createMember(db, v);
        toast('success', 'Membre ajouté.');
      }
      router.back();
    } catch (e) {
      toast('error', errorMessage(e));
    } finally {
      setBusy(false);
    }
  });

  return (
    <Screen title={id ? 'Modifier le membre' : 'Nouveau membre'} back>
      <FormInput control={control} name="firstName" label="Prénom" autoCapitalize="words" />
      <FormInput control={control} name="lastName" label="Nom" autoCapitalize="words" />
      <FormInput control={control} name="phone" label="Téléphone (facultatif)" keyboardType="phone-pad" />
      {id ? <FormInput control={control} name="registeredAt" label="Date d’inscription" hint="Format AAAA-MM-JJ" /> : null}
      <FormInput control={control} name="note" label="Observation (facultatif)" multiline />
      <Button label={id ? 'Enregistrer les modifications' : 'Ajouter le membre'} onPress={onSubmit} loading={busy} />
    </Screen>
  );
}
