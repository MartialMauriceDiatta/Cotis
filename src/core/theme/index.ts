export const colors = {
  primary: '#126B58',
  primaryDark: '#0E5545',
  primarySoft: '#E3F1EC',
  navy: '#102B3F',
  background: '#F5F7F8',
  card: '#FFFFFF',
  text: '#172B3A',
  textSecondary: '#718096',
  border: '#E4E9ED',
  danger: '#C0392B',
  dangerSoft: '#FBE9E7',
  warning: '#B7791F',
  warningSoft: '#FFF4DB',
  white: '#FFFFFF',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 8, md: 14, lg: 20, pill: 999 };

export const shadow = {
  shadowColor: '#102B3F',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
};

export const typography = {
  title: { fontSize: 24, fontWeight: '700' as const, color: colors.text },
  heading: { fontSize: 18, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  caption: { fontSize: 13, color: colors.textSecondary },
  amount: { fontSize: 30, fontWeight: '800' as const, color: colors.white },
};
