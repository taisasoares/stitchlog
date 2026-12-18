import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'StitchLog',
  slug: 'stitchlog',
  scheme: 'stitchlog',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  platforms: ['ios', 'android'],
  ios: {
    supportsTablet: false,
  },
  icon: './assets/icon.png',
  android: {
    adaptiveIcon: {
      backgroundColor: '#762d49',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    'expo-status-bar',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        backgroundColor: '#fbf8f3',
        dark: { image: './assets/splash-icon-dark.png', backgroundColor: '#161213' },
      },
    ],
    'expo-image',
    [
      'expo-image-picker',
      { photosPermission: 'O StitchLog precisa acessar suas fotos para escolher a capa da receita.' },
    ],
  ],
};

export default config;
