import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { useMeetings, Meeting } from "@/context/MeetingsContext";
import { MeetingCard } from "@/components/MeetingCard";
import { CreateMeetingModal } from "@/components/CreateMeetingModal";
import { RecordingModal } from "@/components/RecordingModal";

type FilterTab = "all" | "scheduled" | "summarized";

export default function MeetingsScreen() {
  const insets = useSafeAreaInsets();
  const { meetings, isLoading, refreshMeetings, deleteMeeting } = useMeetings();
  const [filter, setFilter] = useState<FilterTab>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [recordingMeeting, setRecordingMeeting] = useState<Meeting | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const filteredMeetings = meetings.filter((m) => {
    if (filter === "all") return true;
    if (filter === "scheduled") return m.status === "scheduled" || m.status === "recording";
    if (filter === "summarized") return m.status === "summarized" || m.status === "transcribed";
    return true;
  });

  const sortedMeetings = [...filteredMeetings].sort(
    (a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()
  );

  const handleDelete = useCallback(
    (id: number) => {
      Alert.alert("Delete Meeting", "Are you sure you want to delete this meeting?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteMeeting(id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]);
    },
    [deleteMeeting]
  );

  const handleMeetingPress = (meeting: Meeting) => {
    if (meeting.status === "scheduled") {
      setRecordingMeeting(meeting);
    } else {
      router.push({ pathname: "/meeting/[id]", params: { id: meeting.id.toString() } });
    }
  };

  const upcomingCount = meetings.filter(
    (m) => new Date(m.scheduledAt) > new Date() && m.status === "scheduled"
  ).length;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>MeetingAI</Text>
            {upcomingCount > 0 && (
              <Text style={styles.subGreeting}>
                {upcomingCount} upcoming meeting{upcomingCount !== 1 ? "s" : ""}
              </Text>
            )}
          </View>
          <Pressable
            style={styles.addBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowCreate(true);
            }}
          >
            <Feather name="plus" size={22} color={Colors.dark.text} />
          </Pressable>
        </View>

        <View style={styles.filterRow}>
          {(["all", "scheduled", "summarized"] as FilterTab[]).map((tab) => (
            <Pressable
              key={tab}
              style={[styles.filterBtn, filter === tab && styles.filterBtnActive]}
              onPress={() => {
                Haptics.selectionAsync();
                setFilter(tab);
              }}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === tab && styles.filterTextActive,
                ]}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={sortedMeetings}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 80 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refreshMeetings}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Feather name="mic-off" size={32} color={Colors.dark.textTertiary} />
            </View>
            <Text style={styles.emptyTitle}>No meetings yet</Text>
            <Text style={styles.emptyText}>
              Create a meeting to start recording and summarizing
            </Text>
            <Pressable
              style={styles.emptyBtn}
              onPress={() => setShowCreate(true)}
            >
              <Feather name="plus" size={16} color="#fff" />
              <Text style={styles.emptyBtnText}>New Meeting</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => (
          <MeetingCard
            meeting={item}
            onPress={() => handleMeetingPress(item)}
            onDelete={() => handleDelete(item.id)}
          />
        )}
      />

      <CreateMeetingModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => {
          setShowCreate(false);
          refreshMeetings();
        }}
      />

      {recordingMeeting && (
        <RecordingModal
          visible={true}
          meeting={recordingMeeting}
          onClose={() => setRecordingMeeting(null)}
          onComplete={(updatedMeeting) => {
            setRecordingMeeting(null);
            router.push({
              pathname: "/meeting/[id]",
              params: { id: updatedMeeting.id.toString() },
            });
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 16,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  greeting: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    letterSpacing: -0.5,
  },
  subGreeting: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.dark.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: Colors.dark.card,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  filterBtnActive: {
    backgroundColor: `${Colors.primary}20`,
    borderColor: Colors.primary,
  },
  filterText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
  },
  filterTextActive: {
    color: Colors.primary,
    fontFamily: "Inter_600SemiBold",
  },
  list: {
    paddingTop: 12,
  },
  empty: {
    alignItems: "center",
    paddingTop: 80,
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: Colors.dark.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.dark.border,
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  emptyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  emptyBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
});
