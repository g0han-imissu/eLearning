import { z } from "zod";
import ApiError from "../../utils/apiError.js";
import { id, text, optionalText, orderIndex } from "../../middlewares/validate.middleware.js";

export const lectureCreate = z.object({
  classId: id,
  title: text(),
  description: optionalText(),
  isPublished: z.boolean().optional(),
});
// Không cho đổi classId/ownerId/courseId qua PATCH
export const lectureUpdate = lectureCreate.omit({ classId: true }).partial();

export const moduleCreate = z.object({
  lectureId: id,
  title: text(),
  description: optionalText(),
  orderIndex,
});
export const moduleUpdate = moduleCreate.omit({ lectureId: true }).partial();

const optionalInt = z.coerce.number().int().min(0).nullish();

// Payload media theo từng loại content — chỉ giữ các cột hợp lệ của bảng tương ứng
const payloadSchemas = {
  VIDEO: z.object({
    videoUrl: text(2000),
    durationSecond: optionalInt,
    provider: z.string().trim().max(50).optional(),
  }),
  DOCUMENT: z.object({
    fileUrl: text(2000),
    fileType: z.string().trim().max(100).nullish(),
    fileSize: optionalInt,
  }),
  QUIZ: z.object({ title: text() }),
};

// Dùng trong service khi đã biết type (update lấy type từ DB)
export const parsePayload = (type, payload, { partial = false } = {}) => {
  if (payload === undefined || payload === null) return undefined;
  const schema = partial ? payloadSchemas[type].partial() : payloadSchemas[type];
  const result = schema.safeParse(payload);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new ApiError(400, `payload.${issue.path.join(".")}: ${issue.message}`);
  }
  return result.data;
};

export const contentCreate = z.object({
  moduleId: id,
  type: z.enum(["VIDEO", "DOCUMENT", "QUIZ"]),
  title: text(),
  orderIndex,
  payload: z.record(z.string(), z.unknown()).optional(),
});

export const contentUpdate = z.object({
  title: text().optional(),
  orderIndex: orderIndex.optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
});
