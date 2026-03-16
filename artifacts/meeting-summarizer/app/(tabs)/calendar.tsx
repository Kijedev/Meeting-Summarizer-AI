import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import {
  useMeetings,
  CalendarEvent,
} from "@/context/MeetingsContext";

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const {
    calendarEvents,
    hasCalendarPermission,
    requestCalendarPermission,
    syncCalendarEvents,
    importCalendarEvent,
    meetings,
  } = useMeetings();

  const [importing, setImporting] = useState<string | null>(null);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const importedEventIds = new Set(
    meetings.map((m) => m.title)
  );

  const handleRequestPermission = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const granted = await requestCalendarPermission();
    if (!granted) {
      Alert.alert(
        "Permission Denied",
        "Calendar access was denied. Please enable it in your device settings.",
        [{ text: "OK" }]
      );
    }
  };

  const handleImport = async (event: CalendarEvent) => {
    setImporting(event.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await importCalendarEvent(event);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert("Error", "Failed to import meeting from calendar.");
    } finally {
      setImporting(null);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getDuration = (startStr: string, endStr: string) => {
    const start = new Date(startStr);
    const end = new Date(endStr);
    const mins = Math.round((end.getTime() - start.getTime()) / 60000);
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    const remaining = mins % 60;
    return remaining > 0 ? `${hours}h ${remaining}m` : `${hours}h`;
  };

  const alreadyImported = (event: CalendarEvent) =>
    meetings.some((m) => m.title === event.title);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Calendar</Text>
          {hasCalendarPermission && (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                syncCalendarEvents();
              }}
              style={styles.syncBtn}
            >
              <Feather name="refresh-cw" size={18} color={Colors.primary} />
            </Pressable>
          )}
        </View>
        <Text style={styles.subtitle}>
          {hasCalendarPermission
            ? `${calendarEvents.length} events found`
            : "Connect your calendar to see upcoming meetings"}
        </Text>
      </View>

      {!hasCalendarPermission ? (
        <View style={styles.permissionContainer}>
          <View style={styles.permissionIcon}>
            <Feather name="calendar" size={40} color={Colors.primary} />
          </View>
          <Text style={styles.permissionTitle}>Calendar Access</Text>
          <Text style={styles.permissionText}>
            Allow access to automatically sync your calendar meetings and import
            them into MeetingAI
          </Text>

          <View style={styles.featureList}>
            {[
              "See upcoming meetings",
              "Import meeting details",
              "Auto-sync participants",
            ].map((feat) => (
              <View key={feat} style={styles.featureItem}>
                <Feather name="check" size={14} color={Colors.success} />
                <Text style={styles.featureText}>{feat}</Text>
              </View>
            ))}
          </View>

          <Pressable style={styles.permissionBtn} onPress={handleRequestPermission}>
            <Feather name="calendar" size={18} color="#fff" />
            <Text style={styles.permissionBtnText}>Connect Calendar</Text>
          </Pressable>
        </View>
      ) : calendarEvents.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="calendar" size={36} color={Colors.dark.textTertiary} />
          <Text style={styles.emptyTitle}>No upcoming events</Text>
          <Text style={styles.emptyText}>
            Events from the next 30 days will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={calendarEvents}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 100 },
          ]}
          renderItem={({ item }) => {
            const imported = alreadyImported(item);
            return (
              <View style={styles.eventCard}>
                <View style={styles.eventLeft}>
                  <View style={styles.eventDateBadge}>
                    <Text style={styles.eventDay}>
                      {new Date(item.startDate).getDate()}
                    </Text>
                    <Text style={styles.eventMonth}>
                      {new Date(item.startDate).toLocaleDateString("en-US", {
                        month: "short",
                      })}
                    </Text>
                  </View>
                </View>
                <View style={styles.eventInfo}>
                  <Text style={styles.eventTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <View style={styles.eventMeta}>
                    <Feather name="clock" size={11} color={Colors.dark.textTertiary} />
                    <Text style={styles.eventMetaText}>
                      {formatTime(item.startDate)} ·{" "}
                      {getDuration(item.startDate, item.endDate)}
                    </Text>
                  </View>
                  {item.attendees && item.attendees.length > 0 && (
                    <View style={styles.eventMeta}>
                      <Feather name="users" size={11} color={Colors.dark.textTertiary} />
                      <Text style={styles.eventMetaText} numberOfLines={1}>
                        {item.attendees.slice(0, 3).join(", ")}
                        {item.attendees.length > 3
                          ? ` +${item.attendees.length - 3}`
                          : ""}
                      </Text>
                    </View>
                  )}
                </View>
                <Pressable
                  style={[
                    styles.importBtn,
                    imported && styles.importBtnDone,
                    importing === item.id && styles.importBtnLoading,
                  ]}
                  onPress={() => !imported && handleImport(item)}
                  disabled={imported || importing === item.id}
                >
                  {imported ? (
                    <Feather name="check" size={16} color={Colors.success} />
                  ) : importing === item.id ? (
                    <Feather name="loader" size={16} color={Colors.primary} />
                  ) : (
                    <Feather name="download" size={16} color={Colors.primary} />
                  )}
                </Pressable>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    letterSpacing: -0.5,
  },
  syncBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: `${Colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
  permissionContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    gap: 16,
  },
  permissionIcon: {
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: `${Colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: `${Colors.primary}30`,
    marginBottom: 8,
  },
  permissionTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    textAlign: "center",
  },
  permissionText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  featureList: { gap: 12, width: "100%", paddingHorizontal: 16 },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  featureText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.text,
  },
  permissionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  permissionBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
  },
  list: { paddingTop: 12, paddingHorizontal: 16 },
  eventCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    gap: 12,
  },
  eventLeft: {},
  eventDateBadge: {
    width: 44,
    height: 50,
    borderRadius: 10,
    backgroundColor: Colors.dark.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  eventDay: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    lineHeight: 22,
  },
  eventMonth: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
    textTransform: "uppercase",
  },
  eventInfo: { flex: 1, gap: 4 },
  eventTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  eventMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  eventMetaText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textTertiary,
    flex: 1,
  },
  importBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: `${Colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: `${Colors.primary}30`,
  },
  importBtnDone: {
    backgroundColor: `${Colors.success}15`,
    borderColor: `${Colors.success}30`,
  },
  importBtnLoading: {
    opacity: 0.6,
  },
});
