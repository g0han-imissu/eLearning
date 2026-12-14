import { Router } from "express";
import requireRoles from "../../middlewares/rbac.middleware.js";
import {
  getQuiz, updateQuiz,
  createQuestion, updateQuestion, deleteQuestion,
  createAnswer, updateAnswer, deleteAnswer,
} from "./quiz.controller.js";

import validate from "../../middlewares/validate.middleware.js";
import * as s from "./quiz.schemas.js";

const router = Router();

router.get("/:id", getQuiz);
router.patch("/:id", requireRoles("ORG_ADMIN", "TEACHER"), validate(s.quizUpdate), updateQuiz);

router.post("/questions", requireRoles("ORG_ADMIN", "TEACHER"), validate(s.questionCreate), createQuestion);
router.patch("/questions/:id", requireRoles("ORG_ADMIN", "TEACHER"), validate(s.questionUpdate), updateQuestion);
router.delete("/questions/:id", requireRoles("ORG_ADMIN", "TEACHER"), deleteQuestion);

router.post("/answers", requireRoles("ORG_ADMIN", "TEACHER"), validate(s.answerCreate), createAnswer);
router.patch("/answers/:id", requireRoles("ORG_ADMIN", "TEACHER"), validate(s.answerUpdate), updateAnswer);
router.delete("/answers/:id", requireRoles("ORG_ADMIN", "TEACHER"), deleteAnswer);

export default router;
