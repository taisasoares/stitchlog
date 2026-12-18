const light = {
  bgPage: '#fbf8f3',
  bgCard: '#ffffff',
  bgField: '#fffaf7',
  bgSubtle: '#f8f2ee',
  bgPrimary: '#762d49',
  bgPrimaryPressed: '#6c2944',
  bgDanger: '#c0424d',
  border: '#9e8f83',
  borderCard: '#e5dcd3',
  borderFocus: '#8a3f58',
  borderError: '#b83d3d',
  text: '#2e2522',
  textMuted: '#6f5f57',
  textOnPrimary: '#fffaf6',
  textLink: '#8a3f58',
  textError: '#a9365a',
  shadow: 'rgba(75, 38, 45, 0.08)',
  bgChip: '#f2dff5',
  textChip: '#762d49',
  bgOverlay: 'rgba(255, 255, 255, 0.92)',
  borderSubtle: '#eaded8',
};

const dark: typeof light = {
  bgPage: '#161213',
  bgCard: '#292123',
  bgField: '#221b1d',
  bgSubtle: '#322b27',
  bgPrimary: '#762d49',
  bgPrimaryPressed: '#8a3f58',
  bgDanger: '#7c3c40',
  border: '#8a6270',
  borderCard: '#604850',
  borderFocus: '#b7617e',
  borderError: '#b83d3d',
  text: '#e0dad8',
  textMuted: '#c1b6b0',
  textOnPrimary: '#fffaf6',
  textLink: '#d4a2b3',
  textError: '#db8fa7',
  shadow: 'rgba(0, 0, 0, 0.2)',
  bgChip: '#372839',
  textChip: '#dfacbf',
  bgOverlay: 'rgba(41, 33, 35, 0.92)',
  borderSubtle: '#5d464d',
};

export type Colors = typeof light;
export type SchemeName = 'light' | 'dark';
export const palettes: Record<SchemeName, Colors> = { light, dark };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 10, lg: 16 } as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  bold: 'Inter_700Bold',
  extraBold: 'Inter_800ExtraBold',
} as const;
