import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, LogOut, ShieldAlert } from 'lucide-react-native';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Text, View } from 'react-native';
import { z } from 'zod';
import { Button, Card, Screen, SectionTitle } from '@/core/components';
import { FormInput } from '@/core/components/FormInput';
import { APP_NAME, CURRENCY_LABEL, MIN_PASSWORD_LENGTH } from '@/core/constants';
import { colors, spacing, typography } from '@/core/theme';
import { errorMessage } from '@/core/utils/errors';
import { useAuth } from '@/store/authStore';
import { useToast } from '@/store/toastStore';

const schema = z
  .object({
    current: z.string().min(1, 'Saisissez le mot de passe actuel.'),
    next: z.string().min(MIN_PASSWORD_LENGTH, `Au moins ${MIN_PASSWORD_LENGTH} caractères.`),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { path: ['confirm'], message: 'Les mots de passe ne correspondent pas.' });
type Values = z.infer<typeof schema>;

export default function SettingsScreen() {
  const { username, lock, changePassword } = useAuth();
  const toast = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit, reset } = useForm<Values>({
    resolver: zodResolver(schema) as never,
    defaultValues: { current: '', next: '', confirm: '' },
  });

  const onSubmit = handleSubmit(async (v) => {
    setBusy(true);
    try {
      await changePassword(v.current, v.next);
      toast('success', 'Mot de passe modifié.');
      reset();
    } catch (e) {
      toast('error', errorMessage(e));
    } finally {
      setBusy(false);
    }
  });

  return (
    <Screen title="Réglages" subtitle={`Connecté : ${username ?? ''}`}>
      <Card>
        <Text style={typography.caption}>Devise</Text>
        <Text style={typography.body}>{CURRENCY_LABEL} (XOF)</Text>
      </Card>

      <SectionTitle>Modifier le mot de passe</SectionTitle>
      <Card>
        <FormInput control={control} name="current" label="Mot de passe actuel" secureTextEntry autoCapitalize="none" />
        <FormInput control={control} name="next" label="Nouveau mot de passe" secureTextEntry autoCapitalize="none" />
        <FormInput control={control} name="confirm" label="Confirmer le nouveau mot de passe" secureTextEntry autoCapitalize="none" />
        <Button label="Mettre à jour" icon={<Lock color={colors.white} size={18} />} onPress={onSubmit} loading={busy} />
      </Card>

      <SectionTitle>Sécurité</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <ShieldAlert color={colors.warning} size={22} />
          <Text style={[typography.caption, { flex: 1 }]}>
            {APP_NAME} fonctionne entièrement hors ligne : le mot de passe protège l’accès à l’application, mais les données SQLite restent sur le téléphone, sans chiffrement de la base. Il n’y a pas de serveur et aucune récupération en cas d’oubli. Verrouillez l’application quand vous ne l’utilisez pas et protégez votre téléphone par un code.
          </Text>
        </View>
      </Card>

      <Button label="Verrouiller l’application" variant="secondary" icon={<LogOut color={colors.primary} size={18} />} onPress={lock} style={{ marginTop: spacing.xl }} />
    </Screen>
  );
}
