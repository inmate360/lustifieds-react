import { Server as SocketIOServer } from "socket.io";
import type { Server as HTTPServer } from "http";
import { sdk } from "./sdk";

export interface SocketUser {
  userId: number;
  socketId: string;
}

const onlineUsers = new Map<number, Set<string>>();

export function setupSocketIO(httpServer: HTTPServer) {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
    path: "/socket.io/",
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      // Create a mock request object for SDK authentication
      const mockReq = {
        headers: socket.handshake.headers,
        cookies: socket.handshake.headers.cookie,
      } as any;

      const user = await sdk.authenticateRequest(mockReq);

      if (!user) {
        return next(new Error("Authentication required"));
      }

      // Attach user info to socket
      socket.data.userId = user.id;
      socket.data.openId = user.openId;
      socket.data.user = user;

      next();
    } catch (error) {
      next(new Error("Authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId;

    if (!userId) {
      socket.disconnect();
      return;
    }

    // Track online users
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId)!.add(socket.id);

    console.log(`[Socket.io] User ${userId} connected (${socket.id})`);

    // Broadcast online status
    socket.broadcast.emit("user:online", { userId });

    // Handle typing indicators
    socket.on("typing:start", ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit("typing:start", {
        userId,
        conversationId,
      });
    });

    socket.on("typing:stop", ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit("typing:stop", {
        userId,
        conversationId,
      });
    });

    // Join conversation room
    socket.on("conversation:join", ({ conversationId }) => {
      socket.join(`conversation:${conversationId}`);
      console.log(`[Socket.io] User ${userId} joined conversation ${conversationId}`);
    });

    // Leave conversation room
    socket.on("conversation:leave", ({ conversationId }) => {
      socket.leave(`conversation:${conversationId}`);
      console.log(`[Socket.io] User ${userId} left conversation ${conversationId}`);
    });

    // Handle disconnect
    socket.on("disconnect", () => {
      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);
          // Broadcast offline status
          socket.broadcast.emit("user:offline", { userId });
        }
      }
      console.log(`[Socket.io] User ${userId} disconnected (${socket.id})`);
    });
  });

  return io;
}

export function emitToUser(io: SocketIOServer, userId: number, event: string, data: any) {
  const userSockets = onlineUsers.get(userId);
  if (userSockets) {
    userSockets.forEach((socketId) => {
      io.to(socketId).emit(event, data);
    });
  }
}

export function emitToConversation(io: SocketIOServer, conversationId: number, event: string, data: any) {
  io.to(`conversation:${conversationId}`).emit(event, data);
}

export function isUserOnline(userId: number): boolean {
  return onlineUsers.has(userId) && onlineUsers.get(userId)!.size > 0;
}

export function getOnlineUsers(): number[] {
  return Array.from(onlineUsers.keys());
}
