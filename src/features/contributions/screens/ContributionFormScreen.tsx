import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';
import { z } from 'zod';
import { Avatar, Button, ConfirmDialog, EmptyState, Loading, Screen, TextField } from '@/core/components';
import { FormInput } from '@/core/components/FormInput';
import { getDb } from '@/core/database/expoDb';
import { colors, radius, spacing } from '@/core/theme';
import { isValidDate, today } from '@/core/utils/dates';
import { errorMessage } from '@/core/utils/errors';
import { formatMoney, fullName, initials, parseAmount } from '@/core/utils/format';
import { listMembers } from '@/features/members/services/memberService';
import { useQuery } from '@/hooks/useQuery';
import { useToast } from '@/store/toastStore';
import { addContribution } from '../services/contributionService';

const formSchema = z.object({
  memberId: z.string().min(1, 'Sélectionnez un membre.'),
  amount: z
    .string()
    .refine((v) => !Number.isNaN(parseAmount(v)), 'Saisissez un montant en chiffres.')
    .refine((v) => parseAmount(v) > 0, 'Le montant doit être strictement positif.'),
  paymentDate: z.string().refine(isValidDate, 'Date invalide (AAAA-MM-JJ).').refine((v) => v <= today(), 'La date ne peut pas être dans le futur.'),
  note: z.string().max(500).optional(),
});
type FormValues = z.infer<typeof formSchema>;

export default function ContributionFormScreen() {
  const params = useLocalSearchParams<{ memberId?: string }>();
  const router = useRouter();
  const toast = useToast((s) => s.show);
  const [pending, setPending] = useState<FormValues | null>(null);
  const [busy, setBusy] = useState(false);
  const members = useQuery((db) => listMembers(db, { status: 'active' }), []);

  const { control, handleSubmit } = useForm<FormValues>({
    resolver: zodResolver(formSchema) as never,
    defaultValues: { memberId: params.memberId ?? '', amount: '', paymentDate: today(), note: '' },
  });

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      const c = await addContribution(await getDb(), {
        memberId: pending.memberId,
        amount: parseAmount(pending.amount),
        paymentDate: pending.paymentDate,
        note: pending.note,
      });
      toast('success', `Versement enregistré · ${c.reference}`);
      setPending(null);
      router.back();
    } catch (e) {
      setPending(null);
      toast('error', errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const memberOf = (id: string) => members.data?.find((m) => m.id === id);

  return (
    <Screen title="Nouveau versement" back>
      {members.loading && !members.data ? (
        <Loading />
      ) : members.data && members.data.length === 0 ? (
        <EmptyState title="Aucun membre actif" message="Ajoutez d’abord un membre pour enregistrer un versement." action={<Button label="Ajouter un membre" onPress={() => router.replace('/members/form')} />} />
      ) : (
        <>
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.navy, marginBottom: 6 }}>Membre</Text>
          <Controller
            control={control}
            name="memberId"
            render={({ field, fieldState }) => (
              <View style={{ marginBottom: spacing.lg }}>
                {members.data?.map((m) => {
                  const on = field.value === m.id;
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => field.onChange(m.id)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: spacing.md,
                        padding: spacing.md,
                        marginBottom: spacing.sm,
                        borderRadius: radius.md,
                        backgroundColor: on ? colors.primarySoft : colors.card,
                        borderWidth: 1.5,
                        borderColor: on ? colors.primary : colors.border,
                      }}
                    >
                      <Avatar text={initials(m)} size={36} />
                      <Text style={{ flex: 1, fontWeight: '600', color: colors.text }}>{fullName(m)}</Text>
                      {on ? <Check color={colors.primary} size={20} /> : null}
                    </Pressable>
                  );
                })}
                {fieldState.error ? <Text style={{ color: colors.danger, fontSize: 12 }}>{fieldState.error.message}</Text> : null}
              </View>
            )}
          />
          <FormInput control={control} name="amount" label="Montant (FCFA)" keyboardType="number-pad" placeholder="Ex. 5000" />
          <Controller
            control={control}
            name="paymentDate"
            render={({ field, fieldState }) => (
              <View>
                <TextField label="Date du versement" value={field.value} onChangeText={field.onChange} error={fieldState.error?.message} hint="Format AAAA-MM-JJ" keyboardType="numbers-and-punctuation" />
                <Button label="Aujourd’hui" variant="secondary" onPress={() => field.onChange(today())} style={{ marginTop: -spacing.sm, marginBottom: spacing.lg, minHeight: 40 }} />
              </View>
            )}
          />
          <FormInput control={control} name="note" label="Observation (facultatif)" multiline />
          <Button label="Valider le versement" onPress={handleSubmit((v) => setPending(v))} />
        </>
      )}
      <ConfirmDialog
        visible={!!pending}
        title="Confirmer le versement"
        message={pending ? `${formatMoney(parseAmount(pending.amount))} de ${memberOf(pending.memberId) ? fullName(memberOf(pending.memberId)!) : 'ce membre'}, le ${pending.paymentDate}.` : undefined}
        confirmLabel="Confirmer"
        loading={busy}
        onConfirm={() => void confirm()}
        onCancel={() => setPending(null)}
      />
    </Screen>
  );
}
