// Rate limit đơn giản trong bộ nhớ (đủ cho 1 instance). Chạy nhiều instance thì nên chuyển sang Redis.
//
// rateLimit({ windowMs, max, key }) — key(req) mặc định là IP; mỗi limiter có bộ đếm riêng.
export default function rateLimit({ windowMs, max, message, key = (req) => req.ip } = {}) {
  const hits = new Map(); // key -> { count, resetAt }

  // Dọn bộ đếm hết hạn định kỳ để không rò bộ nhớ
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }, windowMs);
  sweep.unref?.();

  return (req, res, next) => {
    const now = Date.now();
    const k = key(req);
    let entry = hits.get(k);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(k, entry);
    }
    entry.count += 1;

    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Remaining", String(Math.max(0, max - entry.count)));

    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfter));
      return res.status(429).json({
        message: message || `Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ${retryAfter} giây.`,
      });
    }
    next();
  };
}

const MINUTE = 60 * 1000;

// Đăng nhập: giới hạn theo IP + email để chống dò mật khẩu nhưng không chặn cả lớp học chung 1 IP
export const loginLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  max: 10,
  key: (req) => `${req.ip}|${String(req.body?.email || req.body?.username || "").toLowerCase()}`,
  message: "Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút.",
});
export const registerLimiter = rateLimit({ windowMs: 60 * MINUTE, max: 10 });
export const otpLimiter = rateLimit({ windowMs: 15 * MINUTE, max: 5 });
export const tokenLimiter = rateLimit({ windowMs: 15 * MINUTE, max: 30 }); // verify-email, activate, first-password
export const orgRegistrationLimiter = rateLimit({ windowMs: 60 * MINUTE, max: 5 });
