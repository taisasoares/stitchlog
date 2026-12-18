import { createContext } from 'react';
import type { LoginInput, PublicUser } from '@web/types/auth';

export interface AuthContextValue {
  user: PublicUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (input: LoginInput) => Promise<void>;
  logout: () => void;
  updateUser: (user: PublicUser) => void;
  expired: boolean;
  keepWork: () => () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
