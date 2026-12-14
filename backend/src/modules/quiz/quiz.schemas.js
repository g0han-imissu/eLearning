import { z } from "zod";
import { id, text, orderIndex, optionalDate } from "../../middlewares/validate.middleware.js";

export const quizUpdate = z
  .object({
    title: text(),
    timeLimitMin: z.coerce.number().int().min(1).max(600).nullable(),
    passScore: z.coerce.number().min(0).max(100),
    deadline: optionalDate,
    showAnswers: z.boolean(),
    maxAttempts: z.coerce.number().int().min(1).max(100).nullable(),
    shuffleQuestions: z.boolean(),
  })
  .partial();

// Lưu cả bộ câu hỏi một lần. id có sẵn → cập nhật (giữ lịch sử bài đã nộp); không id → tạo mới; thiếu → xoá
export const questionsReplace = z.object({
  questions: z
    .array(
      z.object({
        id: id.optional(),
        content: text(2000),
        score: z.coerce.number().positive().max(1000).default(1),
        answers: z
          .array(z.object({ id: id.optional(), content: text(1000), isCorrect: z.boolean().default(false) }))
          .min(2, "Mỗi câu cần ít nhất 2 đáp án")
          .max(10)
          .refine((arr) => arr.some((a) => a.isCorrect), "Mỗi câu cần ít nhất 1 đáp án đúng"),
      })
    )
    .max(200),
});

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
