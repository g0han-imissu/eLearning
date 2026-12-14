import { z } from "zod";
import { id, text, orderIndex, optionalDate } from "../../middlewares/validate.middleware.js";

export const quizUpdate = z
  .object({
    title: text(),
    timeLimitMin: z.coerce.number().int().min(1).max(600).nullable(),
    passScore: z.coerce.number().min(0).max(100),
    deadline: optionalDate,
    showAnswers: z.boolean(),
  })
  .partial();

export const questionCreate = z.object({
  quizId: id,
  content: text(2000),
  orderIndex,
  score: z.coerce.number().positive().max(1000).optional(),
});
// Không cho chuyển câu hỏi sang quiz khác
export const questionUpdate = questionCreate.omit({ quizId: true }).partial();

export const answerCreate = z.object({
  questionId: id,
  content: text(1000),
  isCorrect: z.boolean().optional(),
  orderIndex,
});
export const answerUpdate = answerCreate.omit({ questionId: true }).partial();
