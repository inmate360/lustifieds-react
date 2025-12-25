import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { Heart, MapPin, Eye, MessageCircle, ArrowLeft, Sparkles, Calendar } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useLocation } from "wouter";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";

export default function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [message, setMessage] = useState("");
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);

  const listingId = parseInt(id || "0");
  const { data: listing, isLoading } = trpc.listings.get.useQuery({ id: listingId });
  const { data: isFavorited, refetch: refetchFavorite } = trpc.favorites.check.useQuery(
    { listingId },
    { enabled: isAuthenticated }
  );

  const addFavoriteMutation = trpc.favorites.add.useMutation({
    onSuccess: () => {
      toast.success("Added to favorites");
      refetchFavorite();
    },
  });

  const removeFavoriteMutation = trpc.favorites.remove.useMutation({
    onSuccess: () => {
      toast.success("Removed from favorites");
      refetchFavorite();
    },
  });

  const sendMessageMutation = trpc.messages.send.useMutation({
    onSuccess: () => {
      toast.success("Message sent!");
      setMessage("");
      setMessageDialogOpen(false);
      setLocation("/messages");
    },
  });

  const handleFavoriteToggle = () => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
      return;
    }

    if (isFavorited) {
      removeFavoriteMutation.mutate({ listingId });
    } else {
      addFavoriteMutation.mutate({ listingId });
    }
  };

  const handleSendMessage = () => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
      return;
    }

    if (!listing?.user?.id) return;

    sendMessageMutation.mutate({
      recipientId: listing.user.id,
      message,
      listingId,
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Listing not found</p>
        <Link href="/">
          <Button>Go Home</Button>
        </Link>
      </div>
    );
  }

  const images = listing.listing.images ? JSON.parse(listing.listing.images) : [];
  const isOwnListing = user?.id === listing.user?.id;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <Link href="/">
              <div className="flex items-center gap-2 cursor-pointer">
                <Heart className="h-6 w-6 text-accent" fill="currentColor" />
                <h1 className="text-2xl font-bold">Lustifieds</h1>
              </div>
            </Link>
          </div>
        </div>
      </header>

      <main className="container py-8 flex-1">
        <Button variant="ghost" onClick={() => window.history.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <div className="mt-6 grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {listing.listing.isFeatured === 1 && (
              <div className="bg-accent text-accent-foreground px-4 py-2 rounded-lg inline-flex items-center gap-2 font-semibold">
                <Sparkles className="h-4 w-4" />
                FEATURED LISTING
              </div>
            )}

            <div>
              <h1 className="text-3xl font-bold">{listing.listing.title}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Eye className="h-4 w-4" />
                  {listing.listing.views} views
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {new Date(listing.listing.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">{listing.listing.description}</p>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Posted By</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={listing.user?.profilePhoto || undefined} />
                    <AvatarFallback>{listing.user?.name?.[0] || "U"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-semibold">{listing.user?.name || "Anonymous"}</p>
                  </div>
                </div>

                {!isOwnListing && (
                  <div className="mt-4 space-y-2">
                    <Dialog open={messageDialogOpen} onOpenChange={setMessageDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="w-full">
                          <MessageCircle className="h-4 w-4 mr-2" />
                          Send Message
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Send Message</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <Textarea
                            placeholder="Type your message..."
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            rows={5}
                          />
                          <Button
                            className="w-full"
                            onClick={handleSendMessage}
                            disabled={!message.trim()}
                          >
                            Send Message
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>

                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={handleFavoriteToggle}
                    >
                      <Heart
                        className="h-4 w-4 mr-2"
                        fill={isFavorited ? "currentColor" : "none"}
                      />
                      {isFavorited ? "Remove from Favorites" : "Add to Favorites"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
