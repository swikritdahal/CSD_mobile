const KEY = "csd.session";

// SecureStore has no web version. The web build is only used for development.
export const tokenStorage = {
  get: async () =>
    typeof window === "undefined" ? null : window.localStorage.getItem(KEY),
  set: async (value: string) => window.localStorage.setItem(KEY, value),
  remove: async () => window.localStorage.removeItem(KEY),
};
