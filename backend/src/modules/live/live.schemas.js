import { z } from "zod";
import { id, text, optionalText, optionalDate, requiredDate } from "../../middlewares/validate.middleware.js";

export const sessionCreate = z.object({
  classId: id,
  title: text(),
  description: optionalText(),
  meetingUrl: z.string().trim().max(2000).nullish(),
  startAt: requiredDate,
  endAt: optionalDate,
});

export const attendance = z.object({
  sessionId: id,
  userId: id,
  status: z.enum(["PRESENT", "ABSENT", "LATE"]).optional(),
  joinedAt: optionalDate,
  durationMin: z.coerce.number().int().min(0).max(24 * 60).optional(),
});
