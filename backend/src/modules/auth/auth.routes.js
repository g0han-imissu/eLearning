import { Router } from "express";
import authMiddleware from "../../middlewares/auth.middleware.js";
import {
  register, login, refresh, logout,
  requestChangePassword, confirmChangePassword,
  updateProfile, verifyEmail, activateAccount, firstChangePassword,
  forgotPassword, resetPassword,
} from "./auth.controller.js";
import {
  loginLimiter, registerLimiter, otpLimiter, tokenLimiter,
} from "../../middlewares/rateLimit.middleware.js";

const router = Router();

router.post("/register", registerLimiter, register);
router.get("/verify-email", tokenLimiter, verifyEmail);
router.post("/activate", tokenLimiter, activateAccount);
router.post("/login", loginLimiter, login);
router.post("/refresh", tokenLimiter, refresh);
router.post("/forgot-password", otpLimiter, forgotPassword);
router.post("/reset-password", otpLimiter, resetPassword);
router.post("/logout", authMiddleware, logout);
router.post("/first-password", authMiddleware, tokenLimiter, firstChangePassword);
router.post("/change-password/request", authMiddleware, otpLimiter, requestChangePassword);
router.post("/change-password/confirm", authMiddleware, otpLimiter, confirmChangePassword);
router.patch("/profile", authMiddleware, updateProfile);

export default router;
