import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { Button } from '@/core/components';
import { FormInput } from '@/core/components/FormInput';
import { APP_NAME, MIN_PASSWORD_LENGTH } from '@/core/constants';
import { colors, radius, spacing } from '@/core/theme';
import { errorMessage } from '@/core/utils/errors';
import { useAuth } from '@/store/authStore';
import { useToast } from '@/store/toastStore';

const loginSchema = z.object({
  username: z.string().trim().min(3, "L'identifiant doit contenir au moins 3 caractères."),
  password: z.string().min(1, 'Saisissez votre mot de passe.'),
});

const setupSchema = z
  .object({
    username: z.string().trim().min(3, "L'identifiant doit contenir au moins 3 caractères."),
    password: z.string().min(MIN_PASSWORD_LENGTH, `Au moins ${MIN_PASSWORD_LENGTH} caractères.`),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Les mots de passe ne correspondent pas.' });

type FormValues = { username: string; password: string; confirm?: string };

export default function LoginScreen() {
  const status = useAuth((s) => s.status);
  const { setup, signIn } = useAuth();
  const toast = useToast((s) => s.show);
  const isSetup = status === 'setup';
  const [busy, setBusy] = useState(false);

  const { control, handleSubmit } = useForm<FormValues>({
    resolver: zodResolver(isSetup ? setupSchema : loginSchema) as never,
    defaultValues: { username: '', password: '', confirm: '' },
  });

  const onSubmit = handleSubmit(async (v) => {
    setBusy(true);
    try {
      if (isSetup) await setup(v.username, v.password);
      else await signIn(v.username, v.password);
    } catch (e) {
      toast('error', errorMessage(e));
    } finally {
      setBusy(false);
    }
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.navy }}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.logo}>{isSetup ? <ShieldCheck color={colors.white} size={34} /> : <Lock color={colors.white} size={34} />}</View>
            <Text style={styles.brand}>{APP_NAME}</Text>
            <Text style={styles.tagline}>
              {isSetup ? 'Créez votre compte responsable pour protéger vos cotisations.' : 'Connectez-vous pour gérer vos cotisations.'}
            </Text>
            <View style={styles.panel}>
              <Text style={styles.panelTitle}>{isSetup ? 'Première configuration' : 'Connexion'}</Text>
              <FormInput control={control} name="username" label="Identifiant" autoCapitalize="none" autoCorrect={false} />
              <FormInput control={control} name="password" label="Mot de passe" secureTextEntry autoCapitalize="none" />
              {isSetup ? (
                <FormInput control={control} name="confirm" label="Confirmer le mot de passe" secureTextEntry autoCapitalize="none" />
              ) : null}
              <Button label={isSetup ? 'Créer mon compte' : 'Se connecter'} onPress={onSubmit} loading={busy} />
              <Text style={styles.note}>
                Vos données restent sur ce téléphone. Il n’existe aucun serveur : en cas d’oubli du mot de passe, il n’y a pas de récupération possible.
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  logo: { width: 68, height: 68, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  brand: { color: colors.white, fontSize: 32, fontWeight: '800', textAlign: 'center', marginTop: spacing.lg },
  tagline: { color: '#B8C7D3', textAlign: 'center', marginTop: spacing.sm, marginBottom: spacing.xl, fontSize: 15 },
  panel: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.xl },
  panelTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: spacing.lg },
  note: { color: colors.textSecondary, fontSize: 12, marginTop: spacing.lg, textAlign: 'center' },
});
