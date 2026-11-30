import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { jwtSecret } from "../config/env.js";
import { prismaAdmin } from "./prisma.js";
import { resolveAgoraUidForUser } from "../modules/live/agoraUid.js";

const ACTIVE_ENROLL_STATUSES = new Set(["ENROLLED", "IN_PROGRESS", "COMPLETED"]);

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: "*", methods: ["GET", "POST"] },
  });

  // Xác thực JWT + load user từ DB (kiểm tra trạng thái user, role và organization)
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Unauthorized"));
    try {
      const payload = jwt.verify(token, jwtSecret);
      const user = await prismaAdmin.user.findUnique({
        where: { id: payload.userId },
        select: {
          id: true,
          fullName: true,
          avatarUrl: true,
          status: true,
          organizationId: true,
          organization: { select: { status: true } },
          roles: { include: { role: { select: { name: true } } } },
        },
      });
      if (!user || user.status !== "ACTIVE") return next(new Error("Unauthorized"));
      if (user.organization && user.organization.status !== "ACTIVE") {
        return next(new Error("Organization suspended"));
      }
      socket.user = {
        userId: user.id,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl || null,
        roles: user.roles.map((r) => r.role.name),
        organizationId: user.organizationId,
      };
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  const leaveCurrentRoom = async (socket) => {
    const room = socket.data?.room;
    if (!room) return;

    const userId = socket.user.userId;
    const agoraUid = socket.data?.participant?.agoraUid ?? null;

    socket.data.room = null;
    socket.data.sessionId = null;
    socket.data.participant = null;

    await socket.leave(room);

    // Chỉ phát room:left nếu user không còn socket nào khác đang ở trong phòng (tránh race khi reconnect/multi-tab)
    const remaining = await io.in(room).fetchSockets();
    const stillInRoom = remaining.some((s) => s.user?.userId === userId);
    if (!stillInRoom) {
      io.to(room).emit("room:left", { userId, agoraUid });
    }
  };

  io.on("connection", (socket) => {
    // Phòng cá nhân — nhận thông báo tin nhắn mới ở mọi trang
    socket.join(userRoom(socket.user.organizationId, socket.user.userId));

    socket.on("join-room", async ({ sessionId, micOn, camOn } = {}) => {
      if (!sessionId) {
        socket.emit("room:error", { message: "Missing sessionId" });
        return;
      }

      // Session phải thuộc organization của user — chặn join chéo tenant
      const session = await prismaAdmin.liveSession.findFirst({
        where: { id: sessionId, class: { organizationId: socket.user.organizationId } },
        select: {
          id: true,
          classId: true,
          class: { select: { teacherId: true } },
        },
      });
      if (!session) {
        socket.emit("room:error", { message: "Session not found" });
        return;
      }

      const isOrgAdmin = socket.user.roles.includes("ORG_ADMIN");
      const isTeacher = session.class.teacherId === socket.user.userId;
      if (!isOrgAdmin && !isTeacher) {
        const enrollment = await prismaAdmin.enrollment.findUnique({
          where: { classId_studentId: { classId: session.classId, studentId: socket.user.userId } },
          select: { status: true },
        });
        if (!enrollment || !ACTIVE_ENROLL_STATUSES.has(enrollment.status)) {
          socket.emit("room:error", { message: "You are not enrolled in this class" });
          return;
        }
      }

      const role = isTeacher ? "TEACHER" : isOrgAdmin ? "ORG_ADMIN" : "STUDENT";
      const attendances = await prismaAdmin.sessionAttendance.findMany({
        where: { sessionId: session.id },
        select: { userId: true, agoraUid: true },
      });
      const agoraUid = resolveAgoraUidForUser(socket.user.userId, attendances);

      // Room name do server tính, prefix theo org — client không kiểm soát được
      const room = `org:${socket.user.organizationId}:session:${session.id}`;
      if (socket.data.room && socket.data.room !== room) {
        await leaveCurrentRoom(socket);
      }

      const participant = {
        userId: socket.user.userId,
        fullName: socket.user.fullName,
        name: socket.user.fullName,
        avatarUrl: socket.user.avatarUrl,
        agoraUid,
        role,
        micOn: typeof micOn === "boolean" ? micOn : true,
        camOn: typeof camOn === "boolean" ? camOn : true,
      };

      socket.data.room = room;
      socket.data.sessionId = session.id;
      socket.data.name = socket.user.fullName;
      socket.data.participant = participant;

      await socket.join(room);

      // Gửi danh sách toàn bộ người đang có mặt trong phòng cho client vừa vào
      const socketsInRoom = await io.in(room).fetchSockets();
      const byUserId = new Map();
      for (const s of socketsInRoom) {
        if (s.data?.participant?.userId) {
          byUserId.set(s.data.participant.userId, s.data.participant);
        }
      }

      socket.emit("room:participants", {
        sessionId: session.id,
        teacherId: session.class.teacherId,
        participants: Array.from(byUserId.values()),
      });

      io.to(room).emit("room:joined", participant);
    });

    socket.on("media:state", ({ micOn, camOn } = {}) => {
      if (!socket.data?.room || !socket.data?.participant) return;
      if (typeof micOn === "boolean") socket.data.participant.micOn = micOn;
      if (typeof camOn === "boolean") socket.data.participant.camOn = camOn;
      socket.to(socket.data.room).emit("room:media-state", {
        userId: socket.user.userId,
        agoraUid: socket.data.participant.agoraUid,
        micOn: socket.data.participant.micOn,
        camOn: socket.data.participant.camOn,
      });
    });

    socket.on("leave-room", () => {
      leaveCurrentRoom(socket).catch(() => {});
    });

    // Các event quiz chỉ phát trong room đã join — bỏ qua sessionId từ client
    socket.on("quiz:launch", ({ quiz }) => {
      if (socket.data.room) socket.to(socket.data.room).emit("quiz:launched", quiz);
    });

    socket.on("quiz:submit", ({ result }) => {
      if (socket.data.room) {
        socket.to(socket.data.room).emit("quiz:result", {
          userId: socket.user.userId,
          name: socket.user.fullName,
          ...result,
        });
      }
    });

    socket.on("quiz:end", () => {
      if (socket.data.room) socket.to(socket.data.room).emit("quiz:ended");
    });

    socket.on("disconnect", () => {
      leaveCurrentRoom(socket).catch(() => {});
    });
  });

  return io;
};

export const getIO = () => io;

// Tên phòng do server tính — client không kiểm soát được
export const userRoom = (orgId, userId) => `org:${orgId}:user:${userId}`;

// Đẩy sự kiện tới danh sách user (bỏ qua nếu socket chưa khởi tạo)
export const emitToUsers = (orgId, userIds, event, payload) => {
  if (!io) return;
  for (const uid of userIds) io.to(userRoom(orgId, uid)).emit(event, payload);
};
