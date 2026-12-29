import { useSyncExternalStore } from "react";

import { getSession, subscribe } from "@/src/services/session";

export function useSession() {
  return useSyncExternalStore(subscribe, getSession, getSession);
}
