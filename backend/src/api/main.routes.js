import express from "express";
import chatRouter from "./chat/chat.routes.js"; // Import the chat router

const mainRouter = express.Router();

mainRouter.use("/chat", chatRouter); // Use it for /chat

export default mainRouter;
