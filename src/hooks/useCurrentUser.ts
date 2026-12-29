import { useEffect, useSyncExternalStore } from "react";

import { useSession } from "@/src/hooks/useSession";
import {
  getUserState,
  loadCurrentUser,
  subscribe,
} from "@/src/services/currentUser";

/** The logged-in user, or `null` for guests and until it has loaded. */
export function useCurrentUser() {
  const signedIn = useSession().status === "signedIn";
  const state = useSyncExternalStore(subscribe, getUserState, getUserState);

  useEffect(() => {
    if (!signedIn || state.user) return;
    // Nothing depends on the details, so a failure is ignored and tried again next time.
    loadCurrentUser().catch(() => {});
  }, [signedIn, state]);

  return signedIn ? state.user : null;
}
