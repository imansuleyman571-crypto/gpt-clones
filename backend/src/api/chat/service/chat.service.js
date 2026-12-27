import db from "../../../../db/db-config.js";
import { GoogleGenAI } from "@google/genai";

// Gemini configuration
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing from environment variables.");
}

const geminiClient = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Get one conversation message by ID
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

// Get recent conversation messages in chronological order (oldest -> newest)
export const getRecentConversationRows = async (limit = 50) => {
  const safeLimit = Math.max(1, Math.min(Math.trunc(Number(limit)) || 50, 200));
  const [rows] = await db.execute(
    `
    SELECT id, role, content, token_count, created_at
    FROM conversations
    ORDER BY id DESC
    LIMIT ${safeLimit}
  `,
  );

  return Array.isArray(rows) ? rows.reverse() : [];
};

// Create a new conversation
export async function createConversationService(question) {
  try {
    // Validate question
    if (typeof question !== "string" || !question.trim()) {
      const error = new Error("Question is required.");
      error.status = 400;
      throw error;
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

    // Format history for Gemini
    const formattedHistory = safeHistoryRows
      .filter((row) => typeof row.content === "string" && row.content.trim())
      .map((row) => ({
        role: row.role === "user" ? "user" : "model",
        parts: [{ text: row.content }],
      }));

    // Save the user's question
    const [userResult] = await db.execute(
      `INSERT INTO conversations (content, role, token_count)
       VALUES (?, ?, ?)`,
      [question.trim(), "user", 0],
    );

    // Add current question to Gemini history
    formattedHistory.push({
      role: "user",
      parts: [{ text: question.trim() }],
    });

    // Generate Gemini response
    const response = await geminiClient.models.generateContent({
      model: GEMINI_MODEL,
      contents: formattedHistory,
      config: {
        temperature: 0.7,
        maxOutputTokens: 1024,
      },
    });

    // Validate Gemini response
    const aiAnswerText = response.text;

    if (typeof aiAnswerText !== "string" || !aiAnswerText.trim()) {
      throw new Error("Gemini returned an empty response.");
    }

    // Get token usage
    const totalTokens = response.usageMetadata?.totalTokenCount || 0;

    // Save assistant response
    const [assistantResult] = await db.execute(
      `INSERT INTO conversations (role, content, token_count)
       VALUES (?, ?, ?)`,
      ["assistant", aiAnswerText, totalTokens],
    );

    // Fetch saved messages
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
