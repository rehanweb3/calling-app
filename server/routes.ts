// Referenced from javascript_websocket blueprint
import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { storage } from "./storage";
import { insertUserSchema, insertContactSchema, insertMessageSchema } from "@shared/schema";
import env from "dotenv";
env.config();

const JWT_SECRET = process.env.SESSION_SECRET || "your-secret-key-change-in-production";
const SALT_ROUNDS = 10;

// Middleware to verify JWT token
const authenticateToken = (req: Request, res: Response, next: Function) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired token" });
    }
    (req as any).user = user;
    next();
  });
};

// WebSocket connection map: userId -> WebSocket
const wsConnections = new Map<string, WebSocket>();

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server setup - referenced from javascript_websocket blueprint
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket, req) => {
    let userId: string | undefined;

    ws.on('message', async (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());

        // Handle authentication
        if (message.type === 'auth') {
          const token = message.token;
          try {
            const decoded = jwt.verify(token, JWT_SECRET) as any;
            userId = decoded.userId;
            if (userId) wsConnections.set(userId, ws);

            // Set user online
            if (userId) await storage.setOnlineStatus({ userId, isOnline: true });

            // Broadcast online status to all connected users
            if (userId) broadcastOnlineStatus(userId, true);

            ws.send(JSON.stringify({ type: 'auth_success', userId }));
          } catch (err) {
            ws.send(JSON.stringify({ type: 'auth_error', error: 'Invalid token' }));
          }
        }

        // Handle sending messages
        if (message.type === 'send_message' && userId) {
          const { receiverId, messageText } = message;
          
          const newMessage = await storage.sendMessage({
            senderId: userId,
            receiverId,
            messageText,
          });

          // Send to receiver if they're online
          const receiverWs = wsConnections.get(receiverId);
          if (receiverWs && receiverWs.readyState === WebSocket.OPEN) {
            receiverWs.send(JSON.stringify({
              type: 'new_message',
              message: newMessage,
            }));
          }

          // Confirm to sender
          ws.send(JSON.stringify({
            type: 'message_sent',
            message: newMessage,
          }));
        }

        // Handle typing indicators
        if (message.type === 'typing' && userId) {
          const { receiverId, isTyping } = message;
          const receiverWs = wsConnections.get(receiverId);
          if (receiverWs && receiverWs.readyState === WebSocket.OPEN) {
            receiverWs.send(JSON.stringify({
              type: 'typing',
              senderId: userId,
              isTyping,
            }));
          }
        }

        // Handle WebRTC signaling for voice calls
        if (message.type === 'call_offer' && userId) {
          const { receiverId, offer } = message;
          const receiverWs = wsConnections.get(receiverId);
          if (receiverWs && receiverWs.readyState === WebSocket.OPEN) {
            receiverWs.send(JSON.stringify({
              type: 'call_offer',
              callerId: userId,
              offer,
            }));
          }
        }

        if (message.type === 'call_answer' && userId) {
          const { callerId, answer } = message;
          const callerWs = wsConnections.get(callerId);
          if (callerWs && callerWs.readyState === WebSocket.OPEN) {
            callerWs.send(JSON.stringify({
              type: 'call_answer',
              answer,
            }));
          }
        }

        if (message.type === 'ice_candidate' && userId) {
          const { targetId, candidate } = message;
          const targetWs = wsConnections.get(targetId);
          if (targetWs && targetWs.readyState === WebSocket.OPEN) {
            targetWs.send(JSON.stringify({
              type: 'ice_candidate',
              senderId: userId,
              candidate,
            }));
          }
        }

        if (message.type === 'call_end' && userId) {
          const { targetId } = message;
          const targetWs = wsConnections.get(targetId);
          if (targetWs && targetWs.readyState === WebSocket.OPEN) {
            targetWs.send(JSON.stringify({
              type: 'call_end',
              senderId: userId,
            }));
          }
        }

      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', async () => {
      if (userId) {
        wsConnections.delete(userId);
        await storage.setOnlineStatus({ userId, isOnline: false });
        broadcastOnlineStatus(userId, false);
      }
    });
  });

  // Helper function to broadcast online status
  function broadcastOnlineStatus(userId: string, isOnline: boolean) {
    const message = JSON.stringify({
      type: 'online_status',
      userId,
      isOnline,
    });

    wsConnections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
  }

  // Auth Routes
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUserByEmail = await storage.getUserByEmail(validatedData.email);
      if (existingUserByEmail) {
        return res.status(400).json({ error: "Email already registered" });
      }

      const existingUserByPhone = await storage.getUserByPhone(validatedData.phone);
      if (existingUserByPhone) {
        return res.status(400).json({ error: "Phone number already registered" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(validatedData.password, SALT_ROUNDS);

      // Create user
      const user = await storage.createUser({
        ...validatedData,
        password: hashedPassword,
      });

      // Initialize online status
      await storage.setOnlineStatus({ userId: user.id, isOnline: false });

      // Generate JWT
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });

      res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
        },
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { emailOrPhone, password } = req.body;

      if (!emailOrPhone || !password) {
        return res.status(400).json({ error: "Email/phone and password required" });
      }

      // Find user by email or phone
      const user = await storage.getUserByEmailOrPhone(emailOrPhone);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Generate JWT
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });

      res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
        },
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Login failed" });
    }
  });

  // Contact Routes
  app.post("/api/contacts", authenticateToken, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.userId;
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({ error: "Email required" });
      }

      // Find user by email
      const contactUser = await storage.getUserByEmail(email);
      if (!contactUser) {
        return res.status(404).json({ error: "User not found with that email" });
      }

      // Don't allow adding yourself
      if (contactUser.id === userId) {
        return res.status(400).json({ error: "Cannot add yourself as a contact" });
      }

      // Check if already a contact
      const existingContact = await storage.getContact(userId, contactUser.id);
      if (existingContact) {
        return res.status(400).json({ error: "Already in your contacts" });
      }

      // Add contact (bidirectional)
      await storage.addContact({ userId, contactId: contactUser.id });
      await storage.addContact({ userId: contactUser.id, contactId: userId });

      res.json({ message: "Contact added successfully", contact: contactUser });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to add contact" });
    }
  });

  app.get("/api/contacts", authenticateToken, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.userId;
      const contacts = await storage.getContacts(userId);

      res.json({ contacts });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to fetch contacts" });
    }
  });

  // Message Routes
  app.get("/api/messages/:contactId", authenticateToken, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.userId;
      const { contactId } = req.params;

      const messages = await storage.getMessages(userId, contactId);
      res.json({ messages });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to fetch messages" });
    }
  });

  app.post("/api/messages", authenticateToken, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.userId;
      const { receiverId, messageText } = req.body;

      if (!receiverId || !messageText) {
        return res.status(400).json({ error: "Receiver and message text required" });
      }

      const message = await storage.sendMessage({
        senderId: userId,
        receiverId,
        messageText,
      });

      res.json({ message });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to send message" });
    }
  });

  // Get current user info
  app.get("/api/user/me", authenticateToken, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.userId;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
        },
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to fetch user" });
    }
  });

  return httpServer;
}
