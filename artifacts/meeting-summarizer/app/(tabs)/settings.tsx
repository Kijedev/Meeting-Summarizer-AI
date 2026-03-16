import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  Platform,
  Alert,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import {
  useMeetings,
} from "@/context/MeetingsContext";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { meetings, hasCalendarPermission, requestCalendarPermission } = useMeetings();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const summaryCount = meetings.filter(
    (m) => m.status === "summarized"
  ).length;
  const totalMinutes = meetings.reduce((sum, m) => sum + (m.duration || 0), 0);
  const hoursRecorded = Math.floor(totalMinutes / 60);

  const openSettings = async () => {
    if (Platform.OS !== "web") {
      try {
        await Linking.openSettings();
      } catch (e) {}
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 16, paddingBottom: insets.bottom + 100 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Settings</Text>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{meetings.length}</Text>
          <Text style={styles.statLabel}>Total Meetings</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{summaryCount}</Text>
          <Text style={styles.statLabel}>Summarized</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{hoursRecorded}h</Text>
          <Text style={styles.statLabel}>Recorded</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Permissions</Text>
      <View style={styles.section}>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <View style={[styles.settingIcon, { backgroundColor: `${Colors.danger}20` }]}>
              <Feather name="mic" size={18} color={Colors.danger} />
            </View>
            <View>
              <Text style={styles.settingLabel}>Microphone</Text>
              <Text style={styles.settingSubtitle}>Required for recording</Text>
            </View>
          </View>
          <Pressable
            onPress={openSettings}
            style={styles.permissionStatus}
          >
            <Text style={styles.permissionStatusText}>Manage</Text>
            <Feather name="chevron-right" size={14} color={Colors.dark.textTertiary} />
          </Pressable>
        </View>

        <View style={styles.divider} />

        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <View style={[styles.settingIcon, { backgroundColor: `${Colors.primary}20` }]}>
              <Feather name="calendar" size={18} color={Colors.primary} />
            </View>
            <View>
              <Text style={styles.settingLabel}>Calendar</Text>
              <Text style={styles.settingSubtitle}>
                {hasCalendarPermission ? "Connected" : "Not connected"}
              </Text>
            </View>
          </View>
          {hasCalendarPermission ? (
            <View style={styles.badge}>
              <Feather name="check" size={12} color={Colors.success} />
              <Text style={[styles.badgeText, { color: Colors.success }]}>Active</Text>
            </View>
          ) : (
            <Pressable
              style={styles.connectBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                requestCalendarPermission();
              }}
            >
              <Text style={styles.connectBtnText}>Connect</Text>
            </Pressable>
          )}
        </View>
      </View>

      <Text style={styles.sectionTitle}>AI Processing</Text>
      <View style={styles.section}>
        <View style={styles.aiFeatureRow}>
          <View style={[styles.settingIcon, { backgroundColor: `${Colors.accent}20` }]}>
            <Feather name="zap" size={18} color={Colors.accent} />
          </View>
          <View style={styles.aiFeatureInfo}>
            <Text style={styles.settingLabel}>Transcription</Text>
            <Text style={styles.settingSubtitle}>Powered by OpenAI Whisper</Text>
          </View>
          <View style={styles.badge}>
            <View style={styles.activeDot} />
            <Text style={[styles.badgeText, { color: Colors.success }]}>Active</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.aiFeatureRow}>
          <View style={[styles.settingIcon, { backgroundColor: `${Colors.primary}20` }]}>
            <Feather name="cpu" size={18} color={Colors.primary} />
          </View>
          <View style={styles.aiFeatureInfo}>
            <Text style={styles.settingLabel}>AI Summary</Text>
            <Text style={styles.settingSubtitle}>Powered by GPT-5.2</Text>
          </View>
          <View style={styles.badge}>
            <View style={styles.activeDot} />
            <Text style={[styles.badgeText, { color: Colors.success }]}>Active</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.aiFeatureRow}>
          <View style={[styles.settingIcon, { backgroundColor: `${Colors.warning}20` }]}>
            <Feather name="globe" size={18} color={Colors.warning} />
          </View>
          <View style={styles.aiFeatureInfo}>
            <Text style={styles.settingLabel}>Multi-language</Text>
            <Text style={styles.settingSubtitle}>10+ languages supported</Text>
          </View>
          <View style={styles.badge}>
            <View style={styles.activeDot} />
            <Text style={[styles.badgeText, { color: Colors.success }]}>Active</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>About</Text>
      <View style={styles.section}>
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>Version</Text>
          <Text style={styles.settingValue}>1.0.0</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>AI Provider</Text>
          <Text style={styles.settingValue}>OpenAI</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>Platform</Text>
          <Text style={styles.settingValue}>{Platform.OS}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  content: { paddingHorizontal: 20, gap: 0 },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    letterSpacing: -0.5,
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 32,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.dark.card,
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.dark.border,
    gap: 4,
  },
  statValue: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
    marginTop: 8,
  },
  section: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    marginBottom: 24,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  settingLabel: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.text,
  },
  settingSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
  settingValue: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.dark.border,
    marginHorizontal: 16,
  },
  permissionStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  permissionStatusText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: `${Colors.success}15`,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  connectBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  connectBtnText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  aiFeatureRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
  },
  aiFeatureInfo: {
    flex: 1,
    gap: 2,
  },
});
