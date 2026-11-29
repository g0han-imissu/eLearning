import { useEffect, useState, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Search, Send, Paperclip, Image as ImageIcon, MessageCircle, Plus, Check, CheckCheck, FileText } from 'lucide-react';
import * as chatApi from '../api/chat.api';
import { uploadFile } from '../api/upload.api';
import useAuthStore from '../stores/authStore';
import Modal from '../components/ui/Modal';
import { Button } from '../components/ui/FormField';

const fmtTime = (d) => new Date(d).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
const fmtDay = (d) => new Date(d).toLocaleDateString('vi-VN');

const Avatar = ({ u, size = 'w-10 h-10' }) => (
  <div className={`${size} rounded-full bg-indigo-500/15 flex items-center justify-center overflow-hidden flex-shrink-0`}>
    {u?.avatarUrl ? <img src={u.avatarUrl} alt="" className="w-full h-full object-cover" /> : <span className="font-bold text-indigo-300 text-sm">{u?.fullName?.[0]}</span>}
  </div>
);

export default function MessagesPage() {
  const { user, accessToken } = useAuthStore();
  const location = useLocation();
  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null); // conversation object
  const [search, setSearch] = useState('');
  const [contactsModal, setContactsModal] = useState(false);
  const socketRef = useRef(null);

  const loadConversations = useCallback(() => {
    chatApi.getConversations(search).then((r) => setConversations(r.data));
  }, [search]);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  // Resolve an optional conversation passed from another page without mirroring it into state.
  const targetConversation = conversations.find((c) => c.id === location.state?.conversationId);
  const activeConversation = active || targetConversation;

  // Socket realtime — REST vẫn là nguồn sự thật, socket chỉ đẩy cập nhật
  useEffect(() => {
    if (!accessToken) return;
    const socket = io('/', { auth: { token: accessToken } });
    socketRef.current = socket;
    socket.on('message:new', () => loadConversations());
    return () => socket.disconnect();
  }, [accessToken, loadConversations]);

  const openConversation = (conv) => {
    setActive(conv);
    if (conv.unreadCount > 0) {
      chatApi.markConversationRead(conv.id).then(loadConversations);
    }
  };

  const startNewChat = async (contact) => {
    const r = await chatApi.createConversation(contact.id);
    setContactsModal(false);
    loadConversations();
    setActive({ ...r.data, unreadCount: 0 });
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex glass overflow-hidden">
      {/* Cột trái — danh sách hội thoại */}
      <div className={`w-full sm:w-80 border-r border-white/10 flex flex-col ${activeConversation ? 'hidden sm:flex' : 'flex'}`}>
        <div className="p-4 border-b border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-white">Tin nhắn</h2>
            <button onClick={() => setContactsModal(true)} className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors" title="Cuộc trò chuyện mới">
              <Plus size={18} />
            </button>
          </div>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm..."
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm px-4">
              <MessageCircle size={28} className="mx-auto mb-2 opacity-30" />
              Chưa có cuộc trò chuyện nào.<br />Bấm + để bắt đầu.
            </div>
          ) : conversations.map((c) => (
            <button
              key={c.id}
              onClick={() => openConversation(c)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${activeConversation?.id === c.id ? 'bg-indigo-500/15' : 'hover:bg-white/5'}`}
            >
              <Avatar u={c.other} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-sm truncate ${c.unreadCount > 0 ? 'font-bold text-white' : 'font-medium text-slate-200'}`}>{c.other?.fullName}</p>
                  {c.lastMessage && <span className="text-[10px] text-slate-500 flex-shrink-0">{fmtTime(c.lastMessage.createdAt)}</span>}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-xs truncate ${c.unreadCount > 0 ? 'text-slate-200' : 'text-slate-500'}`}>
                    {c.lastMessage ? `${c.lastMessage.senderId === user.id ? 'Bạn: ' : ''}${c.lastMessage.body}` : 'Bắt đầu trò chuyện'}
                  </p>
                  {c.unreadCount > 0 && (
                    <span className="bg-indigo-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">{c.unreadCount}</span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Cột phải — cửa sổ chat */}
      <div className={`flex-1 flex-col ${activeConversation ? 'flex' : 'hidden sm:flex'}`}>
      {activeConversation ? (
        <ChatWindow key={activeConversation.id} conversation={activeConversation} me={user} socketRef={socketRef} onBack={() => setActive(null)} onActivity={loadConversations} />
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
            <div className="text-center">
              <MessageCircle size={40} className="mx-auto mb-3 opacity-20" />
              Chọn một cuộc trò chuyện để bắt đầu
            </div>
          </div>
        )}
      </div>

      {contactsModal && <ContactsModal onClose={() => setContactsModal(false)} onPick={startNewChat} />}
    </div>
  );
}

function ChatWindow({ conversation, me, socketRef, onBack, onActivity }) {
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [cursor, setCursor] = useState(null);
  const [otherLastReadAt, setOtherLastReadAt] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const listRef = useRef(null);

  const load = useCallback(async () => {
    const r = await chatApi.getMessages(conversation.id);
    setMessages(r.data.messages);
    setHasMore(r.data.hasMore);
    setCursor(r.data.nextCursor);
    setOtherLastReadAt(r.data.otherLastReadAt);
    setTimeout(() => bottomRef.current?.scrollIntoView(), 50);
  }, [conversation.id]);

  useEffect(() => { load(); }, [load]);

  // Realtime: nhận tin mới / trạng thái đã xem của đúng hội thoại này
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;
    const onNew = ({ conversationId, message }) => {
      if (conversationId !== conversation.id) return;
      setMessages((prev) => prev.some((m) => m.id === message.id) ? prev : [...prev, message]);
      if (message.senderId !== me.id) chatApi.markConversationRead(conversation.id).then(onActivity);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    };
    const onSeen = ({ conversationId, userId, lastReadAt }) => {
      if (conversationId === conversation.id && userId !== me.id) setOtherLastReadAt(lastReadAt);
    };
    socket.on('message:new', onNew);
    socket.on('message:seen', onSeen);
    return () => { socket.off('message:new', onNew); socket.off('message:seen', onSeen); };
  }, [conversation.id, me.id, socketRef, onActivity]);

  const loadMore = async () => {
    const r = await chatApi.getMessages(conversation.id, cursor);
    const prevHeight = listRef.current?.scrollHeight ?? 0;
    setMessages((prev) => [...r.data.messages, ...prev]);
    setHasMore(r.data.hasMore);
    setCursor(r.data.nextCursor);
    // giữ nguyên vị trí cuộn
    requestAnimationFrame(() => {
      if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight - prevHeight;
    });
  };

  const send = async (payload) => {
    setSending(true);
    try {
      const r = await chatApi.sendMessage(conversation.id, payload);
      setMessages((prev) => prev.some((m) => m.id === r.data.id) ? prev : [...prev, r.data]);
      onActivity();
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    } finally { setSending(false); }
  };

  const sendText = async (e) => {
    e?.preventDefault();
    if (!text.trim() || sending) return;
    const body = text;
    setText('');
    await send({ type: 'TEXT', body });
  };

  const sendFile = async (file) => {
    if (!file || sending) return;
    setSending(true);
    try {
      const up = await uploadFile(file);
      await send({
        type: up.data.isImage ? 'IMAGE' : 'FILE',
        fileUrl: up.data.url, fileName: up.data.fileName, fileSize: up.data.fileSize,
      });
    } finally { setSending(false); }
  };

  // Nhóm theo ngày để hiện divider
  let lastDay = null;

  const myLastSeenMsg = [...messages].reverse().find((m) => m.senderId === me.id);
  const seen = myLastSeenMsg && otherLastReadAt && new Date(otherLastReadAt) >= new Date(myLastSeenMsg.createdAt);

  return (
    <>
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
        <button onClick={onBack} className="sm:hidden p-1.5 text-slate-400 hover:text-white">←</button>
        <Avatar u={conversation.other} size="w-9 h-9" />
        <div>
          <p className="font-semibold text-white text-sm">{conversation.other?.fullName}</p>
          <p className="text-[11px] text-indigo-300">{conversation.other?.role === 'TEACHER' ? 'Giảng viên' : conversation.other?.role === 'ORG_ADMIN' ? 'Quản trị' : 'Học viên'}</p>
        </div>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {hasMore && (
          <div className="text-center">
            <button onClick={loadMore} className="text-xs text-indigo-300 hover:underline">Tải tin cũ hơn</button>
          </div>
        )}
        {messages.map((m) => {
          const mine = m.senderId === me.id;
          const day = fmtDay(m.createdAt);
          const divider = day !== lastDay;
          lastDay = day;
          return (
            <div key={m.id}>
              {divider && <p className="text-center text-[10px] text-slate-600 my-3">{day}</p>}
              <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] rounded-2xl px-3.5 py-2 ${mine ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white' : 'bg-white/10 text-slate-100'}`}>
                  {m.type === 'TEXT' && <p className="text-sm whitespace-pre-wrap break-words">{m.body}</p>}
                  {m.type === 'IMAGE' && (
                    <a href={m.fileUrl} target="_blank" rel="noreferrer">
                      <img src={m.fileUrl} alt={m.fileName} className="max-h-52 rounded-lg" />
                    </a>
                  )}
                  {m.type === 'FILE' && (
                    <a href={m.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm hover:underline">
                      <FileText size={16} /> {m.fileName || 'Tệp đính kèm'}
                      {m.fileSize && <span className="text-xs opacity-70">({Math.round(m.fileSize / 1024)} KB)</span>}
                    </a>
                  )}
                  <p className={`text-[10px] mt-1 ${mine ? 'text-indigo-200/70' : 'text-slate-500'}`}>{fmtTime(m.createdAt)}</p>
                </div>
              </div>
            </div>
          );
        })}
        {seen && (
          <p className="text-right text-[10px] text-slate-500 flex items-center justify-end gap-1"><CheckCheck size={12} /> Đã xem</p>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendText} className="flex items-center gap-2 px-4 py-3 border-t border-white/10">
        <label className="p-2 text-slate-400 hover:text-indigo-300 hover:bg-white/5 rounded-lg cursor-pointer transition-colors" title="Gửi file">
          <input type="file" className="hidden" onChange={(e) => { sendFile(e.target.files?.[0]); e.target.value = ''; }} />
          <Paperclip size={17} />
        </label>
        <label className="p-2 text-slate-400 hover:text-indigo-300 hover:bg-white/5 rounded-lg cursor-pointer transition-colors" title="Gửi ảnh">
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { sendFile(e.target.files?.[0]); e.target.value = ''; }} />
          <ImageIcon size={17} />
        </label>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Nhập tin nhắn..."
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button type="submit" disabled={!text.trim() || sending} className="p-2.5 bg-gradient-to-br from-indigo-500 to-violet-600 text-white rounded-xl disabled:opacity-40 hover:brightness-110 transition-all">
          <Send size={16} />
        </button>
      </form>
    </>
  );
}

function ContactsModal({ onClose, onPick }) {
  const [contacts, setContacts] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const t = setTimeout(() => chatApi.getContacts(search).then((r) => setContacts(r.data)), 250);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <Modal title="Cuộc trò chuyện mới" subtitle="Bạn chỉ có thể nhắn tin với thành viên cùng lớp và giảng viên" onClose={onClose} size="sm">
      <div className="space-y-3">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên..."
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
          {!contacts ? <p className="text-center py-8 text-slate-500 text-sm">Đang tải...</p>
            : contacts.length === 0 ? <p className="text-center py-8 text-slate-500 text-sm">Không tìm thấy ai</p>
            : contacts.map((c) => (
              <button key={c.id} onClick={() => onPick(c)} className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-white/5 rounded-lg text-left transition-colors">
                <Avatar u={c} size="w-9 h-9" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-200 truncate">{c.fullName}</p>
                  <p className="text-[11px] text-slate-500">{c.role === 'TEACHER' ? 'Giảng viên' : 'Học viên'} · {c.className}</p>
                </div>
                <MessageCircle size={14} className="text-indigo-300" />
              </button>
            ))}
        </div>
      </div>
    </Modal>
  );
}
