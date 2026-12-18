import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'stitchlog.theme';

export type ThemePreference = 'system' | 'light' | 'dark';

export async function loadThemePreference(): Promise<ThemePreference> {
  try {
    const value = await AsyncStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

export async function saveThemePreference(preference: ThemePreference) {
  try {
    await AsyncStorage.setItem(KEY, preference);
  } catch {
  }
}
