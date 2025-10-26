import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Phone, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { VoiceCallInterface } from "./VoiceCallInterface";
import { useAuth } from "@/hooks/useAuth";
import { useWebSocket } from "@/components/WebSocketProvider";
import { api } from "@/lib/api";

interface Message {
  id: string;
  messageText: string;
  senderId: string;
  receiverId: string;
  timestamp: string;
  read: boolean;
}

interface ChatScreenProps {
  contactId: string;
  contactName?: string;
  onBack?: () => void;
}

export function ChatScreen({ contactId, contactName, onBack }: ChatScreenProps) {
  const [messageText, setMessageText] = useState("");
  const [showCall, setShowCall] = useState(false);
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { user, token } = useAuth();
  const { sendMessage: sendWsMessage, on, off, onlineUsers } = useWebSocket();

  const { data: messagesData, isLoading } = useQuery({
    queryKey: ["/api/messages", contactId],
    queryFn: () => api.messages.get(contactId, token!),
    enabled: !!token && !!contactId,
  });

  const { data: contactsData } = useQuery({
    queryKey: ["/api/contacts"],
    queryFn: () => api.contacts.getAll(token!),
    enabled: !!token,
  });

  const contact = contactsData?.contacts?.find(
    (c: any) => c.contactId === contactId
  )?.contact;

  const displayName = contactName || contact?.name || "Contact";
  const isOnline = onlineUsers.has(contactId);

  useEffect(() => {
    if (messagesData?.messages) {
      setLocalMessages(messagesData.messages);
    }
  }, [messagesData]);

  useEffect(() => {
    // Listen for new messages
    on("new_message", (data: any) => {
      if (
        data.message.senderId === contactId ||
        data.message.receiverId === contactId
      ) {
        setLocalMessages((prev) => [...prev, data.message]);
      }
    });

    on("message_sent", (data: any) => {
      // Update local message with server response
      setLocalMessages((prev) => [...prev, data.message]);
    });

    return () => {
      off("new_message");
      off("message_sent");
    };
  }, [contactId, on, off]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || !user) return;

    // Send via WebSocket
    sendWsMessage({
      type: "send_message",
      receiverId: contactId,
      messageText: messageText.trim(),
    });

    setMessageText("");
  };

  useEffect(() => {
    // Scroll to bottom when messages change
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [localMessages]);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  if (showCall) {
    return (
      <VoiceCallInterface
        contactId={contactId}
        contactName={displayName}
        onEndCall={() => setShowCall(false)}
      />
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-border flex-shrink-0">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={onBack}
              data-testid="button-back"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
          )}
          <div className="relative">
            <Avatar className="w-10 h-10">
              <AvatarFallback className="bg-primary text-primary-foreground font-medium">
                {getInitials(displayName)}
              </AvatarFallback>
            </Avatar>
            {isOnline && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-status-online rounded-full border-2 border-background" />
            )}
          </div>
          <div>
            <p className="text-base font-medium" data-testid="text-contact-name">
              {displayName}
            </p>
            <p className="text-xs text-muted-foreground" data-testid="text-contact-status">
              {isOnline ? "Online" : "Offline"}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setShowCall(true)}
          data-testid="button-call"
        >
          <Phone className="w-5 h-5" />
        </Button>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-6 py-4" ref={scrollRef}>
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className={i % 2 === 0 ? "flex justify-end" : "flex justify-start"}>
                <Skeleton className="h-16 w-64 rounded-2xl" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {localMessages.length === 0 ? (
              <div className="flex items-center justify-center h-64">
                <p className="text-muted-foreground text-sm">No messages yet. Start the conversation!</p>
              </div>
            ) : (
              localMessages.map((message) => {
                const isSent = message.senderId === user?.id;
                return (
                  <div
                    key={message.id}
                    className={`flex ${isSent ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-md px-4 py-2 rounded-2xl ${
                        isSent
                          ? "bg-primary text-primary-foreground rounded-br-sm"
                          : "bg-card text-card-foreground rounded-bl-sm"
                      }`}
                      data-testid={`message-${message.id}`}
                    >
                      <p className="text-sm">{message.messageText}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <span className="text-xs opacity-70">
                          {formatTime(message.timestamp)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </ScrollArea>

      {/* Message Input */}
      <div className="h-16 px-4 flex items-center gap-2 border-t border-border flex-shrink-0">
        <form onSubmit={handleSendMessage} className="flex items-center gap-2 w-full">
          <Input
            type="text"
            placeholder="Type a message..."
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            className="flex-1 rounded-full"
            data-testid="input-message"
          />
          <Button
            type="submit"
            size="icon"
            className="rounded-full flex-shrink-0"
            disabled={!messageText.trim()}
            data-testid="button-send"
          >
            <Send className="w-5 h-5" />
          </Button>
        </form>
      </div>
    </div>
  );
}
