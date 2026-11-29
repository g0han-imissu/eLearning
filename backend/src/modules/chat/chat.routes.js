import { Router } from "express";
import {
  createConversation, listConversations, getMessages,
  sendMessage, markRead, unreadTotal, contacts,
} from "./chat.controller.js";

const router = Router();

router.get("/conversations", listConversations);
router.post("/conversations", createConversation);
router.get("/conversations/:id/messages", getMessages);
router.post("/conversations/:id/messages", sendMessage);
router.post("/conversations/:id/read", markRead);
router.get("/unread-count", unreadTotal);
router.get("/contacts", contacts);

export default router;
