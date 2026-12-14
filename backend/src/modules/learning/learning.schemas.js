import { z } from "zod";
import { id, text, optionalText, optionalDate } from "../../middlewares/validate.middleware.js";

export const programCreate = z.object({
  code: text(50),
  title: text(),
  description: optionalText(),
});
export const programUpdate = programCreate.partial();

export const courseCreate = z.object({
  programId: id,
  code: text(50),
  title: text(),
  description: optionalText(),
});
export const courseUpdate = courseCreate.partial();

const classStatus = z.enum(["DRAFT", "OPEN", "CLOSED", "ARCHIVED"]);

export const classCreate = z.object({
  courseId: id,
  teacherId: z.preprocess((v) => (v === "" || v === null ? undefined : v), id.optional()),
  code: text(50),
  title: text(),
  status: classStatus.optional(),
  startDate: optionalDate,
  endDate: optionalDate,
});
export const classUpdate = classCreate.partial();

export const enrollment = z.object({
  classId: id,
  studentId: id.optional(),
});
