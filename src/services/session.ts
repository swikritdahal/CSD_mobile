import { tokenStorage } from "@/src/services/tokenStorage";

export interface Tokens {
  access: string;
  refresh: string;
}

export interface Session {
  status: "loading" | "guest" | "signedIn";
  // True after the server rejected the refresh token, until the user signs in or dismisses it.
  expired: boolean;
}

let tokens: Tokens | null = null;
let session: Session = { status: "loading", expired: false };
const listeners = new Set<() => void>();

function update(nextTokens: Tokens | null, expired = false) {
  tokens = nextTokens;
  session = { status: nextTokens ? "signedIn" : "guest", expired };
  listeners.forEach((listener) => listener());
}

export const getTokens = () => tokens;
export const getSession = () => session;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function restoreSession() {
  let stored: Tokens | null = null;
  try {
    const value = await tokenStorage.get();
    stored = value ? JSON.parse(value) : null;
  } catch {
    // Unreadable storage is treated as signed out.
  }
  if (session.status === "loading") update(stored);
}

export async function saveTokens({ access, refresh }: Tokens) {
  // Both tokens share one entry, so a crash can't leave a mismatched pair.
  update({ access, refresh });
  try {
    await tokenStorage.set(JSON.stringify({ access, refresh }));
  } catch (error) {
    console.warn("Could not save the session on this device", error);
  }
}

export async function clearSession({ expired = false } = {}) {
  update(null, expired);
  try {
    await tokenStorage.remove();
  } catch (error) {
    console.warn("Could not remove the session from this device", error);
  }
}

export function dismissExpired() {
  if (session.expired) update(tokens);
}
