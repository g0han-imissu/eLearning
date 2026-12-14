import { prismaAdmin } from "./prisma.js";

// Dọn dữ liệu nhạy cảm/hết hạn định kỳ (chạy khi khởi động và mỗi 6 giờ).

const DAY_MS = 24 * 60 * 60 * 1000;
export const tempPasswordTtlDays = () => {
  const n = Number(process.env.TEMP_PASSWORD_TTL_DAYS);
  return Number.isFinite(n) && n > 0 ? n : 7;
};

// Mật khẩu tạm (dạng thô, để admin phát cho user không có email) chỉ giữ trong N ngày.
// Mật khẩu vẫn đăng nhập được (đã hash trong bảng users); chỉ bản thô để tải lại bị xoá.
export const purgeExpiredTempPasswords = async (now = new Date()) => {
  const cutoff = new Date(now.getTime() - tempPasswordTtlDays() * DAY_MS);
  const { count } = await prismaAdmin.importRow.updateMany({
    where: { tempPassword: { not: null }, job: { createdAt: { lt: cutoff } } },
    data: { tempPassword: null },
  });
  return count;
};

export const purgeExpiredTokens = async (now = new Date()) => {
  const [otps, refresh] = await Promise.all([
    prismaAdmin.passwordOtp.deleteMany({ where: { expiresAt: { lt: now } } }),
    prismaAdmin.refreshToken.deleteMany({ where: { expiresAt: { lt: now } } }),
  ]);
  return { otps: otps.count, refreshTokens: refresh.count };
};

export const runMaintenance = async () => {
  try {
    const temp = await purgeExpiredTempPasswords();
    const tokens = await purgeExpiredTokens();
    if (temp || tokens.otps || tokens.refreshTokens) {
      console.log(`[maintenance] cleared ${temp} temp passwords, ${tokens.otps} OTPs, ${tokens.refreshTokens} refresh tokens`);
    }
  } catch (e) {
    console.error("[maintenance] failed:", e.message);
  }
};

export const scheduleMaintenance = (intervalMs = 6 * 60 * 60 * 1000) => {
  runMaintenance();
  const t = setInterval(runMaintenance, intervalMs);
  t.unref?.();
  return t;
};
