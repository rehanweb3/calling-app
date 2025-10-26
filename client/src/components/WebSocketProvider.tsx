// Referenced from javascript_websocket blueprint
import { createContext, useContext, useEffect, useRef, useState, useCallback, ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";

interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

interface WebSocketContextType {
  isConnected: boolean;
  sendMessage: (message: WebSocketMessage) => void;
  on: (eventType: string, handler: (data: any) => void) => void;
  off: (eventType: string) => void;
  onlineUsers: Set<string>;
}

const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

export function WebSocketProvider({ children }: { children: ReactNode }) {
  const { token, user } = useAuth();
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const messageHandlers = useRef<Map<string, Set<(data: any) => void>>>(new Map());

  useEffect(() => {
    if (!token || !user) return;

    // Connect to WebSocket server - referenced from javascript_websocket blueprint
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    // In development, use port 5000 for the backend server
    const isDevelopment = import.meta.env.DEV;
    const host = isDevelopment ? `${window.location.hostname}:5000` : window.location.host;
    const wsUrl = `${protocol}//${host}/ws`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      // Authenticate with WebSocket
      ws.send(JSON.stringify({ type: 'auth', token }));
    };

    ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        
        // Handle online status updates
        if (message.type === 'online_status') {
          setOnlineUsers(prev => {
            const newSet = new Set(prev);
            if (message.isOnline) {
              newSet.add(message.userId);
            } else {
              newSet.delete(message.userId);
            }
            return newSet;
          });
        }

        // Call all registered handlers for this message type
        const handlers = messageHandlers.current.get(message.type);
        if (handlers) {
          handlers.forEach(handler => handler(message));
        }
      } catch (error) {
        console.error('WebSocket message parse error:', error);
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    return () => {
      ws.close();
    };
  }, [token, user]);

  const sendMessage = useCallback((message: WebSocketMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  const on = useCallback((eventType: string, handler: (data: any) => void) => {
    if (!messageHandlers.current.has(eventType)) {
      messageHandlers.current.set(eventType, new Set());
    }
    messageHandlers.current.get(eventType)!.add(handler);
  }, []);

  const off = useCallback((eventType: string, handler?: (data: any) => void) => {
    if (handler) {
      const handlers = messageHandlers.current.get(eventType);
      if (handlers) {
        handlers.delete(handler);
      }
    } else {
      messageHandlers.current.delete(eventType);
    }
  }, []);

  return (
    <WebSocketContext.Provider
      value={{
        isConnected,
        sendMessage,
        on,
        off,
        onlineUsers,
      }}
    >
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocket() {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error("useWebSocket must be used within WebSocketProvider");
  }
  return context;
}
