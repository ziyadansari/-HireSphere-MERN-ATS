
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/userModel");

const initializeSocket = (server) => {
    const allowedOrigin =
        process.env.FRONTEND_URL || "http://localhost:5173";

    const io = new Server(server, {
        cors: {
            origin: allowedOrigin,
            methods: ["GET", "POST"],
            credentials: true
        }
    });

    // Authenticate socket connection using JWT
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;

            if (!token) {
                return next(new Error("Authentication token required"));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            const user = await User.findById(decoded.id).select("-password");

            if (!user || !user.isActive) {
                return next(new Error("Unauthorized socket connection"));
            }

            socket.user = {
                id: user._id.toString(),
                role: user.role
            };

            next();

        } catch (error) {
            next(new Error("Invalid or expired token"));
        }
    });

    // Connect each user to their private room
    io.on("connection", (socket) => {
        const userRoom = `user:${socket.user.id}`;

        socket.join(userRoom);

        console.log(`User connected to Socket.IO: ${socket.user.id}`);

        socket.on("disconnect", () => {
            console.log(`User disconnected: ${socket.user.id}`);
        });
    });

    return io;
};

module.exports = initializeSocket;
