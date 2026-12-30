import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import morgan from "morgan";
import { fileURLToPath } from "node:url";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import postRoutes from "./routes/posts.js";
import { register } from "./controllers/auth.js";
import { createPost } from "./controllers/posts.js";
import { verifyToken } from "./middleware/auth.js";
import { upload, serveImage } from "./middleware/images.js";

dotenv.config({ path: fileURLToPath(new URL(".env", import.meta.url)) });
const app = express();
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(morgan("common"));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/assets", express.static(fileURLToPath(new URL("./public/assets", import.meta.url))));

// Reuse the connection across requests on a warm Vercel instance.
let connecting;
async function connectDatabase() {
  if (!process.env.MONGO_URL || !process.env.JWT_SECRET) {
    throw new Error("Set MONGO_URL and JWT_SECRET in the server environment");
  }
  if (mongoose.connection.readyState === 1) return;
  connecting ??= mongoose.connect(process.env.MONGO_URL, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 5,
  }).finally(() => { connecting = undefined; });
  await connecting;
}

app.use(async (req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    console.error("Database connection failed", error.name, error.code);
    res.status(503).json({ msg: "Database unavailable" });
  }
});

app.get("/", (req, res) => res.json({ service: "Social Media Backend", status: "ok" }));
app.get("/assets/:filename", serveImage);
app.post("/auth/register", upload.single("picture"), register);
app.post("/posts", verifyToken, upload.array("picture", 3), createPost);
app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/posts", postRoutes);

if (!process.env.VERCEL) {
  const port = process.env.PORT || 3001;
  connectDatabase()
    .then(() => app.listen(port, () => console.log(`Server Port: ${port}`)))
    .catch(error => {
      console.error("Server startup failed", error.name, error.code);
      process.exitCode = 1;
    });
}

export default app;
