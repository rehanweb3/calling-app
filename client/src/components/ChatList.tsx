import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { AddContactModal } from "./AddContactModal";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/hooks/useAuth";
import { useWebSocket } from "@/components/WebSocketProvider";
import { api } from "@/lib/api";

interface ChatListProps {
  selectedContactId?: string;
  onSelectContact: (contactId: string) => void;
}

export function ChatList({ selectedContactId, onSelectContact }: ChatListProps) {
  const [showAddContact, setShowAddContact] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { token, logout } = useAuth();
  const { onlineUsers } = useWebSocket();

  const { data: contactsData, isLoading } = useQuery({
    queryKey: ["/api/contacts"],
    queryFn: () => api.contacts.getAll(token!),
    enabled: !!token,
  });

  const contacts = contactsData?.contacts || [];

  const filteredContacts = contacts.filter(
    (contact: any) =>
      contact.contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.contact.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <>
      <div className="flex flex-col h-screen bg-card border-r border-card-border w-full lg:w-[360px]">
        {/* Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-card-border flex-shrink-0">
          <h1 className="text-lg font-semibold" data-testid="text-app-title">ChatConnect</h1>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={logout}
              data-testid="button-logout"
            >
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-card-border flex-shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-contacts"
            />
          </div>
        </div>

        {/* Contact List */}
        <ScrollArea className="flex-1">
          {isLoading ? (
            <div className="p-4 space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="w-12 h-12 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center px-4">
              <p className="text-muted-foreground text-sm">No contacts found</p>
              <p className="text-muted-foreground text-xs mt-1">
                Add contacts to start chatting
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredContacts.map((contact: any) => {
                const isOnline = onlineUsers.has(contact.contactId);
                return (
                  <button
                    key={contact.id}
                    onClick={() => onSelectContact(contact.contactId)}
                    className={`w-full h-20 px-4 flex items-center gap-3 hover-elevate active-elevate-2 transition-colors ${
                      selectedContactId === contact.contactId ? "bg-accent" : ""
                    }`}
                    data-testid={`button-contact-${contact.contactId}`}
                  >
                    <div className="relative flex-shrink-0">
                      <Avatar className="w-12 h-12">
                        <AvatarFallback className="bg-primary text-primary-foreground font-medium">
                          {getInitials(contact.contact.name)}
                        </AvatarFallback>
                      </Avatar>
                      {isOnline && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-status-online rounded-full border-2 border-card" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <p className="text-base font-medium truncate">{contact.contact.name}</p>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {contact.contact.email}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* Add Contact Button (Floating) */}
        <div className="absolute bottom-6 right-6 lg:right-[calc(360px-1.5rem)]">
          <Button
            size="icon"
            className="w-14 h-14 rounded-full shadow-lg"
            onClick={() => setShowAddContact(true)}
            data-testid="button-add-contact"
          >
            <Plus className="w-6 h-6" />
          </Button>
        </div>
      </div>

      <AddContactModal open={showAddContact} onOpenChange={setShowAddContact} />
    </>
  );
}
