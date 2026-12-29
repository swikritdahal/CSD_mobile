import { Redirect } from "expo-router";

import { useSession } from "@/src/hooks/useSession";
import SplashScreen from "@/src/screens/Splash";

export default function Index() {
  const { status } = useSession();

  if (status === "loading") return null;
  if (status === "signedIn") return <Redirect href="/(tabs)" />;
  return <SplashScreen />;
}
