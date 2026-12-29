import { publicRequest } from "@/src/services/api";
import { setCurrentUser, type CurrentUser } from "@/src/services/currentUser";
import {
  clearSession,
  saveTokens,
  type Tokens,
} from "@/src/services/session";

interface SignUpInput {
  full_name: string;
  email: string;
  phone_number: string;
  password: string;
}

interface SignUpResponse extends CurrentUser {
  tokens: Tokens;
}

export async function signUp(input: SignUpInput) {
  const { tokens, ...user } = await publicRequest<SignUpResponse>(
    "/auth/signup/",
    { method: "POST", body: input },
  );
  setCurrentUser(user);
  await saveTokens(tokens);
}

export async function signIn(email: string, password: string) {
  const tokens = await publicRequest<Tokens>("/auth/login/", {
    method: "POST",
    body: { email: email.trim().toLowerCase(), password },
  });
  setCurrentUser(null);
  await saveTokens(tokens);
}

// TODO: also blacklist the refresh token once the API has a logout endpoint.
export function signOut() {
  setCurrentUser(null);
  return clearSession();
}
