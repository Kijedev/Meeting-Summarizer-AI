import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  Share,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import Colors from "@/constants/colors";
import { useMeetings, Meeting } from "@/context/MeetingsContext";
import { RecordingModal } from "@/components/RecordingModal";

type TabType = "summary" | "transcript" | "actions";

export default function MeetingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { meetings, deleteMeeting, refreshMeetings } = useMeetings();
  const [tab, setTab] = useState<TabType>("summary");
  const [showRecording, setShowRecording] = useState(false);

  const meeting = meetings.find((m) => m.id === parseInt(id || "0"));

  useEffect(() => {
    refreshMeetings();
  }, [id]);

  if (!meeting) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>Meeting not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const handleDelete = () => {
    Alert.alert("Delete Meeting", "Are you sure you want to delete this meeting?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteMeeting(meeting.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.back();
        },
      },
    ]);
  };

  const handleShare = async () => {
    if (!meeting.summary) return;
    const content = `📋 ${meeting.title}
📅 ${new Date(meeting.scheduledAt).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
👥 ${meeting.participants}

📝 SUMMARY
${meeting.summary}

${meeting.keyPoints ? `\n🎯 KEY POINTS\n${meeting.keyPoints}` : ""}
${meeting.actionItems ? `\n✅ ACTION ITEMS\n${meeting.actionItems}` : ""}`;

    try {
      await Share.share({ message: content, title: meeting.title });
    } catch (e) {}
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });

  const formatTime = (dateStr: string) =>
    new Date(dateStr).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "summarized": return Colors.success;
      case "transcribed": return Colors.primary;
      case "recording": return Colors.warning;
      default: return Colors.dark.textTertiary;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "summarized": return "Summarized";
      case "transcribed": return "Transcribed";
      case "recording": return "Recording";
      default: return "Scheduled";
    }
  };

  const keyPointsList = meeting.keyPoints
    ? meeting.keyPoints
        .split("\n")
        .map((p) => p.replace(/^•\s*/, "").trim())
        .filter(Boolean)
    : [];

  const actionItemsList = meeting.actionItems
    ? meeting.actionItems
        .split("\n")
        .map((a) => a.replace(/^•\s*/, "").trim())
        .filter(Boolean)
    : [];

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={12}
        >
          <Feather name="chevron-left" size={24} color={Colors.dark.text} />
        </Pressable>
        <View style={styles.headerActions}>
          {meeting.summary && (
            <Pressable onPress={handleShare} style={styles.actionBtn} hitSlop={8}>
              <Feather name="share" size={18} color={Colors.dark.textSecondary} />
            </Pressable>
          )}
          {meeting.status === "scheduled" && (
            <Pressable
              onPress={() => setShowRecording(true)}
              style={[styles.actionBtn, styles.recordBtn]}
            >
              <Feather name="mic" size={16} color="#fff" />
              <Text style={styles.recordBtnText}>Record</Text>
            </Pressable>
          )}
          <Pressable onPress={handleDelete} style={styles.actionBtn} hitSlop={8}>
            <Feather name="trash-2" size={18} color={Colors.danger} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
      >
        <View style={styles.meetingHeader}>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: `${getStatusColor(meeting.status)}20` },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: getStatusColor(meeting.status) },
              ]}
            />
            <Text
              style={[
                styles.statusPillText,
                { color: getStatusColor(meeting.status) },
              ]}
            >
              {getStatusLabel(meeting.status)}
            </Text>
          </View>
          <Text style={styles.meetingTitle}>{meeting.title}</Text>
          <View style={styles.metaGrid}>
            <View style={styles.metaItem}>
              <Feather name="calendar" size={14} color={Colors.dark.textTertiary} />
              <Text style={styles.metaText}>{formatDate(meeting.scheduledAt)}</Text>
            </View>
            <View style={styles.metaItem}>
              <Feather name="clock" size={14} color={Colors.dark.textTertiary} />
              <Text style={styles.metaText}>
                {formatTime(meeting.scheduledAt)} · {meeting.duration}min
              </Text>
            </View>
            {meeting.participants && (
              <View style={styles.metaItem}>
                <Feather name="users" size={14} color={Colors.dark.textTertiary} />
                <Text style={styles.metaText} numberOfLines={2}>
                  {meeting.participants}
                </Text>
              </View>
            )}
            {meeting.language && meeting.language !== "en" && (
              <View style={styles.metaItem}>
                <Feather name="globe" size={14} color={Colors.dark.textTertiary} />
                <Text style={styles.metaText}>{meeting.language.toUpperCase()}</Text>
              </View>
            )}
          </View>
        </View>

        {meeting.status === "scheduled" && (
          <View style={styles.noContentCard}>
            <View style={styles.noContentIcon}>
              <Feather name="mic" size={28} color={Colors.primary} />
            </View>
            <Text style={styles.noContentTitle}>Ready to Record</Text>
            <Text style={styles.noContentText}>
              Start recording this meeting to get an AI-generated transcript and
              summary
            </Text>
            <Pressable
              style={styles.startRecordBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setShowRecording(true);
              }}
            >
              <Feather name="mic" size={16} color="#fff" />
              <Text style={styles.startRecordBtnText}>Start Recording</Text>
            </Pressable>
          </View>
        )}

        {(meeting.summary || meeting.transcript || meeting.actionItems) && (
          <>
            <View style={styles.tabs}>
              {(["summary", "transcript", "actions"] as TabType[]).map((t) => (
                <Pressable
                  key={t}
                  style={[styles.tab, tab === t && styles.tabActive]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setTab(t);
                  }}
                >
                  <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                    {t === "summary"
                      ? "Summary"
                      : t === "transcript"
                      ? "Transcript"
                      : "Actions"}
                  </Text>
                </Pressable>
              ))}
            </View>

            {tab === "summary" && (
              <View style={styles.tabContent}>
                {meeting.summary && (
                  <View style={styles.contentBlock}>
                    <Text style={styles.blockTitle}>Summary</Text>
                    <Text style={styles.summaryText}>{meeting.summary}</Text>
                  </View>
                )}

                {keyPointsList.length > 0 && (
                  <View style={styles.contentBlock}>
                    <Text style={styles.blockTitle}>Key Points</Text>
                    <View style={styles.bulletList}>
                      {keyPointsList.map((point, i) => (
                        <View key={i} style={styles.bulletItem}>
                          <View style={styles.bullet} />
                          <Text style={styles.bulletText}>{point}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            )}

            {tab === "transcript" && (
              <View style={styles.tabContent}>
                <View style={styles.contentBlock}>
                  <Text style={styles.blockTitle}>Full Transcript</Text>
                  {meeting.transcript ? (
                    <Text style={styles.transcriptText}>{meeting.transcript}</Text>
                  ) : (
                    <Text style={styles.emptyText}>No transcript available</Text>
                  )}
                </View>
              </View>
            )}

            {tab === "actions" && (
              <View style={styles.tabContent}>
                {actionItemsList.length > 0 ? (
                  <View style={styles.contentBlock}>
                    <Text style={styles.blockTitle}>Action Items</Text>
                    <View style={styles.actionList}>
                      {actionItemsList.map((item, i) => (
                        <View key={i} style={styles.actionItem}>
                          <View style={styles.checkbox}>
                            <Feather name="square" size={18} color={Colors.dark.border} />
                          </View>
                          <Text style={styles.actionText}>{item}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : (
                  <View style={styles.emptyActions}>
                    <Feather
                      name="check-square"
                      size={32}
                      color={Colors.dark.textTertiary}
                    />
                    <Text style={styles.emptyTitle}>No action items</Text>
                    <Text style={styles.emptyText}>
                      Action items from this meeting will appear here
                    </Text>
                  </View>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {showRecording && (
        <RecordingModal
          visible={showRecording}
          meeting={meeting}
          onClose={() => setShowRecording(false)}
          onComplete={(updated) => {
            setShowRecording(false);
            refreshMeetings();
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  notFound: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: Colors.dark.background,
  },
  notFoundText: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  backText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.dark.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  actionBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.dark.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  recordBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    width: "auto",
    backgroundColor: Colors.danger,
    borderColor: Colors.danger,
    gap: 6,
  },
  recordBtnText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, gap: 20 },
  meetingHeader: { gap: 12 },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusPillText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
  },
  meetingTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  metaGrid: { gap: 8 },
  metaItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  metaText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    flex: 1,
    lineHeight: 20,
  },
  noContentCard: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    padding: 28,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  noContentIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: `${Colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: `${Colors.primary}25`,
    marginBottom: 4,
  },
  noContentTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
  },
  noContentText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  startRecordBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.danger,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 4,
    shadowColor: Colors.danger,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  startRecordBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: Colors.dark.surface,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
  },
  tabTextActive: {
    color: Colors.dark.text,
    fontFamily: "Inter_600SemiBold",
  },
  tabContent: { gap: 16 },
  contentBlock: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  blockTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  summaryText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.text,
    lineHeight: 24,
  },
  transcriptText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 22,
  },
  bulletList: { gap: 10 },
  bulletItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginTop: 7,
  },
  bulletText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.text,
    lineHeight: 20,
    flex: 1,
  },
  actionList: { gap: 12 },
  actionItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  checkbox: {
    marginTop: 1,
  },
  actionText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.text,
    lineHeight: 22,
    flex: 1,
  },
  emptyActions: {
    alignItems: "center",
    paddingVertical: 48,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
  },
});
