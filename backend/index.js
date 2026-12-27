import "dotenv/config";
import express from "express";
import cors from "cors"; // <-- YOU WERE MISSING THIS LINE
import mainRouter from "./src/api/main.routes.js";
import { errorHandler } from "./src/middleware/error-handler.js";

const app = express();

// Enable CORS
app.use(
  cors({
    origin: "http://localhost:5173", // Your React frontend
    credentials: true,
  }),
);

app.use(express.json());
app.use("/api", mainRouter);

// Error handler must be at the bottom
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
