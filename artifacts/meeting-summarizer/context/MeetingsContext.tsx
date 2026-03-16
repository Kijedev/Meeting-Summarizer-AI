import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type MeetingStatus = "scheduled" | "recording" | "transcribed" | "summarized";

export interface Meeting {
  id: number;
  title: string;
  scheduledAt: string;
  duration: number;
  participants: string;
  transcript?: string | null;
  summary?: string | null;
  keyPoints?: string | null;
  actionItems?: string | null;
  language?: string | null;
  status: MeetingStatus;
  audioPath?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  notes?: string;
  attendees?: string[];
  calendarId?: string;
}

interface MeetingsContextValue {
  meetings: Meeting[];
  isLoading: boolean;
  refreshMeetings: () => Promise<void>;
  createMeeting: (data: {
    title: string;
    scheduledAt: string;
    duration: number;
    participants: string;
    language?: string;
  }) => Promise<Meeting>;
  updateMeeting: (id: number, data: Partial<Meeting>) => Promise<Meeting>;
  deleteMeeting: (id: number) => Promise<void>;
  transcribeMeeting: (
    id: number,
    audioUri?: string,
    transcript?: string
  ) => Promise<Meeting>;
  calendarEvents: CalendarEvent[];
  hasCalendarPermission: boolean;
  requestCalendarPermission: () => Promise<boolean>;
  syncCalendarEvents: () => Promise<void>;
  importCalendarEvent: (event: CalendarEvent) => Promise<Meeting>;
  selectedMeeting: Meeting | null;
  setSelectedMeeting: (meeting: Meeting | null) => void;
}

const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

const MeetingsContext = createContext<MeetingsContextValue | undefined>(
  undefined
);

export function MeetingsProvider({ children }: { children: ReactNode }) {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [hasCalendarPermission, setHasCalendarPermission] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);

  const refreshMeetings = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/meetings`);
      const data = await res.json();
      setMeetings(data);
    } catch (e) {
      console.error("Error fetching meetings:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMeetings();
    checkCalendarPermission();
  }, []);

  const checkCalendarPermission = async () => {
    try {
      const Calendar = await import("expo-calendar");
      const { status } = await Calendar.getCalendarPermissionsAsync();
      setHasCalendarPermission(status === "granted");
      if (status === "granted") {
        await loadCalendarEvents();
      }
    } catch (e) {
      console.error("Calendar not available:", e);
    }
  };

  const requestCalendarPermission = async (): Promise<boolean> => {
    try {
      const Calendar = await import("expo-calendar");
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      const granted = status === "granted";
      setHasCalendarPermission(granted);
      if (granted) {
        await loadCalendarEvents();
      }
      return granted;
    } catch (e) {
      console.error("Error requesting calendar permission:", e);
      return false;
    }
  };

  const loadCalendarEvents = async () => {
    try {
      const Calendar = await import("expo-calendar");
      const calendars = await Calendar.getCalendarsAsync(
        Calendar.EntityTypes.EVENT
      );
      const start = new Date();
      start.setDate(start.getDate() - 7);
      const end = new Date();
      end.setDate(end.getDate() + 30);

      const events = await Calendar.getEventsAsync(
        calendars.map((c) => c.id),
        start,
        end
      );

      const calEvents: CalendarEvent[] = events.map((e) => ({
        id: e.id,
        title: e.title || "Untitled Event",
        startDate: e.startDate?.toString() || new Date().toISOString(),
        endDate: e.endDate?.toString() || new Date().toISOString(),
        notes: e.notes || undefined,
        attendees: e.attendees?.map((a) => a.name || a.email || "").filter(Boolean),
        calendarId: e.calendarId,
      }));

      setCalendarEvents(calEvents);
    } catch (e) {
      console.error("Error loading calendar events:", e);
    }
  };

  const syncCalendarEvents = async () => {
    if (!hasCalendarPermission) return;
    await loadCalendarEvents();
  };

  const importCalendarEvent = async (event: CalendarEvent): Promise<Meeting> => {
    const startDate = new Date(event.startDate);
    const endDate = new Date(event.endDate);
    const durationMs = endDate.getTime() - startDate.getTime();
    const duration = Math.max(30, Math.round(durationMs / 60000));
    const participants = event.attendees?.join(", ") || "";
    return createMeeting({
      title: event.title,
      scheduledAt: event.startDate,
      duration,
      participants,
    });
  };

  const createMeeting = async (data: {
    title: string;
    scheduledAt: string;
    duration: number;
    participants: string;
    language?: string;
  }): Promise<Meeting> => {
    const res = await fetch(`${BASE_URL}/meetings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const meeting = await res.json();
    setMeetings((prev) => [...prev, meeting]);
    return meeting;
  };

  const updateMeeting = async (
    id: number,
    data: Partial<Meeting>
  ): Promise<Meeting> => {
    const res = await fetch(`${BASE_URL}/meetings/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const meeting = await res.json();
    setMeetings((prev) => prev.map((m) => (m.id === id ? meeting : m)));
    return meeting;
  };

  const deleteMeeting = async (id: number): Promise<void> => {
    await fetch(`${BASE_URL}/meetings/${id}`, { method: "DELETE" });
    setMeetings((prev) => prev.filter((m) => m.id !== id));
  };

  const transcribeMeeting = async (
    id: number,
    audioUri?: string,
    transcript?: string
  ): Promise<Meeting> => {
    const formData = new FormData();

    if (audioUri) {
      const { File } = await import("expo-file-system");
      const audioFile = new File(audioUri);
      formData.append("audio", audioFile as unknown as Blob);
    } else if (transcript) {
      formData.append("transcript", transcript);
    }

    const res = await fetch(`${BASE_URL}/meetings/${id}/transcribe`, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      throw new Error("Transcription failed");
    }

    const result = await res.json();
    const updatedMeeting = result.meeting;
    setMeetings((prev) =>
      prev.map((m) => (m.id === id ? updatedMeeting : m))
    );
    return updatedMeeting;
  };

  return (
    <MeetingsContext.Provider
      value={{
        meetings,
        isLoading,
        refreshMeetings,
        createMeeting,
        updateMeeting,
        deleteMeeting,
        transcribeMeeting,
        calendarEvents,
        hasCalendarPermission,
        requestCalendarPermission,
        syncCalendarEvents,
        importCalendarEvent,
        selectedMeeting,
        setSelectedMeeting,
      }}
    >
      {children}
    </MeetingsContext.Provider>
  );
}

export function useMeetings() {
  const ctx = useContext(MeetingsContext);
  if (!ctx) throw new Error("useMeetings must be used within MeetingsProvider");
  return ctx;
}
