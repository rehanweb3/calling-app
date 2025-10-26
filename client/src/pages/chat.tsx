import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ChatList } from "@/components/ChatList";
import { ChatScreen } from "@/components/ChatScreen";
import { MessageSquare } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function Chat() {
  const [selectedContactId, setSelectedContactId] = useState<string | undefined>();
  const [isMobileView, setIsMobileView] = useState(false);
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation("/login");
    }
  }, [isAuthenticated, setLocation]);

  const handleSelectContact = (contactId: string) => {
    setSelectedContactId(contactId);
    setIsMobileView(true);
  };

  const handleBack = () => {
    setIsMobileView(false);
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Chat List - Hidden on mobile when chat is selected */}
      <div className={`${isMobileView ? "hidden" : "block"} lg:block flex-shrink-0`}>
        <ChatList
          selectedContactId={selectedContactId}
          onSelectContact={handleSelectContact}
        />
      </div>

      {/* Chat Screen or Empty State */}
      <div className={`flex-1 ${!isMobileView && !selectedContactId ? "block" : ""} ${isMobileView || selectedContactId ? "block" : "hidden lg:block"}`}>
        {selectedContactId ? (
          <ChatScreen
            contactId={selectedContactId}
            onBack={handleBack}
          />
        ) : (
          <div className="hidden lg:flex flex-col items-center justify-center h-full bg-background">
            <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center mb-6">
              <MessageSquare className="w-12 h-12 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-medium mb-2" data-testid="text-no-chat-selected">
              Select a conversation
            </h2>
            <p className="text-sm text-muted-foreground">
              Choose a contact to start chatting
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
