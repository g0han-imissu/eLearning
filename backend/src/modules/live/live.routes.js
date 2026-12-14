import { Router } from "express";
import requireRoles from "../../middlewares/rbac.middleware.js";
import { listSessionsByClass, createLiveSession, joinSession, getSessionParticipants, markAttendance } from "./live.controller.js";

import validate from "../../middlewares/validate.middleware.js";
import * as s from "./live.schemas.js";

const router = Router();

router.get("/sessions/:classId", listSessionsByClass);
router.post("/sessions", requireRoles("ORG_ADMIN", "TEACHER"), validate(s.sessionCreate), createLiveSession);
router.post("/sessions/:sessionId/join", joinSession);
router.get("/sessions/:sessionId/participants", getSessionParticipants);
router.post("/attendance", requireRoles("ORG_ADMIN", "TEACHER"), validate(s.attendance), markAttendance);

export default router;
