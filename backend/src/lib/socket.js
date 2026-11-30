import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { jwtSecret } from "../config/env.js";
import { prismaAdmin } from "./prisma.js";
import { toAgoraUid } from "../modules/live/live.service.js";

let io;
const roomParticipants = new Map();

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: "*", methods: ["GET", "POST"] },
  });

  // Xác thực JWT + load user từ DB (kiểm tra trạng thái user và organization)
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Unauthorized"));
    try {
      const payload = jwt.verify(token, jwtSecret);
      const user = await prismaAdmin.user.findUnique({
        where: { id: payload.userId },
        select: {
          id: true, fullName: true, status: true, organizationId: true,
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
        organizationId: user.organizationId,
        roles: user.roles.map((x) => x.role.name),
      };
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    // Phòng cá nhân — nhận thông báo tin nhắn mới ở mọi trang
    socket.join(userRoom(socket.user.organizationId, socket.user.userId));

    socket.on("join-room", async ({ sessionId, name }) => {
      // Session phải thuộc organization của user — chặn join chéo tenant
      const session = await prismaAdmin.liveSession.findFirst({
        where: { id: sessionId, class: { organizationId: socket.user.organizationId } },
        select: { id: true },
      });
      if (!session) {
        socket.emit("room:error", { message: "Session not found" });
        return;
      }

      // Room name do server tính, prefix theo org — client không kiểm soát được
      const room = `org:${socket.user.organizationId}:session:${sessionId}`;
      socket.join(room);
      socket.data.room = room;
      socket.data.name = name || `User ${socket.user.userId}`;
      const agoraUid = toAgoraUid(socket.user.userId);
      const participant = {
        userId: socket.user.userId,
        agoraUid,
        name: socket.data.name,
        roles: socket.user.roles,
      };
      if (!roomParticipants.has(room)) roomParticipants.set(room, new Map());
      roomParticipants.get(room).set(socket.user.userId, participant);
      socket.emit("room:roster", [...roomParticipants.get(room).values()]);
      io.to(room).emit("room:joined", {
        userId: socket.user.userId,
        name: socket.data.name,
        agoraUid,
        roles: socket.user.roles,
      });
    });

    // Các event quiz chỉ phát trong room đã join — bỏ qua sessionId từ client
    socket.on("quiz:launch", ({ quiz }) => {
      if (socket.data.room) socket.to(socket.data.room).emit("quiz:launched", quiz);
    });

    socket.on("quiz:submit", ({ result }) => {
      if (socket.data.room) {
        socket.to(socket.data.room).emit("quiz:result", {
          userId: socket.user.userId,
          name: socket.data.name,
          ...result,
        });
      }
    });

    socket.on("quiz:end", () => {
      if (socket.data.room) socket.to(socket.data.room).emit("quiz:ended");
    });

    socket.on("disconnect", () => {
      const room = socket.data?.room;
      if (room) {
        const participants = roomParticipants.get(room);
        participants?.delete(socket.user.userId);
        if (participants?.size === 0) roomParticipants.delete(room);
        socket.to(room).emit("room:left", { userId: socket.user.userId });
      }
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
