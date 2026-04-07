import { Server } from "socket.io";
import { parseAuth } from "../middleware/access.js";

let ioInstance = null;

const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  ioInstance.on("connection", (socket) => {
    const token =
      socket.handshake?.auth?.token ||
      socket.handshake?.headers?.authorization?.replace(/^Bearer\s+/i, "") ||
      "";

    const payload = parseAuth({ headers: { authorization: token ? `Bearer ${token}` : "" } });

    if (!payload?.type) {
      socket.disconnect(true);
      return;
    }

    socket.data.auth = payload;

    if (payload.type === "admin") {
      socket.join("admins");
    }

    if (payload.type === "restaurant" && payload.id) {
      socket.join(`restaurant:${payload.id}`);
    }

    if (payload.type === "delivery_partner" && payload.id) {
      socket.join(`partner:${payload.id}`);
    }
  });

  return ioInstance;
};

const getIO = () => ioInstance;

const emitChatMessage = ({ restaurantId, message }) => {
  if (!ioInstance || !restaurantId || !message) return;
  const payload = { restaurantId: String(restaurantId), message };
  ioInstance.to("admins").emit("chat:new", payload);
  ioInstance.to(`restaurant:${restaurantId}`).emit("chat:new", payload);
};

export { initSocket, getIO, emitChatMessage };
