import { z } from "zod";
import ApiError from "../utils/apiError.js";

// validate(schema) — kiểm tra và thay req.body bằng dữ liệu đã parse.
// z.object mặc định LOẠI BỎ field lạ → chặn mass assignment (vd. client tự gửi ownerId, organizationId).
export default function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const issue = result.error.issues[0];
      const field = issue.path.join(".");
      return next(new ApiError(400, field ? `${field}: ${issue.message}` : issue.message));
    }
    req.body = result.data;
    next();
  };
}

// Kiểu dùng chung
export const id = z.string().min(1).max(64);
export const text = (max = 255) => z.string().trim().min(1).max(max);
export const optionalText = (max = 5000) => z.string().trim().max(max).nullish();
export const orderIndex = z.coerce.number().int().min(0).max(100000);
// Chấp nhận "YYYY-MM-DD", ISO string; "" hoặc null → null
export const optionalDate = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v, ctx) => {
    if (v === undefined) return undefined;
    if (v === null || v === "") return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "Ngày không hợp lệ" });
      return z.NEVER;
    }
    return d;
  });
export const requiredDate = z.string().min(1).transform((v, ctx) => {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) {
    ctx.addIssue({ code: "custom", message: "Ngày không hợp lệ" });
    return z.NEVER;
  }
  return d;
});
