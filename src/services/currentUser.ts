import { request } from "@/src/services/api";

export interface CurrentUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string | null;
}

interface UserState {
  user: CurrentUser | null;
}

let state: UserState = { user: null };
const listeners = new Set<() => void>();

export const getUserState = () => state;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Pass `null` when the account changes, so the new user is loaded. */
export function setCurrentUser(user: CurrentUser | null) {
  state = { user };
  listeners.forEach((listener) => listener());
}

export async function loadCurrentUser() {
  const before = state;
  const user = await request<CurrentUser>("/users/me/");
  // Another account may have signed in while this was loading.
  if (state === before) setCurrentUser(user);
}
