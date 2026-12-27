import db from "../../../../db/db-config.js";
import { GoogleGenAI } from "@google/genai";

// 1. Gemini configuration
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const geminiClient = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// 2. Get one conversation message by ID
const getMessageById = async (messageId) => {
  const [rows] = await db.execute(
    `SELECT id, role, content, token_count, created_at
     FROM conversations
     WHERE id = ?
     LIMIT 1`,
    [messageId],
  );

  if (!rows[0]) return null;

  return {
    id: rows[0].id,
    role: rows[0].role,
    content: rows[0].content,
    tokenCount: Number(rows[0].token_count || 0),
    createdAt: rows[0].created_at,
  };
};

// 3. Get the five most recent messages
export const getRecentConversationRows = async () => {
  const [rows] = await db.execute(`
    SELECT id, role, content, token_count, created_at
    FROM conversations
    ORDER BY id DESC
    LIMIT 5
  `);

  return rows;
};

// 4. Create a new conversation
export async function createConversationService(question) {
  try {
    // Validate question
    if (!question || typeof question !== "string" || !question.trim()) {
      const error = new Error("Question is required");
      error.status = 400;
      throw error;
    }

    // Check API key
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is missing from environment variables.");
    }

    // Get previous conversation history
    const [historyRows] = await db.execute(`
      SELECT id, role, content, created_at
      FROM conversations
      ORDER BY id DESC
      LIMIT 50
    `);

    // Arrange history from oldest to newest
    const safeHistoryRows = Array.isArray(historyRows)
      ? historyRows.reverse()
      : [];

    // Save user's question
    const [userResult] = await db.execute(
      `INSERT INTO conversations (content, role, token_count)
       VALUES (?, ?, ?)`,
      [question.trim(), "user", 0],
    );

    // Format history for Gemini
    const formattedHistory = safeHistoryRows
      .filter(
        (row) =>
          row.content && typeof row.content === "string" && row.content.trim(),
      )
      .map((row) => ({
        role: row.role === "user" ? "user" : "model",
        parts: [{ text: row.content }],
      }));

    // Add the current question
    formattedHistory.push({
      role: "user",
      parts: [{ text: question.trim() }],
    });

    // Generate AI response
    const response = await geminiClient.models.generateContent({
      model: GEMINI_MODEL,
      contents: formattedHistory,
      config: {
        temperature: 0.7,
        maxOutputTokens: 1024,
      },
    });

    // Check AI response
    const aiAnswerText = response.text;

    if (
      !aiAnswerText ||
      typeof aiAnswerText !== "string" ||
      !aiAnswerText.trim()
    ) {
      throw new Error("Gemini returned an empty response.");
    }

    const totalTokens = response.usageMetadata?.totalTokenCount || 0;

    // Save AI response
    const [assistantResult] = await db.execute(
      `INSERT INTO conversations (role, content, token_count)
       VALUES (?, ?, ?)`,
      ["assistant", aiAnswerText, totalTokens],
    );

    // Get saved messages
    const userConversation = await getMessageById(userResult.insertId);

    const assistantConversation = await getMessageById(
      assistantResult.insertId,
    );

    // Return both messages
    return {
      userConversation,
      assistantConversation,
    };
  } catch (error) {
    console.error("THE REAL ERROR IS:", error);
    throw error;
  }
}
