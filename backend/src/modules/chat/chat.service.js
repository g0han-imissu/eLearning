import prisma from "../../lib/prisma.js";
import ApiError from "../../utils/apiError.js";
import { emitToUsers } from "../../lib/socket.js";

const ACTIVE_ENROLL = ["ENROLLED", "IN_PROGRESS", "COMPLETED"];
const MEMBER_SELECT = { id: true, fullName: true, avatarUrl: true, roles: { select: { role: { select: { name: true } } } } };

const publicUser = (u) => ({
  id: u.id,
  fullName: u.fullName,
  avatarUrl: u.avatarUrl,
  role: u.roles?.some((r) => r.role.name === "TEACHER") ? "TEACHER"
    : u.roles?.some((r) => r.role.name === "ORG_ADMIN") ? "ORG_ADMIN" : "STUDENT",
});

/* ============ Kiểm tra quyền — trái tim của bảo mật chat ============ */

// Hai người chỉ được nhắn tin nếu cùng org (tự đảm bảo nhờ tenant scoping)
// VÀ chia sẻ ít nhất một lớp: SV↔SV cùng lớp, hoặc SV↔GV của lớp đó
const findSharedClass = (userA, userB) =>
  prisma.class.findFirst({
    where: {
      OR: [
        { teacherId: userA, enrollments: { some: { studentId: userB, status: { in: ACTIVE_ENROLL } } } },
        { teacherId: userB, enrollments: { some: { studentId: userA, status: { in: ACTIVE_ENROLL } } } },
        {
          AND: [
            { enrollments: { some: { studentId: userA, status: { in: ACTIVE_ENROLL } } } },
            { enrollments: { some: { studentId: userB, status: { in: ACTIVE_ENROLL } } } },
          ],
        },
      ],
    },
    select: { id: true },
  });

const assertCanMessage = async (meId, otherUserId) => {
  if (meId === otherUserId) throw new ApiError(400, "Không thể nhắn tin cho chính mình");
  // User khác org: client đã scope → trả null → 404, không lộ sự tồn tại
  const other = await prisma.user.findFirst({
    where: { id: otherUserId, status: "ACTIVE" },
    select: MEMBER_SELECT,
  });
  if (!other) throw new ApiError(404, "Không tìm thấy người dùng");
  const shared = await findSharedClass(meId, otherUserId);
  if (!shared) throw new ApiError(403, "Bạn chỉ có thể nhắn tin với thành viên cùng lớp hoặc giảng viên của lớp");
  return { other, sharedClassId: shared.id };
};

const assertMember = async (conversationId, userId) => {
  // Conversation đã được extension scope theo org → đổi ID cũng chỉ 404
  const member = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
  });
  if (!member) throw new ApiError(404, "Conversation not found");
  return member;
};

/* ============ Conversations ============ */

export const createOrGetConversation = async ({ meId, otherUserId, classId, reqUser }) => {
  const { other, sharedClassId } = await assertCanMessage(meId, otherUserId);

  // Idempotent: đã có hội thoại 1-1 giữa 2 người thì trả lại
  const existing = await prisma.conversation.findFirst({
    where: {
      AND: [
        { members: { some: { userId: meId } } },
        { members: { some: { userId: otherUserId } } },
        { members: { every: { userId: { in: [meId, otherUserId] } } } },
      ],
    },
    include: { members: { include: { user: { select: MEMBER_SELECT } } } },
  });
  if (existing) return formatConversation(existing, meId);

  const conversation = await prisma.conversation.create({
    data: {
      organizationId: reqUser.organizationId,
      classId: classId ?? sharedClassId,
      members: { create: [{ userId: meId }, { userId: otherUserId }] },
    },
    include: { members: { include: { user: { select: MEMBER_SELECT } } } },
  });
  return formatConversation(conversation, meId);
};

const formatConversation = (conv, meId, extra = {}) => {
  const other = conv.members.find((m) => m.userId !== meId);
  return {
    id: conv.id,
    classId: conv.classId,
    lastMessageAt: conv.lastMessageAt,
    other: other ? publicUser(other.user) : null,
    ...extra,
  };
};

export const listConversations = async ({ meId, search }) => {
  const conversations = await prisma.conversation.findMany({
    where: {
      members: { some: { userId: meId } },
      ...(search && {
        members: {
          some: { userId: { not: meId }, user: { fullName: { contains: search, mode: "insensitive" } } },
        },
      }),
    },
    orderBy: { lastMessageAt: "desc" },
    take: 50,
    include: {
      members: { include: { user: { select: MEMBER_SELECT } } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  return Promise.all(
    conversations.map(async (conv) => {
      const myMember = conv.members.find((m) => m.userId === meId);
      const unreadCount = await prisma.message.count({
        where: {
          conversationId: conv.id,
          senderId: { not: meId },
          createdAt: { gt: myMember.lastReadAt },
        },
      });
      const last = conv.messages[0] ?? null;
      return formatConversation(conv, meId, {
        lastMessage: last && {
          type: last.type,
          body: last.type === "TEXT" ? last.body : (last.type === "IMAGE" ? "🖼 Hình ảnh" : `📎 ${last.fileName || "Tệp đính kèm"}`),
          senderId: last.senderId,
          createdAt: last.createdAt,
        },
        unreadCount,
      });
    })
  );
};

/* ============ Messages ============ */

export const getMessages = async ({ conversationId, meId, cursor, limit = 30 }) => {
  await assertMember(conversationId, meId);
  const take = Math.min(Number(limit) || 30, 100);

  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: take + 1,
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    include: { sender: { select: { id: true, fullName: true, avatarUrl: true } } },
  });

  const hasMore = messages.length > take;
  const page = hasMore ? messages.slice(0, take) : messages;

  // Trạng thái "đã xem": lastReadAt của người còn lại
  const others = await prisma.conversationMember.findMany({
    where: { conversationId, userId: { not: meId } },
    select: { lastReadAt: true },
  });
  const otherLastReadAt = others[0]?.lastReadAt ?? null;

  return {
    messages: page.reverse(), // trả về theo thứ tự cũ → mới cho UI
    hasMore,
    nextCursor: hasMore ? page[0].id : null,
    otherLastReadAt,
  };
};

export const sendMessage = async ({ conversationId, meId, reqUser, type = "TEXT", body, fileUrl, fileName, fileSize }) => {
  await assertMember(conversationId, meId);

  if (type === "TEXT") {
    if (!body || !body.trim()) throw new ApiError(400, "Tin nhắn trống");
    if (body.length > 4000) throw new ApiError(400, "Tin nhắn tối đa 4000 ký tự");
  } else if (!fileUrl) {
    throw new ApiError(400, "Thiếu file đính kèm");
  }

  const [message] = await Promise.all([
    prisma.message.create({
      data: {
        conversationId, senderId: meId, type,
        body: body?.trim() || null,
        fileUrl: fileUrl || null, fileName: fileName || null, fileSize: fileSize || null,
      },
      include: { sender: { select: { id: true, fullName: true, avatarUrl: true } } },
    }),
  ]);

  await Promise.all([
    prisma.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: message.createdAt } }),
    prisma.conversationMember.update({
      where: { conversationId_userId: { conversationId, userId: meId } },
      data: { lastReadAt: message.createdAt },
    }),
  ]);

  // Realtime là kênh phụ — REST vẫn là nguồn sự thật
  const members = await prisma.conversationMember.findMany({ where: { conversationId }, select: { userId: true } });
  emitToUsers(reqUser.organizationId, members.map((m) => m.userId), "message:new", { conversationId, message });

  return message;
};

export const markRead = async ({ conversationId, meId, reqUser }) => {
  await assertMember(conversationId, meId);
  const now = new Date();
  await prisma.conversationMember.update({
    where: { conversationId_userId: { conversationId, userId: meId } },
    data: { lastReadAt: now },
  });
  const members = await prisma.conversationMember.findMany({ where: { conversationId }, select: { userId: true } });
  emitToUsers(reqUser.organizationId, members.map((m) => m.userId), "message:seen", { conversationId, userId: meId, lastReadAt: now });
  return { message: "OK" };
};

export const unreadTotal = async ({ meId }) => {
  const memberships = await prisma.conversationMember.findMany({
    where: { userId: meId },
    select: { conversationId: true, lastReadAt: true },
  });
  if (memberships.length === 0) return { total: 0 };
  const counts = await Promise.all(
    memberships.map((m) =>
      prisma.message.count({
        where: { conversationId: m.conversationId, senderId: { not: meId }, createdAt: { gt: m.lastReadAt } },
      })
    )
  );
  return { total: counts.reduce((s, c) => s + c, 0) };
};

/* ============ Danh bạ — những người tôi được phép chat ============ */

export const getContacts = async ({ meId, search }) => {
  // Lớp tôi dạy hoặc tôi học
  const classes = await prisma.class.findMany({
    where: {
      OR: [
        { teacherId: meId },
        { enrollments: { some: { studentId: meId, status: { in: ACTIVE_ENROLL } } } },
      ],
    },
    include: {
      teacher: { select: MEMBER_SELECT },
      enrollments: {
        where: { status: { in: ACTIVE_ENROLL } },
        include: { student: { select: MEMBER_SELECT } },
      },
    },
  });

  const seen = new Map();
  for (const c of classes) {
    if (c.teacher.id !== meId) seen.set(c.teacher.id, { ...publicUser(c.teacher), className: c.title });
    for (const e of c.enrollments) {
      if (e.student.id !== meId && !seen.has(e.student.id)) {
        seen.set(e.student.id, { ...publicUser(e.student), className: c.title });
      }
    }
  }

  let contacts = [...seen.values()];
  if (search) {
    const q = search.toLowerCase();
    contacts = contacts.filter((c) => c.fullName.toLowerCase().includes(q));
  }
  return contacts.slice(0, 100);
};
