import { z } from "zod";
import * as svc from "./quiz-take.service.js";

const answersSchema = z
  .array(z.object({ questionId: z.string().max(64), answerId: z.string().max(64) }))
  .max(500)
  .default([]);
const bodySchema = z.object({
  answers: answersSchema,
  focusLostCount: z.coerce.number().int().min(0).max(10000).optional(),
});

const h = (fn, status = 200) => async (req, res, next) => {
  try { res.status(status).json(await fn(req)); } catch (e) { next(e); }
};

export const start = h(
  (req) => svc.startAttempt({ classId: req.params.classId, quizId: req.params.quizId, studentId: req.user.id }),
  201
);

export const draft = h((req) => {
  const body = bodySchema.parse(req.body ?? {});
  return svc.saveDraft({ attemptId: req.params.attemptId, studentId: req.user.id, ...body });
});

export const submit = h((req) => {
  const body = bodySchema.parse(req.body ?? {});
  return svc.submitAttempt({ attemptId: req.params.attemptId, studentId: req.user.id, ...body });
});
