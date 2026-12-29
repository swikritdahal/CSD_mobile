import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  CircleHelp,
  type LucideIcon,
} from "lucide-react-native";

import { colors } from "@/src/theme";
import type { Analysis, Category } from "@/src/types/analysis";

interface StatusConfig {
  color: string;
  icon: LucideIcon;
  label: string;
}

export const CATEGORY_CONFIG: Record<Category, StatusConfig> = {
  healthy: { color: colors.success, icon: CheckCircle, label: "Healthy" },
  needs_attention: {
    color: colors.warning,
    icon: AlertCircle,
    label: "Needs Attention",
  },
  critical: { color: colors.error, icon: AlertTriangle, label: "Critical" },
  invalid: {
    color: colors.text.secondary,
    icon: CircleHelp,
    label: "Not a clear recording",
  },
};

export function getStatusConfig({ state, category }: Analysis): StatusConfig {
  if (state === "completed" && category) return CATEGORY_CONFIG[category];
  const label =
    state === "completed"
      ? "No category"
      : state === "failed"
        ? "Analysis failed"
        : "Not finished";
  return { ...CATEGORY_CONFIG.invalid, label };
}
