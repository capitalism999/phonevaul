/** Безопасная обёртка над localStorage (в CEF / приватном режиме может бросать исключения) */
export const storage = {
  get(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* ignore */
    }
  },
  clear(prefix: string): void {
    try {
      Object.keys(window.localStorage)
        .filter((k) => k.startsWith(prefix))
        .forEach((k) => window.localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
  },
};

export const KEYS = {
  onboarded: 'vault:onboarded',
  hasWallet: 'vault:hasWallet',
} as const;
