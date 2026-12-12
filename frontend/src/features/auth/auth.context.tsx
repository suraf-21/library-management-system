import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { AuthUser } from './auth.types';
import type { LoginFormValues, RegisterFormValues } from './auth.schemas';
import {
  fetchCurrentUserRequest,
  loginRequest,
  logoutRequest,
  registerRequest,
} from './auth.api';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (values: LoginFormValues) => Promise<AuthUser>;
  register: (values: RegisterFormValues) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    setIsLoading(true);
    try {
      const current = await fetchCurrentUserRequest();
      setUser(current);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (values: LoginFormValues) => {
    const loggedInUser = await loginRequest(values);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async (values: RegisterFormValues) => {
    const createdUser = await registerRequest(values);
    setUser(createdUser);
    return createdUser;
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}