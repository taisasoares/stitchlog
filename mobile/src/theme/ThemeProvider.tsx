import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';

import { loadThemePreference, saveThemePreference, type ThemePreference } from './storage';
import { ThemeContext, type ThemeValue } from './ThemeContext';
import { palettes, type SchemeName } from './tokens';

export function ThemeProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    loadThemePreference().then(setPreferenceState);
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    saveThemePreference(next);
  }, []);

  const value = useMemo<ThemeValue>(() => {
    const scheme: SchemeName = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
    return { colors: palettes[scheme], scheme, preference, setPreference };
  }, [preference, system, setPreference]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
