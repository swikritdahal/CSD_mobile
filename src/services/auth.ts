import { publicRequest } from "@/src/services/api";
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

interface SignUpResponse {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  tokens: Tokens;
}

export async function signUp(input: SignUpInput) {
  const { tokens } = await publicRequest<SignUpResponse>("/auth/signup/", {
    method: "POST",
    body: input,
  });
  await saveTokens(tokens);
}

export async function signIn(email: string, password: string) {
  const tokens = await publicRequest<Tokens>("/auth/login/", {
    method: "POST",
    body: { email: email.trim().toLowerCase(), password },
  });
  await saveTokens(tokens);
}

// TODO: also blacklist the refresh token once the API has a logout endpoint.
export function signOut() {
  return clearSession();
}
