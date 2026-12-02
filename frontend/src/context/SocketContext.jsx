
import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
    const { user } = useAuth();

    const [socket, setSocket] = useState(null);
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem("token");

        // Don't connect if user is not logged in
        if (!user || !token) {
            setSocket(null);
            setConnected(false);
            return;
        }

        const socketInstance = io(
            import.meta.env.VITE_BACKEND_URL || "http://localhost:5000",
            {
                auth: {
                    token
                },
                autoConnect: true
            }
        );

        socketInstance.on("connect", () => {
            console.log("Socket connected:", socketInstance.id);
            setConnected(true);
        });

        socketInstance.on("disconnect", () => {
            console.log("Socket disconnected");
            setConnected(false);
        });

        socketInstance.on("connect_error", (error) => {
            console.error("Socket connection error:", error.message);
            setConnected(false);
        });

        setSocket(socketInstance);

        return () => {
            socketInstance.disconnect();
            setSocket(null);
            setConnected(false);
        };
    }, [user]);

    return (
        <SocketContext.Provider value={{ socket, connected }}>
            {children}
        </SocketContext.Provider>
    );
};

export const useSocket = () => {
    return useContext(SocketContext);
};
