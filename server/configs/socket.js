import { Server } from "socket.io";

export let io;

export const initializeSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        const allowed = [process.env.CLIENT_URL, process.env.FRONTEND_URL, "http://localhost:5173"]
          .filter(Boolean)
          .flatMap((value) => value.split(","))
          .map((value) => value.trim().replace(/\/+$/, ""));
        const ok = !origin || allowed.includes(origin);
        if (!ok) console.log("Socket.IO blocked origin:", origin, "| allowed:", allowed.join(", "));
        callback(null, ok);
      },
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  return io;
};
