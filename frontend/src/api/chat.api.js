import api from './axios';

export const getConversations = (search) => api.get('/messages/conversations', { params: { search } });
export const createConversation = (otherUserId, classId) =>
  api.post('/messages/conversations', { otherUserId, classId });
export const getMessages = (conversationId, cursor) =>
  api.get(`/messages/conversations/${conversationId}/messages`, { params: { cursor } });
export const sendMessage = (conversationId, data) =>
  api.post(`/messages/conversations/${conversationId}/messages`, data);
export const markConversationRead = (conversationId) =>
  api.post(`/messages/conversations/${conversationId}/read`);
export const getUnreadCount = () => api.get('/messages/unread-count');
export const getContacts = (search) => api.get('/messages/contacts', { params: { search } });
