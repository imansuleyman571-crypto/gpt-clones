import {
  createConversationService,
  getRecentConversationRows,
} from "../service/chat.service.js";

export async function createConversationController(req, res, next) {
  try {
    // Added optional chaining (?.) just in case req.body is missing
    const { question } = req.body || {};

    if (!question || !question.trim()) {
      const error = new Error("Question is required");
      error.status = 400;
      throw error;
    }

    const result = await createConversationService(question);

    res.status(201).json({
      success: true,
      message: "Conversation posted successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getConversationsController(req, res, next) {
  try {
    const result = await getRecentConversationRows(50);

    res.status(200).json({
      success: true,
      message: "Conversations fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
