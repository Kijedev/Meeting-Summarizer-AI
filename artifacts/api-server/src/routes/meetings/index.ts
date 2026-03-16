import { Router, type IRouter } from "express";
import { db, meetingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import multer from "multer";
import fs from "fs";
import path from "path";

const router: IRouter = Router();
const upload = multer({ dest: "/tmp/meeting-audio/" });

router.get("/meetings", async (_req, res) => {
  try {
    const meetings = await db
      .select()
      .from(meetingsTable)
      .orderBy(meetingsTable.scheduledAt);
    res.json(meetings);
  } catch (error) {
    console.error("Error fetching meetings:", error);
    res.status(500).json({ error: "Failed to fetch meetings" });
  }
});

router.post("/meetings", async (req, res) => {
  try {
    const { title, scheduledAt, duration, participants, language } = req.body;
    const [meeting] = await db
      .insert(meetingsTable)
      .values({
        title,
        scheduledAt: new Date(scheduledAt),
        duration: duration || 60,
        participants: participants || "",
        language: language || "en",
        status: "scheduled",
      })
      .returning();
    res.status(201).json(meeting);
  } catch (error) {
    console.error("Error creating meeting:", error);
    res.status(500).json({ error: "Failed to create meeting" });
  }
});

router.get("/meetings/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [meeting] = await db
      .select()
      .from(meetingsTable)
      .where(eq(meetingsTable.id, id));
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    res.json(meeting);
  } catch (error) {
    console.error("Error fetching meeting:", error);
    res.status(500).json({ error: "Failed to fetch meeting" });
  }
});

router.put("/meetings/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const updates = req.body;
    if (updates.scheduledAt) {
      updates.scheduledAt = new Date(updates.scheduledAt);
    }
    const [meeting] = await db
      .update(meetingsTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(meetingsTable.id, id))
      .returning();
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    res.json(meeting);
  } catch (error) {
    console.error("Error updating meeting:", error);
    res.status(500).json({ error: "Failed to update meeting" });
  }
});

router.delete("/meetings/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(meetingsTable).where(eq(meetingsTable.id, id));
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting meeting:", error);
    res.status(500).json({ error: "Failed to delete meeting" });
  }
});

router.post(
  "/meetings/:id/transcribe",
  upload.single("audio"),
  async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const [meeting] = await db
        .select()
        .from(meetingsTable)
        .where(eq(meetingsTable.id, id));

      if (!meeting) {
        return res.status(404).json({ error: "Meeting not found" });
      }

      let transcript = "";

      if (req.file) {
        const audioBuffer = fs.readFileSync(req.file.path);
        const audioFile = new File([audioBuffer], "audio.m4a", {
          type: "audio/m4a",
        });

        const transcriptionResponse = await openai.audio.transcriptions.create({
          model: "gpt-4o-mini-transcribe",
          file: audioFile,
          response_format: "json",
        });
        transcript = transcriptionResponse.text;

        fs.unlinkSync(req.file.path);
      } else if (req.body.transcript) {
        transcript = req.body.transcript;
      } else {
        return res
          .status(400)
          .json({ error: "Audio file or transcript required" });
      }

      const language = meeting.language || "en";

      const summaryResponse = await openai.chat.completions.create({
        model: "gpt-5.2",
        max_completion_tokens: 8192,
        messages: [
          {
            role: "system",
            content: `You are an expert meeting summarizer. Analyze the meeting transcript and provide structured output in JSON format. Always respond in ${language === "en" ? "English" : language}.`,
          },
          {
            role: "user",
            content: `Analyze this meeting transcript and provide a structured summary in JSON format with these fields:
- summary: A comprehensive 2-3 paragraph summary of the meeting
- keyPoints: A bullet-point list of the main topics discussed (as a string with each point on a new line starting with "• ")
- actionItems: A list of action items and next steps identified (as a string with each item on a new line starting with "• ", include who is responsible if mentioned)

Meeting Title: ${meeting.title}
Participants: ${meeting.participants}
Transcript: ${transcript}

Respond with valid JSON only.`,
          },
        ],
      });

      const content = summaryResponse.choices[0]?.message?.content || "{}";
      let parsed = { summary: "", keyPoints: "", actionItems: "" };
      try {
        parsed = JSON.parse(content);
      } catch {
        parsed = { summary: content, keyPoints: "", actionItems: "" };
      }

      const [updatedMeeting] = await db
        .update(meetingsTable)
        .set({
          transcript,
          summary: parsed.summary,
          keyPoints: parsed.keyPoints,
          actionItems: parsed.actionItems,
          status: "summarized",
          updatedAt: new Date(),
        })
        .where(eq(meetingsTable.id, id))
        .returning();

      res.json({
        transcript,
        summary: parsed.summary,
        keyPoints: parsed.keyPoints,
        actionItems: parsed.actionItems,
        language,
        meeting: updatedMeeting,
      });
    } catch (error) {
      console.error("Error transcribing meeting:", error);
      res.status(500).json({ error: "Failed to transcribe meeting" });
    }
  }
);

export default router;
