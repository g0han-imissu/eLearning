import * as chatService from "./chat.service.js";

const h = (fn, status = 200) => async (req, res, next) => {
  try { res.status(status).json(await fn(req)); } catch (e) { next(e); }
};

export const createConversation = h((req) => chatService.createOrGetConversation({
  meId: req.user.id,
  otherUserId: req.body.otherUserId,
  classId: req.body.classId,
  reqUser: req.user,
}), 201);

export const listConversations = h((req) => chatService.listConversations({ meId: req.user.id, search: req.query.search }));

export const getMessages = h((req) => chatService.getMessages({
  conversationId: req.params.id,
  meId: req.user.id,
  cursor: req.query.cursor,
  limit: req.query.limit,
}));

export const sendMessage = h((req) => chatService.sendMessage({
  conversationId: req.params.id,
  meId: req.user.id,
  reqUser: req.user,
  type: req.body.type,
  body: req.body.body,
  fileUrl: req.body.fileUrl,
  fileName: req.body.fileName,
  fileSize: req.body.fileSize,
}), 201);

export const markRead = h((req) => chatService.markRead({ conversationId: req.params.id, meId: req.user.id, reqUser: req.user }));
export const unreadTotal = h((req) => chatService.unreadTotal({ meId: req.user.id }));
export const contacts = h((req) => chatService.getContacts({ meId: req.user.id, search: req.query.search }));
