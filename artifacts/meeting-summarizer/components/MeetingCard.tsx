import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  useColorScheme,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { Meeting } from "@/context/MeetingsContext";

interface MeetingCardProps {
  meeting: Meeting;
  onPress: () => void;
  onDelete?: () => void;
}

function getStatusColor(status: string): string {
  switch (status) {
    case "summarized": return Colors.success;
    case "transcribed": return Colors.primary;
    case "recording": return Colors.warning;
    default: return Colors.dark.textTertiary;
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case "summarized": return "Summarized";
    case "transcribed": return "Transcribed";
    case "recording": return "Recording";
    default: return "Scheduled";
  }
}

function getStatusIcon(status: string): string {
  switch (status) {
    case "summarized": return "check-circle";
    case "transcribed": return "file-text";
    case "recording": return "mic";
    default: return "calendar";
  }
}

export function MeetingCard({ meeting, onPress, onDelete }: MeetingCardProps) {
  const date = new Date(meeting.scheduledAt);
  const dateStr = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timeStr = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const statusColor = getStatusColor(meeting.status);
  const statusLabel = getStatusLabel(meeting.status);
  const statusIcon = getStatusIcon(meeting.status);

  const participants = meeting.participants
    ? meeting.participants
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.header}>
        <View style={styles.dateContainer}>
          <View style={styles.dateBadge}>
            <Text style={styles.dateDay}>
              {date.toLocaleDateString("en-US", { day: "numeric" })}
            </Text>
            <Text style={styles.dateMonth}>
              {date.toLocaleDateString("en-US", { month: "short" })}
            </Text>
          </View>
        </View>
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>
            {meeting.title}
          </Text>
          <View style={styles.meta}>
            <Feather name="clock" size={12} color={Colors.dark.textSecondary} />
            <Text style={styles.metaText}>{timeStr}</Text>
            <Text style={styles.metaDot}>·</Text>
            <Feather name="clock" size={12} color={Colors.dark.textSecondary} />
            <Text style={styles.metaText}>{meeting.duration}min</Text>
          </View>
        </View>
        <View
          style={[styles.statusBadge, { backgroundColor: `${statusColor}20` }]}
        >
          <Feather
            name={statusIcon as any}
            size={10}
            color={statusColor}
          />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {statusLabel}
          </Text>
        </View>
      </View>

      {participants.length > 0 && (
        <View style={styles.participants}>
          <Feather name="users" size={12} color={Colors.dark.textTertiary} />
          <Text style={styles.participantsText} numberOfLines={1}>
            {participants.slice(0, 3).join(", ")}
            {participants.length > 3 ? ` +${participants.length - 3}` : ""}
          </Text>
        </View>
      )}

      {meeting.summary && (
        <Text style={styles.summary} numberOfLines={2}>
          {meeting.summary}
        </Text>
      )}

      <View style={styles.footer}>
        <View style={styles.footerLeft}>
          {meeting.keyPoints && (
            <View style={styles.chip}>
              <Feather name="list" size={10} color={Colors.primary} />
              <Text style={styles.chipText}>Key Points</Text>
            </View>
          )}
          {meeting.actionItems && (
            <View style={styles.chip}>
              <Feather name="check-square" size={10} color={Colors.success} />
              <Text style={[styles.chipText, { color: Colors.success }]}>
                Actions
              </Text>
            </View>
          )}
        </View>
        {onDelete && (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onDelete();
            }}
            hitSlop={12}
          >
            <Feather name="trash-2" size={16} color={Colors.dark.textTertiary} />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    gap: 12,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  dateContainer: {},
  dateBadge: {
    width: 44,
    height: 50,
    backgroundColor: Colors.dark.surface,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  dateDay: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    lineHeight: 22,
  },
  dateMonth: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
    lineHeight: 20,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
  metaDot: {
    fontSize: 12,
    color: Colors.dark.textTertiary,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  statusText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
  },
  participants: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  participantsText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textTertiary,
    flex: 1,
  },
  summary: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 18,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerLeft: {
    flexDirection: "row",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: `${Colors.primary}15`,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  chipText: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
  },
});
