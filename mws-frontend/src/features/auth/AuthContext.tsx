import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { authApi } from '@/api/authApi';
import { registerUnauthorizedListener } from '@/api/httpClient';
import { tokenStore } from '@/api/tokenStore';
import { useNotification } from '@/hooks/useNotification';
import type { AuthenticatedUserResponse, LoginRequest } from '@/types/api';

export interface AuthContextValue {
  user: AuthenticatedUserResponse | null;
  accessToken: string | null;
  expiresAt: string | null;
  isAuthenticated: boolean;
  isLoggingOut: boolean;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (credentials: LoginRequest) => Promise<AuthenticatedUserResponse>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  initialUser?: AuthenticatedUserResponse | null;
  initialAccessToken?: string | null;
}

export function AuthProvider({
  children,
  initialUser = null,
  initialAccessToken = null,
}: AuthProviderProps) {
  const queryClient = useQueryClient();
  const { notifyWarning, notifyInfo } = useNotification();

  const [user, setUser] = useState<AuthenticatedUserResponse | null>(initialUser);
  const [accessToken, setAccessToken] = useState<string | null>(() => {
    if (initialAccessToken) {
      tokenStore.setSessionToken(initialAccessToken, null);
      return initialAccessToken;
    }
    return null;
  });
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const expirationTimerRef = useRef<number | null>(null);

  const clearExpirationTimer = useCallback(() => {
    if (expirationTimerRef.current !== null) {
      window.clearTimeout(expirationTimerRef.current);
      expirationTimerRef.current = null;
    }
  }, []);

  const resetClientSession = useCallback(
    (notice: string | null) => {
      clearExpirationTimer();
      tokenStore.clear();
      setAccessToken(null);
      setExpiresAt(null);
      setUser(null);
      // Purge all tenant-scoped queries so no prior tenant data lingers in memory
      queryClient.clear();
      setSessionNotice(notice);
    },
    [clearExpirationTimer, queryClient]
  );

  const handleSessionExpired = useCallback(
    (reason?: string) => {
      const message =
        reason || 'Your session has expired or was revoked. Please sign in again.';
      resetClientSession(message);
      notifyWarning(message);
    },
    [notifyWarning, resetClientSession]
  );

  useEffect(() => {
    registerUnauthorizedListener(handleSessionExpired);
    return () => {
      registerUnauthorizedListener(null);
    };
  }, [handleSessionExpired]);

  useEffect(() => {
    clearExpirationTimer();
    if (!expiresAt || !accessToken) {
      return;
    }
    const expiresMs = new Date(expiresAt).getTime();
    if (Number.isNaN(expiresMs)) {
      return;
    }
    const delayMs = expiresMs - Date.now();
    if (delayMs <= 0) {
      handleSessionExpired('Your session has expired. Please sign in again.');
      return;
    }
    // Cap timeout safely within 32-bit signed integer limits
    const safeDelay = Math.min(delayMs, 2_147_483_000);
    expirationTimerRef.current = window.setTimeout(() => {
      if (Date.now() >= expiresMs) {
        handleSessionExpired('Your session has expired. Please sign in again.');
      }
    }, safeDelay);

    return clearExpirationTimer;
  }, [accessToken, clearExpirationTimer, expiresAt, handleSessionExpired]);

  const login = useCallback(
    async (credentials: LoginRequest): Promise<AuthenticatedUserResponse> => {
      // Clear any previous tenant state before establishing a new authenticated session
      queryClient.clear();
      setSessionNotice(null);

      const loginResponse = await authApi.login(credentials);
      tokenStore.setSessionToken(loginResponse.accessToken, loginResponse.expiresAt);

      try {
        // Authoritative server-side verification of tenant identity and role
        const verifiedPrincipal = await authApi.me();
        setAccessToken(loginResponse.accessToken);
        setExpiresAt(loginResponse.expiresAt);
        setUser(verifiedPrincipal);
        return verifiedPrincipal;
      } catch (err) {
        tokenStore.clear();
        setAccessToken(null);
        setExpiresAt(null);
        setUser(null);
        queryClient.clear();
        throw err;
      }
    },
    [queryClient]
  );

  const logout = useCallback(async (): Promise<void> => {
    setIsLoggingOut(true);
    try {
      if (tokenStore.getAccessToken()) {
        await authApi.logout();
      }
    } catch {
      // Always complete local session cleanup even if the token already expired server-side
    } finally {
      resetClientSession(null);
      setIsLoggingOut(false);
      notifyInfo('You have been signed out.');
    }
  }, [notifyInfo, resetClientSession]);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      expiresAt,
      isAuthenticated: Boolean(user && accessToken),
      isLoggingOut,
      sessionNotice,
      clearSessionNotice,
      login,
      logout,
    }),
    [
      accessToken,
      clearSessionNotice,
      expiresAt,
      isLoggingOut,
      login,
      logout,
      sessionNotice,
      user,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
