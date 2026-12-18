import { createContext } from 'react';

import type { ThemePreference } from './storage';
import type { Colors, SchemeName } from './tokens';

export interface ThemeValue {
  colors: Colors;
  scheme: SchemeName;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

export const ThemeContext = createContext<ThemeValue | null>(null);
