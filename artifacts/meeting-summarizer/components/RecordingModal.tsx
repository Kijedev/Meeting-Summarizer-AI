import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Alert,
  Animated,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useMeetings, Meeting } from "@/context/MeetingsContext";

interface RecordingModalProps {
  visible: boolean;
  meeting: Meeting;
  onClose: () => void;
  onComplete: (meeting: Meeting) => void;
}

type RecordingState = "idle" | "recording" | "paused" | "processing";

export function RecordingModal({
  visible,
  meeting,
  onClose,
  onComplete,
}: RecordingModalProps) {
  const { transcribeMeeting } = useMeetings();
  const [recordingState, setRecordingState] = useState<RecordingState>("idle");
  const [duration, setDuration] = useState(0);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const recordingRef = useRef<any>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const waveAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    checkPermission();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (recordingState === "recording") {
      startPulse();
      startTimer();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  }, [recordingState]);

  const startPulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const startTimer = () => {
    timerRef.current = setInterval(() => {
      setDuration((d) => d + 1);
    }, 1000);
  };

  const checkPermission = async () => {
    try {
      if (Platform.OS === "web") {
        setHasPermission(true);
        return;
      }
      const { Audio } = await import("expo-av");
      const { status } = await Audio.getPermissionsAsync();
      setHasPermission(status === "granted");
    } catch (e) {
      setHasPermission(false);
    }
  };

  const requestPermission = async () => {
    try {
      if (Platform.OS === "web") {
        setHasPermission(true);
        return;
      }
      const { Audio } = await import("expo-av");
      const { status } = await Audio.requestPermissionsAsync();
      setHasPermission(status === "granted");
    } catch (e) {
      setHasPermission(false);
    }
  };

  const startRecording = async () => {
    try {
      if (Platform.OS === "web") {
        setRecordingState("recording");
        setDuration(0);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        return;
      }

      const { Audio } = await import("expo-av");

      // Always request permission before recording — this prompts the user if not yet granted
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== "granted") {
        setHasPermission(false);
        Alert.alert(
          "Microphone Permission Required",
          "Please grant microphone access to record your meeting.",
          [{ text: "OK" }]
        );
        return;
      }
      setHasPermission(true);

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setRecordingState("recording");
      setDuration(0);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch (e) {
      console.error("Failed to start recording:", e);
      Alert.alert("Error", "Failed to start recording. Please try again.");
    }
  };

  const stopRecording = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setRecordingState("processing");

      if (timerRef.current) clearInterval(timerRef.current);

      if (Platform.OS === "web" || !recordingRef.current) {
        await processTranscription(undefined, "Meeting recorded on web. Audio transcription not available in browser.");
        return;
      }

      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;

      await processTranscription(uri);
    } catch (e) {
      console.error("Failed to stop recording:", e);
      setRecordingState("idle");
      Alert.alert("Error", "Failed to process recording. Please try again.");
    }
  };

  const processTranscription = async (uri?: string, fallbackTranscript?: string) => {
    try {
      const updated = await transcribeMeeting(meeting.id, uri, fallbackTranscript);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onComplete(updated);
    } catch (e) {
      console.error("Transcription error:", e);
      setRecordingState("idle");
      Alert.alert("Error", "Failed to transcribe audio. Please try again.");
    }
  };

  const formatDuration = (secs: number): string => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    }
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
            <Feather name="x" size={22} color={Colors.dark.textSecondary} />
          </Pressable>
          <Text style={styles.headerTitle}>Record Meeting</Text>
          <View style={{ width: 36 }} />
        </View>

        <View style={styles.meetingInfo}>
          <Text style={styles.meetingTitle}>{meeting.title}</Text>
          <Text style={styles.meetingDate}>
            {new Date(meeting.scheduledAt).toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </Text>
        </View>

        <View style={styles.recordingArea}>
          {recordingState === "processing" ? (
            <View style={styles.processingContainer}>
              <View style={styles.processingCircle}>
                <Feather name="zap" size={36} color={Colors.primary} />
              </View>
              <Text style={styles.processingTitle}>Processing...</Text>
              <Text style={styles.processingSubtitle}>
                Transcribing and summarizing with AI
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.timerContainer}>
                <Text style={styles.timer}>{formatDuration(duration)}</Text>
                {recordingState === "recording" && (
                  <View style={styles.liveIndicator}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveText}>LIVE</Text>
                  </View>
                )}
              </View>

              <View style={styles.waveContainer}>
                {[...Array(12)].map((_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.waveBar,
                      {
                        height: recordingState === "recording"
                          ? Math.random() * 32 + 8
                          : 8,
                        backgroundColor:
                          recordingState === "recording"
                            ? Colors.primary
                            : Colors.dark.border,
                      },
                    ]}
                  />
                ))}
              </View>
            </>
          )}
        </View>

        {hasPermission === false ? (
          <View style={styles.permissionContainer}>
            <Feather name="mic-off" size={40} color={Colors.dark.textTertiary} />
            <Text style={styles.permissionTitle}>Microphone Access Needed</Text>
            <Text style={styles.permissionText}>
              Grant microphone permission to record your meeting audio
            </Text>
            <Pressable
              style={styles.permissionBtn}
              onPress={requestPermission}
            >
              <Text style={styles.permissionBtnText}>Grant Permission</Text>
            </Pressable>
          </View>
        ) : recordingState === "idle" ? (
          <View style={styles.controls}>
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <Pressable
                style={styles.recordBtn}
                onPress={startRecording}
              >
                <View style={styles.recordBtnInner}>
                  <Feather name="mic" size={28} color="#fff" />
                </View>
              </Pressable>
            </Animated.View>
            <Text style={styles.controlHint}>Tap to start recording</Text>
          </View>
        ) : recordingState === "recording" ? (
          <View style={styles.controls}>
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <Pressable
                style={[styles.recordBtn, styles.recordingBtn]}
                onPress={stopRecording}
              >
                <View style={styles.stopBtnInner} />
              </Pressable>
            </Animated.View>
            <Text style={styles.controlHint}>Tap to stop and transcribe</Text>
          </View>
        ) : (
          <View style={styles.controls}>
            <View style={[styles.recordBtn, styles.processingBtn]}>
              <Feather name="loader" size={28} color={Colors.primary} />
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 48,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 32,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.dark.surface,
    borderRadius: 10,
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  meetingInfo: {
    alignItems: "center",
    marginBottom: 48,
    gap: 8,
  },
  meetingTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    textAlign: "center",
  },
  meetingDate: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
  },
  recordingArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 32,
  },
  timerContainer: {
    alignItems: "center",
    gap: 8,
  },
  timer: {
    fontSize: 56,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    letterSpacing: -2,
  },
  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: `${Colors.danger}20`,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.danger,
  },
  liveText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: Colors.danger,
    letterSpacing: 1,
  },
  waveContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 50,
  },
  waveBar: {
    width: 4,
    borderRadius: 2,
    transition: "height 0.1s",
  },
  processingContainer: {
    alignItems: "center",
    gap: 16,
  },
  processingCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: `${Colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: `${Colors.primary}30`,
  },
  processingTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
  },
  processingSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
  },
  controls: {
    alignItems: "center",
    gap: 16,
  },
  recordBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.danger,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.danger,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  recordBtnInner: {
    alignItems: "center",
    justifyContent: "center",
  },
  recordingBtn: {
    backgroundColor: Colors.dark.card,
    borderWidth: 2,
    borderColor: Colors.danger,
  },
  stopBtnInner: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: Colors.danger,
  },
  processingBtn: {
    backgroundColor: `${Colors.primary}15`,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  controlHint: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
  permissionContainer: {
    alignItems: "center",
    gap: 16,
    paddingVertical: 32,
  },
  permissionTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
  },
  permissionText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  permissionBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  permissionBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
});
