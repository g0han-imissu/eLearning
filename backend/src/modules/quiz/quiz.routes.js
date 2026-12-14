import { Router } from "express";
import requireRoles from "../../middlewares/rbac.middleware.js";
import {
  getQuiz, updateQuiz, listQuizzes, listAttempts, replaceQuestions,
  createQuestion, updateQuestion, deleteQuestion,
  createAnswer, updateAnswer, deleteAnswer,
} from "./quiz.controller.js";

import validate from "../../middlewares/validate.middleware.js";
import * as s from "./quiz.schemas.js";

const router = Router();

const staff = requireRoles("ORG_ADMIN", "TEACHER");

// Quiz đầy đủ có đáp án — chỉ GV chủ bài giảng / ORG_ADMIN (service kiểm tra quyền sở hữu)
router.get("/", staff, listQuizzes);
router.get("/:id", staff, getQuiz);
router.get("/:id/attempts", staff, listAttempts);
router.put("/:id/questions", staff, validate(s.questionsReplace), replaceQuestions);
router.patch("/:id", staff, validate(s.quizUpdate), updateQuiz);

router.post("/questions", requireRoles("ORG_ADMIN", "TEACHER"), validate(s.questionCreate), createQuestion);
router.patch("/questions/:id", requireRoles("ORG_ADMIN", "TEACHER"), validate(s.questionUpdate), updateQuestion);
router.delete("/questions/:id", requireRoles("ORG_ADMIN", "TEACHER"), deleteQuestion);

router.post("/answers", requireRoles("ORG_ADMIN", "TEACHER"), validate(s.answerCreate), createAnswer);
router.patch("/answers/:id", requireRoles("ORG_ADMIN", "TEACHER"), validate(s.answerUpdate), updateAnswer);
router.delete("/answers/:id", requireRoles("ORG_ADMIN", "TEACHER"), deleteAnswer);

export default router;
