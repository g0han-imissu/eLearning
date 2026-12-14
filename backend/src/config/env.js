import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const nodeEnv = process.env.NODE_ENV || "development";
export const isProduction = nodeEnv === "production";
export const port = Number(process.env.PORT || 4000);

// Production bắt buộc có JWT_SECRET đủ mạnh — không bao giờ dùng secret mặc định
if (isProduction && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error("JWT_SECRET is required in production and must be at least 32 characters");
}
export const jwtSecret = process.env.JWT_SECRET || "dev_secret_change_me";
export const jwtExpiresIn = process.env.JWT_EXPIRES_IN || "15m";
export const refreshTokenExpiresInDays = Number(process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS || 30);
export const cloudinary = {
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
};

export const emailHost = process.env.EMAIL_HOST || "smtp.gmail.com";
export const emailPort = Number(process.env.EMAIL_PORT || 587);
export const emailUser = process.env.EMAIL_USER || "";
export const emailPass = process.env.EMAIL_PASS || "";

export const agoraAppId = process.env.AGORA_APP_ID || "";
export const agoraAppCertificate = process.env.AGORA_APP_CERTIFICATE || "";

export const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

// Origin được phép gọi API/socket. CORS_ORIGINS (phân tách bằng dấu phẩy) ghi đè CLIENT_URL.
// Dev: cho phép mọi origin để tiện chạy Vite ở port bất kỳ.
const allowedOrigins = (process.env.CORS_ORIGINS || clientUrl)
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);
export const corsOrigin = isProduction ? allowedOrigins : true;
