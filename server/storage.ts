// Referenced from javascript_database blueprint
import { 
  users, 
  contacts, 
  messages, 
  onlineStatus,
  type User, 
  type InsertUser,
  type Contact,
  type InsertContact,
  type Message,
  type InsertMessage,
  type OnlineStatus,
  type InsertOnlineStatus,
  type ContactWithUser,
  type MessageWithUsers,
} from "@shared/schema";
import { db } from "./db";
import { eq, or, and, desc } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  getUserByEmailOrPhone(emailOrPhone: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Contact operations
  addContact(contact: InsertContact): Promise<Contact>;
  getContacts(userId: string): Promise<ContactWithUser[]>;
  getContact(userId: string, contactId: string): Promise<Contact | undefined>;
  
  // Message operations
  sendMessage(message: InsertMessage): Promise<Message>;
  getMessages(userId: string, contactId: string): Promise<Message[]>;
  markMessageAsRead(messageId: string): Promise<void>;
  
  // Online status operations
  setOnlineStatus(status: InsertOnlineStatus): Promise<void>;
  getOnlineStatus(userId: string): Promise<OnlineStatus | undefined>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.phone, phone));
    return user || undefined;
  }

  async getUserByEmailOrPhone(emailOrPhone: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(or(eq(users.email, emailOrPhone), eq(users.phone, emailOrPhone)));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  // Contact operations
  async addContact(insertContact: InsertContact): Promise<Contact> {
    const [contact] = await db
      .insert(contacts)
      .values(insertContact)
      .returning();
    return contact;
  }

  async getContacts(userId: string): Promise<ContactWithUser[]> {
    const userContacts = await db
      .select({
        id: contacts.id,
        userId: contacts.userId,
        contactId: contacts.contactId,
        createdAt: contacts.createdAt,
        contactUser: users,
        onlineStatus: onlineStatus,
      })
      .from(contacts)
      .where(eq(contacts.userId, userId))
      .leftJoin(users, eq(contacts.contactId, users.id))
      .leftJoin(onlineStatus, eq(onlineStatus.userId, contacts.contactId));

    return userContacts.map(row => ({
      id: row.id,
      userId: row.userId,
      contactId: row.contactId,
      createdAt: row.createdAt,
      contact: {
        ...row.contactUser!,
        onlineStatus: row.onlineStatus || undefined,
      },
    }));
  }

  async getContact(userId: string, contactId: string): Promise<Contact | undefined> {
    const [contact] = await db
      .select()
      .from(contacts)
      .where(and(eq(contacts.userId, userId), eq(contacts.contactId, contactId)));
    return contact || undefined;
  }

  // Message operations
  async sendMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async getMessages(userId: string, contactId: string): Promise<Message[]> {
    const msgs = await db
      .select()
      .from(messages)
      .where(
        or(
          and(eq(messages.senderId, userId), eq(messages.receiverId, contactId)),
          and(eq(messages.senderId, contactId), eq(messages.receiverId, userId))
        )
      )
      .orderBy(desc(messages.timestamp));
    
    return msgs.reverse(); // Return in chronological order
  }

  async markMessageAsRead(messageId: string): Promise<void> {
    await db
      .update(messages)
      .set({ read: true })
      .where(eq(messages.id, messageId));
  }

  // Online status operations
  async setOnlineStatus(status: InsertOnlineStatus): Promise<void> {
    await db
      .insert(onlineStatus)
      .values(status)
      .onConflictDoUpdate({
        target: onlineStatus.userId,
        set: {
          isOnline: status.isOnline,
          lastSeen: new Date(),
        },
      });
  }

  async getOnlineStatus(userId: string): Promise<OnlineStatus | undefined> {
    const [status] = await db
      .select()
      .from(onlineStatus)
      .where(eq(onlineStatus.userId, userId));
    return status || undefined;
  }
}

export const storage = new DatabaseStorage();
