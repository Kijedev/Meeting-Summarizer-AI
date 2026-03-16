import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  TextInput,
  ScrollView,
  Alert,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useMeetings } from "@/context/MeetingsContext";

interface CreateMeetingModalProps {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
}

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "pt", label: "Portuguese" },
  { code: "it", label: "Italian" },
  { code: "zh", label: "Chinese" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "ar", label: "Arabic" },
];

const DURATIONS = [15, 30, 45, 60, 90, 120];

export function CreateMeetingModal({
  visible,
  onClose,
  onCreated,
}: CreateMeetingModalProps) {
  const { createMeeting } = useMeetings();
  const [title, setTitle] = useState("");
  const [participants, setParticipants] = useState("");
  const [duration, setDuration] = useState(60);
  const [language, setLanguage] = useState("en");
  const [isLoading, setIsLoading] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert("Required", "Please enter a meeting title.");
      return;
    }
    setIsLoading(true);
    try {
      await createMeeting({
        title: title.trim(),
        scheduledAt: scheduledDate.toISOString(),
        duration,
        participants: participants.trim(),
        language,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onCreated();
      resetForm();
    } catch (e) {
      Alert.alert("Error", "Failed to create meeting. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setTitle("");
    setParticipants("");
    setDuration(60);
    setLanguage("en");
    setScheduledDate(new Date());
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const adjustDate = (field: string, delta: number) => {
    const d = new Date(scheduledDate);
    if (field === "day") d.setDate(d.getDate() + delta);
    if (field === "hour") d.setHours(d.getHours() + delta);
    if (field === "minute") d.setMinutes(d.getMinutes() + delta);
    setScheduledDate(d);
  };

  const dateStr = scheduledDate.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timeStr = scheduledDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={handleClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>Cancel</Text>
          </Pressable>
          <Text style={styles.headerTitle}>New Meeting</Text>
          <Pressable
            onPress={handleCreate}
            style={[styles.createBtn, isLoading && styles.createBtnDisabled]}
            disabled={isLoading}
          >
            <Text style={styles.createBtnText}>
              {isLoading ? "Creating..." : "Create"}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.form}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.section}>
            <Text style={styles.label}>Title</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Meeting title"
              placeholderTextColor={Colors.dark.textTertiary}
              autoFocus
              returnKeyType="next"
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Date & Time</Text>
            <View style={styles.dateTimeRow}>
              <View style={styles.dateTimeControl}>
                <Pressable
                  onPress={() => adjustDate("day", -1)}
                  hitSlop={8}
                  style={styles.arrowBtn}
                >
                  <Feather name="chevron-left" size={20} color={Colors.dark.textSecondary} />
                </Pressable>
                <Text style={styles.dateText}>{dateStr}</Text>
                <Pressable
                  onPress={() => adjustDate("day", 1)}
                  hitSlop={8}
                  style={styles.arrowBtn}
                >
                  <Feather name="chevron-right" size={20} color={Colors.dark.textSecondary} />
                </Pressable>
              </View>
              <View style={styles.timeControl}>
                <Pressable
                  onPress={() => adjustDate("hour", -1)}
                  hitSlop={8}
                  style={styles.arrowBtn}
                >
                  <Feather name="chevron-left" size={16} color={Colors.dark.textSecondary} />
                </Pressable>
                <Text style={styles.timeText}>{timeStr}</Text>
                <Pressable
                  onPress={() => adjustDate("hour", 1)}
                  hitSlop={8}
                  style={styles.arrowBtn}
                >
                  <Feather name="chevron-right" size={16} color={Colors.dark.textSecondary} />
                </Pressable>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Duration</Text>
            <View style={styles.durationGrid}>
              {DURATIONS.map((d) => (
                <Pressable
                  key={d}
                  style={[
                    styles.durationBtn,
                    duration === d && styles.durationBtnActive,
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setDuration(d);
                  }}
                >
                  <Text
                    style={[
                      styles.durationText,
                      duration === d && styles.durationTextActive,
                    ]}
                  >
                    {d < 60 ? `${d}m` : `${d / 60}h`}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Participants</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={participants}
              onChangeText={setParticipants}
              placeholder="Names separated by comma"
              placeholderTextColor={Colors.dark.textTertiary}
              multiline
              numberOfLines={2}
              returnKeyType="next"
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Meeting Language</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.languageRow}
            >
              {LANGUAGES.map((lang) => (
                <Pressable
                  key={lang.code}
                  style={[
                    styles.langBtn,
                    language === lang.code && styles.langBtnActive,
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setLanguage(lang.code);
                  }}
                >
                  <Text
                    style={[
                      styles.langText,
                      language === lang.code && styles.langTextActive,
                    ]}
                  >
                    {lang.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  closeBtn: { paddingVertical: 4 },
  closeBtnText: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  createBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 10,
  },
  createBtnDisabled: { opacity: 0.5 },
  createBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  form: { flex: 1, paddingHorizontal: 20 },
  section: { marginTop: 24, gap: 10 },
  label: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.text,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  textArea: {
    paddingTop: 14,
    minHeight: 72,
    textAlignVertical: "top",
  },
  dateTimeRow: {
    gap: 10,
  },
  dateTimeControl: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    justifyContent: "space-between",
  },
  timeControl: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    justifyContent: "space-between",
  },
  arrowBtn: {
    padding: 4,
  },
  dateText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.text,
    flex: 1,
    textAlign: "center",
  },
  timeText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.text,
    flex: 1,
    textAlign: "center",
  },
  durationGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  durationBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.dark.card,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  durationBtnActive: {
    backgroundColor: `${Colors.primary}20`,
    borderColor: Colors.primary,
  },
  durationText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
  },
  durationTextActive: {
    color: Colors.primary,
    fontFamily: "Inter_600SemiBold",
  },
  languageRow: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 4,
  },
  langBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.dark.card,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  langBtnActive: {
    backgroundColor: `${Colors.primary}20`,
    borderColor: Colors.primary,
  },
  langText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
  langTextActive: {
    color: Colors.primary,
    fontFamily: "Inter_500Medium",
  },
});
