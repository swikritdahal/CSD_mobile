import { router } from "expo-router";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CloudOff,
} from "lucide-react-native";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  LayoutAnimation,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  UIManager,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import EmptyState from "@/src/components/EmptyState";
import HomeBottomBar from "@/src/components/HomeBottomBar";
import { useHistory } from "@/src/hooks/useHistory";
import { useSession } from "@/src/hooks/useSession";
import { rememberAnalysis } from "@/src/services/analysis";
import { colors, fontFamilies, radius, spacing } from "@/src/theme";
import type { Analysis } from "@/src/types/analysis";
import { CATEGORY_CONFIG, getStatusConfig } from "@/src/utils/analysisStatus";
import { formatDate } from "@/src/utils/formatDate";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

function useTypingAnimation(targetText: string, speed = 25) {
  const [displayed, setDisplayed] = useState(targetText);
  const indexRef = useRef(targetText.length);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    indexRef.current = 0;

    const type = () => {
      if (indexRef.current <= targetText.length) {
        setDisplayed(targetText.slice(0, indexRef.current));
        indexRef.current++;
        timerRef.current = setTimeout(type, speed);
      }
    };

    timerRef.current = setTimeout(type, speed);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [targetText, speed]);

  return displayed;
}

type CategoryFilter = "all" | "healthy" | "needs_attention" | "critical";

const CATEGORY_FILTERS: { key: CategoryFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "healthy", label: "Healthy" },
  { key: "needs_attention", label: "Needs Attention" },
  { key: "critical", label: "Critical" },
];

const DATE_FILTERS: {
  key: string;
  label: string;
  filter: (d: Date) => boolean;
}[] = [
  { key: "all", label: "All time", filter: () => true },
  {
    key: "week",
    label: "This week",
    filter: (d) => {
      const now = new Date();
      const weekAgo = new Date(now);
      weekAgo.setDate(now.getDate() - 7);
      return d >= weekAgo;
    },
  },
  {
    key: "month",
    label: "This month",
    filter: (d) => {
      const now = new Date();
      return (
        d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      );
    },
  },
  {
    key: "3months",
    label: "Last 3 months",
    filter: (d) => {
      const now = new Date();
      const threeMonthsAgo = new Date(now);
      threeMonthsAgo.setMonth(now.getMonth() - 3);
      return d >= threeMonthsAgo;
    },
  },
  {
    key: "6months",
    label: "Last 6 months",
    filter: (d) => {
      const now = new Date();
      const sixMonthsAgo = new Date(now);
      sixMonthsAgo.setMonth(now.getMonth() - 6);
      return d >= sixMonthsAgo;
    },
  },
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function SkeletonBar({
  widthPercent,
  height = 12,
}: {
  widthPercent: number;
  height?: number;
}) {
  const pulseAnim = new Animated.Value(0.3);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  });

  return (
    <Animated.View
      style={[
        styles.skeletonBar,
        {
          width: `${widthPercent}%` as unknown as number,
          height,
          opacity: pulseAnim,
        },
      ]}
    />
  );
}

function SkeletonRow() {
  return (
    <View style={styles.skeletonRow}>
      <View style={styles.skeletonIcon} />
      <View style={styles.skeletonContent}>
        <SkeletonBar widthPercent={55} height={14} />
        <SkeletonBar widthPercent={40} height={10} />
      </View>
    </View>
  );
}

function SkeletonSection() {
  return (
    <View style={styles.section}>
      <SkeletonBar widthPercent={25} height={12} />
      <View style={styles.sectionCard}>
        <SkeletonRow />
        <View style={styles.divider} />
        <SkeletonRow />
        <View style={styles.divider} />
        <SkeletonRow />
      </View>
    </View>
  );
}

function HistoryList() {
  const {
    analyses,
    error,
    hasMore,
    isLoading: isFetching,
    refreshing,
    loadMore,
    refresh,
    retry,
  } = useHistory();
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("all");
  const [selectedDateFilter, setSelectedDateFilter] = useState("all");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const triggerLoading = () => {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 500);
  };

  const selectedCategoryLabel =
    CATEGORY_FILTERS.find((f) => f.key === selectedCategory)?.label || "All";
  const animatedChipText = useTypingAnimation(selectedCategoryLabel, 30);

  const helpText = useMemo(() => {
    const catText =
      selectedCategory === "all"
        ? "Showing all recordings..."
        : `Showing ${CATEGORY_CONFIG[selectedCategory].label.toLowerCase()} recordings...`;
    const dateText =
      selectedDateFilter !== "all"
        ? ` · ${DATE_FILTERS.find((f) => f.key === selectedDateFilter)?.label.toLowerCase()}`
        : "";
    return catText + dateText;
  }, [selectedCategory, selectedDateFilter]);

  const animatedHelpText = useTypingAnimation(helpText, 20);

  const filteredAnalyses = useMemo(() => {
    return analyses.filter((analysis) => {
      if (selectedCategory !== "all" && analysis.category !== selectedCategory)
        return false;

      const dateFilter = DATE_FILTERS.find((f) => f.key === selectedDateFilter);
      if (dateFilter && !dateFilter.filter(analysis.createdAt)) return false;

      return true;
    });
  }, [analyses, selectedCategory, selectedDateFilter]);

  const groupedAnalyses = useMemo(() => {
    const groups: { month: string; data: Analysis[] }[] = [];
    const map = new Map<string, Analysis[]>();

    const sorted = [...filteredAnalyses].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    for (const analysis of sorted) {
      const key = `${MONTHS[analysis.createdAt.getMonth()]} ${analysis.createdAt.getFullYear()}`;
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key)!.push(analysis);
    }

    for (const [month, data] of map) {
      groups.push({ month, data });
    }

    return groups;
  }, [filteredAnalyses]);

  const hasActiveFilters =
    selectedCategory !== "all" || selectedDateFilter !== "all";

  // The API can't filter, so every page is needed before a filtered list is complete.
  useEffect(() => {
    if (hasActiveFilters && !error) loadMore();
  }, [hasActiveFilters, error, loadMore]);

  const clearAllFilters = () => {
    setSelectedCategory("all");
    setSelectedDateFilter("all");
  };

  const renderRow = ({ item }: { item: Analysis }) => {
    const config = getStatusConfig(item);
    const StatusIcon = config.icon;
    const rowBg = `${config.color}10`;
    const borderColor = config.color;

    return (
      <Pressable
        onPress={() => {
          rememberAnalysis(item);
          router.push({ pathname: "/analysis", params: { id: item.id } });
        }}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: rowBg, borderLeftColor: borderColor },
          pressed && styles.rowPressed,
        ]}
      >
        <View
          style={[styles.rowIcon, { backgroundColor: `${config.color}20` }]}
        >
          <StatusIcon size={18} color={config.color} />
        </View>

        <View style={styles.rowContent}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.rowSubtitle} numberOfLines={1}>
            {config.label} · {formatDate(item.createdAt)}
          </Text>
        </View>

        <ChevronRight size={18} color={colors.text.tertiary} />
      </Pressable>
    );
  };

  const renderMonthSection = ({
    item,
  }: {
    item: { month: string; data: Analysis[] };
  }) => (
    <View style={styles.section}>
      <Text style={styles.sectionHeader}>{item.month.toUpperCase()}</Text>
      <View style={styles.sectionCard}>
        {item.data.map((analysis, index) => (
          <View key={analysis.id}>
            {renderRow({ item: analysis })}
            {index < item.data.length - 1 && <View style={styles.divider} />}
          </View>
        ))}
      </View>
    </View>
  );

  const renderFooter = () => {
    if (error) {
      return (
        <Text style={styles.footerText}>
          {error}{" "}
          <Text style={styles.footerLink} onPress={retry}>
            Try again
          </Text>
        </Text>
      );
    }
    return hasMore ? <ActivityIndicator color={colors.primary} /> : undefined;
  };

  const renderEmpty = () => {
    if (error) {
      return (
        <EmptyState
          icon={CloudOff}
          title="We couldn't load your history"
          message={error}
          actionLabel="Try again"
          onAction={retry}
        />
      );
    }
    if (hasActiveFilters) {
      return (
        <EmptyState
          icon={ClipboardList}
          title="No recordings found"
          message="Try adjusting your filters"
          actionLabel="Clear filters"
          onAction={clearAllFilters}
        />
      );
    }
    return (
      <EmptyState
        icon={ClipboardList}
        title="No recordings yet"
        message="Record your car and the diagnosis will show up here."
      />
    );
  };

  // Rows on later pages can still match the filters.
  const isSearching = hasActiveFilters && hasMore && !error;
  const showSkeleton =
    isLoading || isFetching || (groupedAnalyses.length === 0 && isSearching);

  const activeDateLabel =
    DATE_FILTERS.find((f) => f.key === selectedDateFilter)?.label || "All time";

  return (
    <>
      <View style={styles.dateFilterRow}>
        <Pressable
          style={styles.dateFilterButton}
          onPress={() => {
            LayoutAnimation.configureNext(
              LayoutAnimation.Presets.easeInEaseOut,
            );
            setShowDatePicker(!showDatePicker);
          }}
        >
          <Calendar size={16} color={colors.primary} />
          <Text style={styles.dateFilterText}>{activeDateLabel}</Text>
          <ChevronRight
            size={14}
            color={colors.text.tertiary}
            style={[
              styles.dateChevron,
              showDatePicker && styles.dateChevronOpen,
            ]}
          />
        </Pressable>
      </View>

      {showDatePicker && (
        <View style={styles.dateOptions}>
          {DATE_FILTERS.map((filter) => {
            const isSelected = selectedDateFilter === filter.key;
            return (
              <Pressable
                key={filter.key}
                style={[
                  styles.dateOption,
                  isSelected && styles.dateOptionSelected,
                ]}
                onPress={() => {
                  LayoutAnimation.configureNext(
                    LayoutAnimation.Presets.easeInEaseOut,
                  );
                  setSelectedDateFilter(filter.key);
                  setShowDatePicker(false);
                  triggerLoading();
                }}
              >
                <Text
                  style={[
                    styles.dateOptionText,
                    isSelected && styles.dateOptionTextSelected,
                  ]}
                >
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.chipRow}>
        {CATEGORY_FILTERS.map((filter) => {
          const isSelected = selectedCategory === filter.key;
          const chipColor =
            filter.key === "critical"
              ? colors.error
              : filter.key === "healthy"
                ? colors.success
                : filter.key === "needs_attention"
                  ? colors.warning
                  : colors.primary;

          return (
            <Pressable
              key={filter.key}
              onPress={() => {
                LayoutAnimation.configureNext(
                  LayoutAnimation.Presets.easeInEaseOut,
                );
                setSelectedCategory(filter.key);
                triggerLoading();
              }}
              style={[
                styles.chip,
                isSelected
                  ? { backgroundColor: chipColor }
                  : { borderColor: chipColor, borderWidth: 1.5 },
              ]}
            >
              {isSelected ? (
                <>
                  {filter.key !== "all" && (
                    <View
                      style={[
                        styles.chipDot,
                        { backgroundColor: colors.surface },
                      ]}
                    />
                  )}
                  <Text
                    style={[styles.chipText, { color: colors.text.inverse }]}
                  >
                    {animatedChipText}
                  </Text>
                </>
              ) : (
                <View
                  style={[styles.chipDot, { backgroundColor: chipColor }]}
                />
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.helpTextContainer}>
        <Text style={styles.helpText}>{animatedHelpText}</Text>
      </View>

      {showSkeleton ? (
        <View style={styles.listContent}>
          <SkeletonSection />
          <SkeletonSection />
        </View>
      ) : groupedAnalyses.length > 0 ? (
        <FlatList
          data={groupedAnalyses}
          keyExtractor={(item) => item.month}
          renderItem={renderMonthSection}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={error ? undefined : loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={renderFooter()}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        />
      ) : (
        renderEmpty()
      )}
    </>
  );
}

export default function History() {
  const { status } = useSession();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <ChevronLeft size={24} color={colors.text.primary} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>History</Text>
            <Text style={styles.headerSubtitle}>Your past sound diagnoses</Text>
          </View>
          <View style={styles.backButton} />
        </View>

        {status === "signedIn" ? (
          <HistoryList />
        ) : (
          <EmptyState
            icon={ClipboardList}
            title="Sign in to see your history"
            message="Diagnoses are saved to your account when you record while signed in."
            actionLabel="Sign in"
            onAction={() => router.push("/sign-in")}
          />
        )}
      </View>

      <HomeBottomBar
        onRecord={() =>
          router.dismissTo({
            pathname: "/(tabs)",
            params: { record: String(Date.now()) },
          })
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surfaceSecondary,
  },

  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },

  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingTop: spacing["3xl"],
    paddingBottom: spacing.lg,
  },

  backButton: {
    width: 40,
    paddingTop: 2,
  },

  headerCenter: {
    alignItems: "center",
  },

  headerTitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 20,
    lineHeight: 28,
    color: colors.primaryLight,
    textAlign: "center",
  },

  headerSubtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: spacing.xs,
    textAlign: "center",
  },

  dateFilterRow: {
    marginBottom: spacing.md,
  },

  dateFilterButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.border,
  },

  dateFilterText: {
    flex: 1,
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.text.primary,
  },

  dateChevron: {
    transform: [{ rotate: "0deg" }],
  },

  dateChevronOpen: {
    transform: [{ rotate: "90deg" }],
  },

  dateOptions: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },

  dateOption: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },

  dateOptionSelected: {
    backgroundColor: `${colors.primary}12`,
  },

  dateOptionText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.text.secondary,
  },

  dateOptionTextSelected: {
    fontFamily: fontFamilies.bold,
    color: colors.primary,
  },

  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },

  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: "transparent",
  },

  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  chipText: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
  },

  listContent: {
    paddingBottom: spacing.xl,
  },

  section: {
    marginBottom: spacing.lg,
  },

  sectionHeader: {
    fontFamily: fontFamilies.bold,
    fontSize: 12,
    color: colors.text.secondary,
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
    paddingLeft: spacing.xs,
  },

  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: "hidden",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md,
    borderLeftWidth: 3,
  },

  rowPressed: {
    opacity: 0.85,
  },

  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },

  rowContent: {
    flex: 1,
  },

  rowTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    color: colors.text.primary,
  },

  rowSubtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: colors.text.tertiary,
    marginTop: 2,
  },

  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginLeft: 36 + spacing.md * 2,
  },

  footerText: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: "center",
  },

  footerLink: {
    fontFamily: fontFamilies.bold,
    color: colors.primary,
  },

  helpTextContainer: {
    marginBottom: spacing.md,
  },

  helpText: {
    fontFamily: fontFamilies.italic,
    fontSize: 12,
    color: colors.text.tertiary,
  },

  skeletonBar: {
    borderRadius: radius.sm,
    backgroundColor: colors.border,
  },

  skeletonRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },

  skeletonIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.border,
  },

  skeletonContent: {
    flex: 1,
    gap: spacing.xs,
  },
});
