import { Router } from "express";
import requireRoles from "../../middlewares/rbac.middleware.js";
import { uploadVideo, uploadDocument, uploadImage, uploadAttachment } from "../../middlewares/upload.middleware.js";
import * as uploadController from "./upload.controller.js";

const router = Router();

router.post("/video", requireRoles("ORG_ADMIN", "TEACHER"), uploadVideo, uploadController.uploadVideo);
router.post("/document", requireRoles("ORG_ADMIN", "TEACHER"), uploadDocument, uploadController.uploadDocument);
router.post("/image", uploadImage, uploadController.uploadImage);
// File đính kèm chat / bài nộp — mọi role đã đăng nhập
router.post("/file", uploadAttachment, uploadController.uploadFile);

export default router;
