import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  CloudOff,
  FileQuestion,
  Sparkles,
  Wrench,
} from "lucide-react-native";

import CircularProgress from "@/src/components/CircularProgress";
import EmptyState from "@/src/components/EmptyState";
import Reveal from "@/src/components/Reveal";
import Spectrogram from "@/src/components/Spectrogram";
import { useReport } from "@/src/hooks/useReport";
import { useReportRecording } from "@/src/hooks/useReportRecording";
import { colors, fontFamilies, radius, spacing } from "@/src/theme";
import { getStatusConfig } from "@/src/utils/analysisStatus";
import { formatDate } from "@/src/utils/formatDate";
import { formatDuration } from "@/src/utils/formatDuration";

import RecordingPlayback from "./RecordingPlayback";

// When each part of a new report starts to appear, in ms.
const REVEAL = {
  recording: 100,
  spectrogram: 350,
  tabs: 700,
  cause: 850,
  confidence: 1050,
  others: 1200,
  otherItems: 1350,
  end: 2100,
};
const REVEAL_ITEM_STEP = 90;

type Tab = "overview" | "explanation";

function getConfidenceLabel(confidence: number) {
  if (confidence >= 0.75) return "High confidence";
  if (confidence >= 0.45) return "Medium confidence";
  return "Low confidence";
}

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
  }, []);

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

function SkeletonContent() {
  return (
    <View style={styles.skeletonContainer}>
      <SkeletonBar widthPercent={60} height={14} />
      <SkeletonBar widthPercent={90} height={10} />
      <SkeletonBar widthPercent={75} height={10} />
      <SkeletonBar widthPercent={40} height={10} />
    </View>
  );
}

export default function Analysis() {
  const { width: screenWidth } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(false);

  const { id, reveal } = useLocalSearchParams<{
    id?: string;
    reveal?: string;
  }>();
  const { analysis, status, reload } = useReport(id);
  const spectrogram = analysis?.spectrogram;
  const {
    recording,
    failed: recordingFailed,
    reload: reloadRecording,
  } = useReportRecording(id, spectrogram);

  // Only a report that was just generated is revealed; older ones open at once.
  const isNew = reveal === "1";
  const [isRevealing, setIsRevealing] = useState(isNew);

  useEffect(() => {
    const timer = setTimeout(() => setIsRevealing(false), REVEAL.end);
    return () => clearTimeout(timer);
  }, []);

  const spectrogramWidth = screenWidth - spacing.lg * 2 - spacing.md * 2;
  const spectrogramHeight = spectrogramWidth * 0.5;

  const toggleItem = (index: number) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const handleTabChange = (tab: Tab) => {
    if (tab === activeTab) return;
    setIsRevealing(false);
    setIsLoading(true);
    setActiveTab(tab);
    setTimeout(() => setIsLoading(false), 600);
  };

  const handleRecordAgain = () => {
    router.dismissTo({
      pathname: "/(tabs)",
      params: { record: String(Date.now()) },
    });
  };

  const renderSpectrogram = (progress?: number) => {
    if (spectrogram) {
      return (
        <>
          <Spectrogram
            data={spectrogram}
            width={spectrogramWidth}
            height={spectrogramHeight}
            animated={isNew}
            delay={isRevealing ? REVEAL.spectrogram : 0}
            progress={progress}
          />
          <View style={styles.axisRow}>
            <Text style={styles.axisLabel}>0s</Text>
            <Text style={styles.axisLabel}>
              {Math.round(spectrogram.durationSec)}s
            </Text>
          </View>
        </>
      );
    }

    if (status === "loading") {
      return (
        <View
          style={[styles.spectrogramLoading, { height: spectrogramHeight }]}
        >
          <ActivityIndicator color={colors.primary} />
        </View>
      );
    }

    return (
      <Text style={styles.bodyText}>
        {status === "failed"
          ? "We couldn't load the spectrogram. "
          : "The spectrogram isn't available for this recording."}
        {status === "failed" && (
          <Text style={styles.link} onPress={reload}>
            Try again
          </Text>
        )}
      </Text>
    );
  };

  const renderBody = () => {
    if (!analysis) {
      if (status === "loading") {
        return (
          <View style={styles.scrollContent}>
            <View style={[styles.card, styles.cardBody]}>
              <SkeletonContent />
            </View>
            <View style={[styles.card, styles.cardBody]}>
              <SkeletonContent />
            </View>
          </View>
        );
      }
      return status === "failed" ? (
        <EmptyState
          icon={CloudOff}
          title="We couldn't load this report"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={reload}
        />
      ) : (
        <EmptyState
          icon={FileQuestion}
          title="This report isn't available"
          message="Only the account that recorded the sound can open it again."
        />
      );
    }

    const category = getStatusConfig(analysis);
    const CategoryIcon = category.icon;
    const cause = analysis.mostLikelyCause;

    if (analysis.category === "invalid" || (!cause && !analysis.explanation)) {
      const unfinished =
        analysis.state === "pending" || analysis.state === "processing";
      return (
        <EmptyState
          icon={CategoryIcon}
          title={cause?.title ?? category.label}
          message={
            cause?.description ||
            (unfinished
              ? "This analysis didn't finish. Record your car again to get a report."
              : "We couldn't tell what this is. Try recording closer to the sound.")
          }
          actionLabel="Record again"
          onAction={handleRecordAgain}
        />
      );
    }

    const confidence = cause?.confidence ?? null;
    const hasThirdCard =
      activeTab === "overview"
        ? analysis.otherPossibilities.length > 0
        : analysis.whatYouCanDo.length > 0;

    return (
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Card 1: Spectrogram */}
        <Reveal
          active={isRevealing}
          delay={REVEAL.recording}
          style={styles.card}
        >
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.headerIcon,
                { backgroundColor: "rgba(15, 152, 168, 0.12)" },
              ]}
            >
              <CheckCircle2 size={16} color={colors.primary} />
            </View>
            <Text style={styles.cardHeaderTitle}>Spectrogram</Text>
          </View>

          <View style={styles.cardBody}>
            <View style={styles.recordedRow}>
              <View style={styles.recordedInfo}>
                <Text style={styles.recordedTitle}>{analysis.title}</Text>
                <Text style={styles.recordedDate}>
                  {formatDate(analysis.createdAt)}
                </Text>
              </View>
              {spectrogram && !recording && (
                <View style={styles.durationBadge}>
                  <Text style={styles.durationText}>
                    {formatDuration(spectrogram.durationSec * 1000)}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.divider} />

            {recording ? (
              <RecordingPlayback recording={recording}>
                {renderSpectrogram}
              </RecordingPlayback>
            ) : (
              <>
                {recordingFailed && (
                  <Text style={[styles.bodyText, styles.recordingError]}>
                    {"We couldn't load the recording. "}
                    <Text style={styles.link} onPress={reloadRecording}>
                      Try again
                    </Text>
                  </Text>
                )}
                {renderSpectrogram()}
              </>
            )}
          </View>
        </Reveal>

        {/* Tab Bar */}
        <Reveal active={isRevealing} delay={REVEAL.tabs} style={styles.tabBar}>
          <Pressable
            style={[
              styles.tab,
              activeTab === "overview" ? styles.tabActive : styles.tabInactive,
            ]}
            onPress={() => handleTabChange("overview")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "overview" && styles.tabTextActive,
              ]}
            >
              Overview
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.tab,
              activeTab === "explanation"
                ? styles.tabActive
                : styles.tabInactive,
            ]}
            onPress={() => handleTabChange("explanation")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "explanation" && styles.tabTextActive,
              ]}
            >
              Explanation
            </Text>
          </Pressable>
        </Reveal>

        {/* Card 2: Most Likely Cause / Explanation */}
        <Reveal active={isRevealing} delay={REVEAL.cause} style={styles.card}>
          {activeTab === "overview" ? (
            <>
              <View style={styles.cardHeader}>
                <View
                  style={[
                    styles.headerIcon,
                    { backgroundColor: `${category.color}20` },
                  ]}
                >
                  <CategoryIcon size={16} color={category.color} />
                </View>
                <Text style={styles.cardHeaderTitle}>Most Likely Cause</Text>
              </View>

              <View style={styles.cardBody}>
                {isLoading ? (
                  <SkeletonContent />
                ) : (
                  <>
                    <View style={styles.causeTopRow}>
                      <View style={styles.causeLeft}>
                        <Text style={styles.causeLabel}>
                          {cause?.title ?? category.label}
                        </Text>
                        {!!cause?.description && (
                          <Text style={styles.causeMeta}>
                            {cause.description}
                          </Text>
                        )}
                      </View>
                      {confidence !== null && (
                        <View style={styles.causeRight}>
                          <CircularProgress
                            percentage={Math.round(confidence * 100)}
                            size={80}
                            strokeWidth={6}
                            color={category.color}
                            animated={isRevealing}
                            delay={REVEAL.confidence}
                          />
                        </View>
                      )}
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.confidenceTags}>
                      <View
                        style={[
                          styles.tag,
                          { backgroundColor: `${category.color}20` },
                        ]}
                      >
                        <Text
                          style={[styles.tagText, { color: category.color }]}
                        >
                          {category.label}
                        </Text>
                      </View>
                      {confidence !== null && (
                        <View style={[styles.tag, styles.confidenceTag]}>
                          <Text style={styles.tagText}>
                            {getConfidenceLabel(confidence)}
                          </Text>
                        </View>
                      )}
                    </View>
                  </>
                )}
              </View>
            </>
          ) : (
            <>
              <View style={styles.cardHeader}>
                <View
                  style={[
                    styles.headerIcon,
                    { backgroundColor: "rgba(15, 152, 168, 0.12)" },
                  ]}
                >
                  <Sparkles size={16} color={colors.primary} />
                </View>
                <Text style={styles.cardHeaderTitle}>Explanation</Text>
              </View>

              <View style={styles.cardBody}>
                {isLoading ? (
                  <SkeletonContent />
                ) : (
                  <Text style={styles.bodyText}>
                    {analysis.explanation ||
                      "There is no explanation for this recording."}
                  </Text>
                )}
              </View>
            </>
          )}
        </Reveal>

        {/* Card 3: Other Possibilities / What You Can Do */}
        {hasThirdCard && (
          <Reveal
            active={isRevealing}
            delay={REVEAL.others}
            style={styles.card}
          >
            {activeTab === "overview" ? (
              <>
                <View style={styles.cardHeader}>
                  <View
                    style={[
                      styles.headerIcon,
                      { backgroundColor: "rgba(107, 114, 128, 0.12)" },
                    ]}
                  >
                    <AlertCircle size={16} color={colors.text.secondary} />
                  </View>
                  <Text style={styles.cardHeaderTitle}>
                    Other Possibilities
                  </Text>
                </View>

                <View style={styles.cardBody}>
                  {isLoading ? (
                    <SkeletonContent />
                  ) : (
                    analysis.otherPossibilities.map((item, index) => {
                      const isExpanded = expandedItems.has(index);

                      return (
                        <Reveal
                          key={index}
                          active={isRevealing}
                          delay={REVEAL.otherItems + index * REVEAL_ITEM_STEP}
                        >
                          <Pressable
                            style={styles.accordionItem}
                            onPress={() => toggleItem(index)}
                          >
                            <View style={styles.accordionHeader}>
                              <View style={styles.accordionLeft}>
                                <View style={styles.bullet} />
                                <Text style={styles.accordionTitle}>
                                  {item.title}
                                </Text>
                                {item.confidence !== null && (
                                  <Text style={styles.accordionConfidence}>
                                    {Math.round(item.confidence * 100)}%
                                  </Text>
                                )}
                              </View>
                              <ChevronDown
                                size={18}
                                color={colors.text.tertiary}
                                style={[
                                  styles.chevronIcon,
                                  isExpanded && styles.chevronExpanded,
                                ]}
                              />
                            </View>
                            {isExpanded && (
                              <Text style={styles.accordionDetail}>
                                {item.description}
                              </Text>
                            )}
                          </Pressable>
                        </Reveal>
                      );
                    })
                  )}
                </View>
              </>
            ) : (
              <>
                <View style={styles.cardHeader}>
                  <View
                    style={[
                      styles.headerIcon,
                      { backgroundColor: "rgba(15, 152, 168, 0.12)" },
                    ]}
                  >
                    <Wrench size={16} color={colors.primary} />
                  </View>
                  <Text style={styles.cardHeaderTitle}>What You Can Do</Text>
                </View>

                <View style={styles.cardBody}>
                  {isLoading ? (
                    <SkeletonContent />
                  ) : (
                    <View style={styles.steps}>
                      {analysis.whatYouCanDo.map((step, index) => (
                        <View key={index} style={styles.step}>
                          <View style={[styles.bullet, styles.stepBullet]} />
                          <Text style={[styles.bodyText, styles.stepText]}>
                            {step}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </>
            )}
          </Reveal>
        )}
      </ScrollView>
    );
  };
  return (
    <SafeAreaView style={styles.safeArea}>
      <Reveal active={isRevealing} delay={0} style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={colors.text.primary} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Analysis</Text>
          <Text style={styles.headerSubtitle}>Detailed diagnosis report</Text>
        </View>
        <View style={styles.headerSpacer} />
      </Reveal>

      {renderBody()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surfaceSecondary,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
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

  headerSpacer: {
    width: 40,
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

  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },

  // Card
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },

  headerIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  cardHeaderTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    color: colors.text.primary,
  },

  cardBody: {
    padding: spacing.md,
  },

  // Recorded
  recordedRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },

  recordedInfo: {
    flex: 1,
  },

  recordedTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    color: colors.text.primary,
  },

  recordedDate: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 2,
  },

  durationBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceSecondary,
  },

  durationText: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: colors.text.secondary,
  },

  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.md,
  },

  axisRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },

  axisLabel: {
    fontFamily: fontFamilies.regular,
    fontSize: 10,
    color: colors.text.tertiary,
  },

  // Tab Bar
  tabBar: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },

  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    borderWidth: 1.5,
  },

  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  tabInactive: {
    backgroundColor: "transparent",
    borderColor: colors.border,
  },

  tabText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.text.secondary,
  },

  tabTextActive: {
    fontFamily: fontFamilies.bold,
    color: colors.text.inverse,
  },

  // Most Likely Cause
  causeTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },

  causeLeft: {
    flex: 1,
    marginRight: spacing.sm,
  },

  causeLabel: {
    fontFamily: fontFamilies.bold,
    fontSize: 16,
    color: colors.text.primary,
    marginBottom: 2,
  },

  causeMeta: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: colors.text.tertiary,
  },

  causeRight: {
    justifyContent: "center",
    alignItems: "center",
  },

  spectrogramLoading: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
  },

  recordingError: {
    marginBottom: spacing.md,
  },

  link: {
    fontFamily: fontFamilies.bold,
    color: colors.primary,
  },

  // Confidence tags
  confidenceTags: {
    flexDirection: "row",
    gap: spacing.sm,
  },

  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },

  confidenceTag: {
    backgroundColor: colors.surfaceSecondary,
  },

  tagText: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: colors.text.secondary,
  },

  // Body text
  bodyText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 22,
  },

  // Accordion
  accordionItem: {
    paddingVertical: spacing.sm,
  },

  accordionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  accordionLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  bullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primaryLight,
  },

  accordionConfidence: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: colors.text.tertiary,
    marginRight: spacing.sm,
  },

  steps: {
    gap: spacing.sm,
  },

  step: {
    flexDirection: "row",
    gap: spacing.sm,
  },

  stepBullet: {
    marginTop: 7,
  },

  stepText: {
    flex: 1,
  },

  accordionTitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.text.primary,
    flex: 1,
  },

  chevronIcon: {
    transform: [{ rotate: "0deg" }],
  },

  chevronExpanded: {
    transform: [{ rotate: "180deg" }],
  },

  accordionDetail: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 20,
    marginTop: spacing.sm,
    paddingLeft: spacing.md + 8,
  },

  // Skeleton
  skeletonContainer: {
    gap: spacing.sm,
  },

  skeletonBar: {
    borderRadius: radius.sm,
    backgroundColor: colors.border,
  },
});
