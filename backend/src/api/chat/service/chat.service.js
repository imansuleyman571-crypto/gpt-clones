import db from "../../../../db/db-config.js";
import { GoogleGenAI } from "@google/genai";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
const geminiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const getMessageById = async (messageId) => {
  const [rows] = await db.execute(
    `SELECT id, role, content, token_count, created_at 
     FROM conversations 
     WHERE id = ? LIMIT 1`,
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

export const getRecentConversationRows = async (limit = 5) => {
  const [rows] = await db.execute(
    `SELECT id, role, content, token_count, created_at 
     FROM conversations 
     ORDER BY id DESC 
     LIMIT ?`,
    [limit],
  );
  return rows;
};

export async function createConversationService(question) {
  try {
    // ✅ Validation
    if (!question || !question.trim()) {
      const error = new Error("Question is required");
      error.status = 400;
      throw error;
    }

    // 🟢 STEP 1: select history 100/50
    const [historyRows] = await db.execute(
      `SELECT id, role, content, created_at 
       FROM conversations 
       ORDER BY id DESC 
       LIMIT 50`,
    );
    // Reverse to be chronological (oldest to newest)
    const safeHistoryRows = Array.isArray(historyRows)
      ? historyRows.reverse()
      : [];

    // 🟢 STEP 2: save new question
    const [userResult] = await db.execute(
      `INSERT INTO conversations (content, role, token_count) VALUES (?, "user", 0)`,
      [question],
    );

    // 🟢 STEP 3: prompt + context
    // Format the history for the AI
    const formattedHistory = safeHistoryRows.map((row) => ({
      role: row.role === "user" ? "user" : "model",
      parts: [{ text: row.content }],
    }));

    // Add the new question to the context
    formattedHistory.push({
      role: "user",
      parts: [{ text: question }],
    });

    // 🟢 STEP 4: model request
    const response = await geminiClient.models.generateContent({
      model: GEMINI_MODEL,
      contents: formattedHistory,
      config: {
        temperature: 0.7,
        maxOutputTokens: 1024,
      },
    });

    const aiAnswerText = response.text;
    const totalTokens = response.usageMetadata?.totalTokenCount || 0;

    // 🟢 STEP 5: Ai response db save
    const [assistantResult] = await db.execute(
      `INSERT INTO conversations (role, content, token_count) VALUES (?, ?, ?)`,
      ["assistant", aiAnswerText, totalTokens],
    );

    // 🟢 STEP 6: response
    // Fetch the newly saved rows from the DB to send back to Postman
    const userConversation = await getMessageById(userResult.insertId);
    const assistantConversation = await getMessageById(
      assistantResult.insertId,
    );

    return {
      userConversation,
      assistantConversation,
    };
  } catch (error) {
    console.error("THE REAL ERROR IS:", error);
    throw error;
  }
}
