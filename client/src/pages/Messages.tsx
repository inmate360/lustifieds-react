import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc";
import { useSocket } from "@/contexts/SocketContext";
import { Heart, Send, Search, Loader2, User } from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import { getLoginUrl } from "@/const";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";

export default function Messages() {
  const { isAuthenticated, user } = useAuth();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const searchParams = new URLSearchParams(search);
  const recipientIdParam = searchParams.get("user");
  
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  const { socket, isConnected } = useSocket();
  const utils = trpc.useUtils();

  const { data: conversations, isLoading: conversationsLoading } = trpc.messages.conversations.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

  const { data: messages, isLoading: messagesLoading } = trpc.messages.conversation.useQuery(
    { conversationId: selectedConversationId || 0 },
    { enabled: !!selectedConversationId }
  );

  const { data: unreadCount } = trpc.messages.unreadCount.useQuery(
    undefined,
    { enabled: isAuthenticated, refetchInterval: 30000 }
  );

  const sendMessageMutation = trpc.messages.send.useMutation({
    onSuccess: (data) => {
      setMessageInput("");
      utils.messages.conversations.invalidate();
      utils.messages.conversation.invalidate({ conversationId: data.conversationId });
      
      // Stop typing indicator
      if (socket && selectedConversationId) {
        socket.emit("typing:stop", { conversationId: selectedConversationId });
      }
    },
    onError: (error) => {
      toast.error(error.message || "Failed to send message");
    },
  });

  // Handle incoming messages via Socket.io
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (data: any) => {
      console.log("[Socket.io] New message received:", data);
      
      // Invalidate conversations list to update last message
      utils.messages.conversations.invalidate();
      
      // If the message is for the currently open conversation, invalidate it
      if (data.conversationId === selectedConversationId) {
        utils.messages.conversation.invalidate({ conversationId: data.conversationId });
      }
      
      // Show toast notification if not in the conversation
      if (data.conversationId !== selectedConversationId) {
        toast.info(`New message from ${data.message.senderName}`);
      }
    };

    const handleTypingStart = (data: any) => {
      if (data.conversationId === selectedConversationId) {
        setIsTyping(true);
      }
    };

    const handleTypingStop = (data: any) => {
      if (data.conversationId === selectedConversationId) {
        setIsTyping(false);
      }
    };

    socket.on("message:new", handleNewMessage);
    socket.on("typing:start", handleTypingStart);
    socket.on("typing:stop", handleTypingStop);

    return () => {
      socket.off("message:new", handleNewMessage);
      socket.off("typing:start", handleTypingStart);
      socket.off("typing:stop", handleTypingStop);
    };
  }, [socket, selectedConversationId, utils]);

  // Join conversation room when selected
  useEffect(() => {
    if (socket && selectedConversationId) {
      socket.emit("conversation:join", { conversationId: selectedConversationId });
      
      return () => {
        socket.emit("conversation:leave", { conversationId: selectedConversationId });
      };
    }
  }, [socket, selectedConversationId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle recipient ID from URL parameter (for starting new conversations)
  useEffect(() => {
    if (recipientIdParam && conversations) {
      const recipientId = parseInt(recipientIdParam);
      const existingConversation = conversations.find(
        (conv) => 
          conv.user1Id === recipientId || conv.user2Id === recipientId
      );
      
      if (existingConversation) {
        setSelectedConversationId(existingConversation.id);
      }
    }
  }, [recipientIdParam, conversations]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background">
        <p className="text-muted-foreground">Please sign in to view messages</p>
        <Button onClick={() => window.location.href = getLoginUrl()}>Sign In</Button>
      </div>
    );
  }

  const handleSendMessage = () => {
    if (!messageInput.trim() || !selectedConversationId) return;

    const selectedConv = conversations?.find((c) => c.id === selectedConversationId);
    if (!selectedConv) return;

    const recipientId = selectedConv.user1Id === user?.id ? selectedConv.user2Id : selectedConv.user1Id;

    sendMessageMutation.mutate({
      recipientId,
      message: messageInput.trim(),
    });
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageInput(e.target.value);

    // Emit typing indicator
    if (socket && selectedConversationId) {
      socket.emit("typing:start", { conversationId: selectedConversationId });

      // Clear previous timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Stop typing after 2 seconds of inactivity
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit("typing:stop", { conversationId: selectedConversationId });
      }, 2000);
    }
  };

  const filteredConversations = conversations?.filter((conv) => {
    if (!searchQuery) return true;
    const otherUser = conv.user1Id === user?.id ? conv.user2 : conv.user1;
    return otherUser?.name?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const formatTime = (date: Date) => {
    const now = new Date();
    const messageDate = new Date(date);
    const diffInHours = (now.getTime() - messageDate.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return messageDate.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    } else if (diffInHours < 48) {
      return "Yesterday";
    } else {
      return messageDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <Link href="/">
              <div className="flex items-center gap-2 cursor-pointer">
                <Heart className="h-6 w-6 text-accent" fill="currentColor" />
                <h1 className="text-2xl font-bold text-foreground">Lustifieds</h1>
              </div>
            </Link>
            <nav className="flex items-center gap-4">
              <Link href="/my-listings">
                <Button variant="ghost">My Listings</Button>
              </Link>
              <Link href="/profile">
                <Button variant="ghost">Profile</Button>
              </Link>
              {!isConnected && (
                <Badge variant="destructive" className="ml-2">Offline</Badge>
              )}
            </nav>
          </div>
        </div>
      </header>

      <main className="container py-6 flex-1">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[calc(100vh-180px)]">
          {/* Conversations List */}
          <Card className="md:col-span-1 bg-card text-card-foreground flex flex-col">
            <div className="p-4 border-b">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">Messages</h2>
                {unreadCount && unreadCount > 0 && (
                  <Badge variant="default" className="bg-accent text-accent-foreground">
                    {unreadCount} new
                  </Badge>
                )}
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-background"
                />
              </div>
            </div>

            <ScrollArea className="flex-1">
              {conversationsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : !filteredConversations || filteredConversations.length === 0 ? (
                <div className="text-center py-8 px-4">
                  <p className="text-muted-foreground">No conversations yet</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Start chatting by contacting someone from a listing
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {filteredConversations.map((conv) => {
                    const otherUser = conv.user1Id === user?.id ? conv.user2 : conv.user1;
                    const isSelected = selectedConversationId === conv.id;
                    const hasUnread = conv.unreadCount && conv.unreadCount > 0;

                    return (
                      <div
                        key={conv.id}
                        onClick={() => setSelectedConversationId(conv.id)}
                        className={`p-4 cursor-pointer transition-colors ${
                          isSelected ? "bg-accent/10" : "hover:bg-muted/50"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={otherUser?.profilePhoto || undefined} />
                            <AvatarFallback className="bg-muted text-muted-foreground">
                              {otherUser?.name?.[0]?.toUpperCase() || <User className="h-6 w-6" />}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <h3 className={`font-semibold truncate ${hasUnread ? "text-foreground" : ""}`}>
                                {otherUser?.name || "Unknown User"}
                              </h3>
                              <span className="text-xs text-muted-foreground">
                                {conv.lastMessageAt && formatTime(conv.lastMessageAt)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <p className={`text-sm truncate ${hasUnread ? "font-medium text-foreground" : "text-muted-foreground"}`}>
                                {conv.lastMessage || "No messages yet"}
                              </p>
                              {hasUnread && (
                                <Badge variant="default" className="ml-2 bg-accent text-accent-foreground">
                                  {conv.unreadCount}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </Card>

          {/* Chat Area */}
          <Card className="md:col-span-2 bg-card text-card-foreground flex flex-col">
            {!selectedConversationId ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <p className="text-muted-foreground text-lg">Select a conversation to start chatting</p>
                </div>
              </div>
            ) : (
              <>
                {/* Chat Header */}
                <div className="p-4 border-b">
                  {(() => {
                    const selectedConv = conversations?.find((c) => c.id === selectedConversationId);
                    const otherUser = selectedConv?.user1Id === user?.id ? selectedConv?.user2 : selectedConv?.user1;
                    
                    return (
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={otherUser?.profilePhoto || undefined} />
                          <AvatarFallback className="bg-muted text-muted-foreground">
                            {otherUser?.name?.[0]?.toUpperCase() || <User className="h-5 w-5" />}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <h3 className="font-semibold">{otherUser?.name || "Unknown User"}</h3>
                          {isTyping && (
                            <p className="text-sm text-muted-foreground">typing...</p>
                          )}
                        </div>
                        <Link href={`/profile/${otherUser?.id}`}>
                          <Button variant="outline" size="sm">View Profile</Button>
                        </Link>
                      </div>
                    );
                  })()}
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 p-4">
                  {messagesLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : !messages || messages.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No messages yet. Start the conversation!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((msgData) => {
                        const msg = msgData.message;
                        const isOwn = msg.senderId === user?.id;
                        
                        return (
                          <div
                            key={msgData.message.id}
                            className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[70%] rounded-lg p-3 ${
                                isOwn
                                  ? "bg-accent text-accent-foreground"
                                  : "bg-muted text-foreground"
                              }`}
                            >
                              <p className="break-words">{msg.message}</p>
                              <p className="text-xs mt-1 opacity-70">
                                {formatTime(msg.createdAt)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </ScrollArea>

                {/* Message Input */}
                <div className="p-4 border-t">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                    className="flex gap-2"
                  >
                    <Input
                      placeholder="Type a message..."
                      value={messageInput}
                      onChange={handleTyping}
                      className="flex-1 bg-background"
                      disabled={sendMessageMutation.isPending}
                    />
                    <Button
                      type="submit"
                      disabled={!messageInput.trim() || sendMessageMutation.isPending}
                      className="bg-accent hover:bg-accent/90"
                    >
                      {sendMessageMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </form>
                </div>
              </>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
