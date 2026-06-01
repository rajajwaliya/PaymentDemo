import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import morgan from "morgan";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPaymentRouter } from "./controllers/paymentController.js";

dotenv.config();

if (process.env.RAZORPAY_ALLOW_INSECURE_TLS === "true") {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, "DB", "payments.json");

const app = express();
const PORT = process.env.PORT || 9044;
const allowedOrigins = (process.env.FRONTEND_URLS || process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const isLocalDevOrigin = (origin) => {
  try {
    const url = new URL(origin);
    return (
      ["http:", "https:"].includes(url.protocol) &&
      ["localhost", "127.0.0.1", "::1"].includes(url.hostname)
    );
  } catch {
    return false;
  }
};

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || isLocalDevOrigin(origin)) {
        return callback(null, true);
      }

      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);
app.options("*", cors());
app.use(morgan("dev"));

/*
  MongoDB connection placeholder.
  The demo intentionally uses Backend/DB/payments.json instead.

  import mongoose from "mongoose";

  const connectMongo = async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected");
  };

  connectMongo().catch((error) => {
    console.error("MongoDB connection failed", error);
    process.exit(1);
  });
*/

app.use("/api", createPaymentRouter({ dbPath }));

app.listen(PORT, () => {
  console.log(`Payment gateway demo API running on http://localhost:${PORT}`);
});
