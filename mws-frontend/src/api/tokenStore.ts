/**
 * Strict in-memory access token storage.
 * Access tokens are NEVER written to localStorage, sessionStorage, or cookies.
 */
let inMemoryAccessToken: string | null = null;
let inMemoryExpiresAt: string | null = null;

export const tokenStore = {
  getAccessToken(): string | null {
    return inMemoryAccessToken;
  },

  getExpiresAt(): string | null {
    return inMemoryExpiresAt;
  },

  setSessionToken(accessToken: string, expiresAt: string | null = null): void {
    inMemoryAccessToken = accessToken;
    inMemoryExpiresAt = expiresAt;
  },

  clear(): void {
    inMemoryAccessToken = null;
    inMemoryExpiresAt = null;
  },
};
