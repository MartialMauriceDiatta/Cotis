import { useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useToast } from '@/store/toastStore';
import { monthLabel, shiftMonth } from '../utils/dates';
import { colors, radius, shadow, spacing, typography } from '../theme';

/* ---------- Écran ---------- */
interface ScreenProps {
  title?: string;
  subtitle?: string;
  back?: boolean;
  right?: React.ReactNode;
  scroll?: boolean;
  children: React.ReactNode;
}

export function Screen({ title, subtitle, back, right, scroll = true, children }: ScreenProps) {
  const router = useRouter();
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={styles.scrollContent}>{children}</View>
  );
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {title ? (
        <View style={styles.header}>
          {back ? (
            <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10} accessibilityLabel="Retour">
              <ChevronLeft color={colors.navy} size={24} />
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={typography.title} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? <Text style={typography.caption}>{subtitle}</Text> : null}
          </View>
          {right}
        </View>
      ) : null}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {body}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ---------- Carte ---------- */
export function Card({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void }) {
  const content = <View style={[styles.card, style]}>{children}</View>;
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      {content}
    </Pressable>
  ) : (
    content
  );
}

/* ---------- Bouton ---------- */
interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
}

export function Button({ label, onPress, variant = 'primary', loading, disabled, icon, style }: ButtonProps) {
  const bg = { primary: colors.primary, secondary: colors.primarySoft, danger: colors.danger, ghost: 'transparent' }[variant];
  const fg = { primary: colors.white, secondary: colors.primary, danger: colors.white, ghost: colors.primary }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon}
      <Text style={[styles.buttonLabel, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/* ---------- Champs ---------- */
interface FieldProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
}

export function TextField({ label, error, hint, style, ...rest }: FieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ marginBottom: spacing.lg }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.textSecondary}
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          focused && { borderColor: colors.primary },
          !!error && { borderColor: colors.danger },
          rest.multiline && { minHeight: 80, textAlignVertical: 'top' },
          style,
        ]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

/* ---------- Divers ---------- */
export function SectionTitle({ children, action }: { children: string; action?: React.ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={typography.heading}>{children}</Text>
      {action}
    </View>
  );
}

export function Avatar({ text, size = 44, muted }: { text: string; size?: number; muted?: boolean }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: muted ? colors.border : colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: muted ? colors.textSecondary : colors.primary, fontWeight: '700', fontSize: size * 0.36 }}>{text}</Text>
    </View>
  );
}

export function Badge({ label, tone = 'success' }: { label: string; tone?: 'success' | 'danger' | 'muted' }) {
  const map = {
    success: [colors.primarySoft, colors.primary],
    danger: [colors.dangerSoft, colors.danger],
    muted: [colors.border, colors.textSecondary],
  } as const;
  return (
    <View style={{ backgroundColor: map[tone][0], paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill }}>
      <Text style={{ color: map[tone][1], fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Inbox color={colors.primary} size={30} />
      </View>
      <Text style={[typography.heading, { marginTop: spacing.lg }]}>{title}</Text>
      <Text style={[typography.caption, { textAlign: 'center', marginTop: 6, maxWidth: 280 }]}>{message}</Text>
      {action ? <View style={{ marginTop: spacing.lg }}>{action}</View> : null}
    </View>
  );
}

export function Loading({ label = 'Chargement…' }: { label?: string }) {
  return (
    <View style={styles.empty}>
      <ActivityIndicator color={colors.primary} size="large" />
      <Text style={[typography.caption, { marginTop: spacing.md }]}>{label}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.empty}>
      <Text style={[typography.heading, { color: colors.danger }]}>Une erreur est survenue</Text>
      <Text style={[typography.caption, { textAlign: 'center', marginVertical: spacing.md }]}>{message}</Text>
      {onRetry ? <Button label="Réessayer" onPress={onRetry} variant="secondary" /> : null}
    </View>
  );
}

/* ---------- Sélecteur de mois ---------- */
export function MonthSwitcher({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <View style={styles.monthSwitcher}>
      <Pressable onPress={() => onChange(shiftMonth(month, -1))} hitSlop={10} accessibilityLabel="Mois précédent">
        <ChevronLeft color={colors.navy} size={22} />
      </Pressable>
      <Text style={{ fontWeight: '700', color: colors.navy, minWidth: 130, textAlign: 'center' }}>{monthLabel(month)}</Text>
      <Pressable onPress={() => onChange(shiftMonth(month, 1))} hitSlop={10} accessibilityLabel="Mois suivant">
        <ChevronRight color={colors.navy} size={22} />
      </Pressable>
    </View>
  );
}

/* ---------- Ligne de liste ---------- */
export function ListRow({
  left,
  title,
  subtitle,
  right,
  onPress,
}: {
  left?: React.ReactNode;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
}) {
  return (
    <Card onPress={onPress} style={{ marginBottom: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      {left}
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '600', color: colors.text, fontSize: 15 }} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? <Text style={typography.caption} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {right}
    </Card>
  );
}

/* ---------- Graphique en barres ---------- */
export function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const [anim] = useState(() => new Animated.Value(0));
  const sig = data.map((d) => d.value).join(',');
  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 450, useNativeDriver: false }).start();
  }, [sig, anim]);
  return (
    <View style={styles.chart}>
      {data.map((d, i) => {
        const h = anim.interpolate({ inputRange: [0, 1], outputRange: [0, Math.max(d.value > 0 ? 6 : 2, (d.value / max) * 110)] });
        const last = i === data.length - 1;
        return (
          <View key={d.label + i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
            <Animated.View
              style={{ height: h, width: 22, borderRadius: 6, backgroundColor: last ? colors.primary : '#9CC8BC' }}
            />
            <Text style={[typography.caption, { marginTop: 6, fontSize: 11 }]}>{d.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

/* ---------- Confirmation (avec saisie facultative d'un motif) ---------- */
interface ConfirmProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  danger?: boolean;
  reasonLabel?: string;
  loading?: boolean;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

export function ConfirmDialog(props: ConfirmProps) {
  return (
    <Modal transparent visible={props.visible} animationType="fade" onRequestClose={props.onCancel}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ConfirmBody {...props} />
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ConfirmBody({ title, message, confirmLabel, danger, reasonLabel, loading, onConfirm, onCancel }: ConfirmProps) {
  // Le contenu d'un Modal est démonté à la fermeture : la saisie repart donc vide à chaque ouverture.
  const [reason, setReason] = useState('');
  const needsReason = !!reasonLabel;
  return (
    <View style={styles.dialog}>
      <Text style={typography.heading}>{title}</Text>
      {message ? <Text style={[typography.body, { marginTop: spacing.sm, color: colors.textSecondary }]}>{message}</Text> : null}
      {needsReason ? (
        <View style={{ marginTop: spacing.lg }}>
          <TextField label={reasonLabel!} value={reason} onChangeText={setReason} multiline />
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg }}>
        <Button label="Retour" variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
        <Button
          label={confirmLabel}
          variant={danger ? 'danger' : 'primary'}
          loading={loading}
          disabled={needsReason && reason.trim().length < 3}
          onPress={() => onConfirm(reason)}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

/* ---------- Toast global ---------- */
export function ToastHost() {
  const { id, text, type, hide } = useToast();
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!text) return;
    Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    const t = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => hide());
    }, 3200);
    return () => clearTimeout(t);
  }, [id, text, opacity, hide]);
  if (!text) return null;
  const bg = type === 'success' ? colors.primary : type === 'error' ? colors.danger : colors.navy;
  return (
    <SafeAreaView pointerEvents="none" edges={['top']} style={styles.toastWrap}>
      <Animated.View style={[styles.toast, { backgroundColor: bg, opacity }]}>
        <Text style={{ color: colors.white, fontWeight: '600' }}>{text}</Text>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xxl * 2 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', ...shadow },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.lg, ...shadow },
  button: { minHeight: 50, borderRadius: radius.md, paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  buttonLabel: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', color: colors.navy, marginBottom: 6 },
  input: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: 12, fontSize: 16, color: colors.text },
  error: { color: colors.danger, fontSize: 12, marginTop: 4 },
  hint: { color: colors.textSecondary, fontSize: 12, marginTop: 4 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.md },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxl * 1.5, paddingHorizontal: spacing.xl },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  monthSwitcher: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md, backgroundColor: colors.card, alignSelf: 'center', borderRadius: radius.pill, paddingHorizontal: spacing.lg, paddingVertical: 8, ...shadow },
  chart: { flexDirection: 'row', alignItems: 'flex-end', height: 150, paddingTop: spacing.sm },
  backdrop: { flex: 1, backgroundColor: 'rgba(16,43,63,0.5)', justifyContent: 'center', padding: spacing.xl },
  dialog: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.xl },
  toastWrap: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', paddingHorizontal: spacing.lg },
  toast: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.md, marginTop: spacing.sm, ...shadow },
});
