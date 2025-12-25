import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { trpc } from "@/lib/trpc";
import { Heart, Plus, Edit, Trash2, Eye, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";

export default function MyListings() {
  const { isAuthenticated } = useAuth();
  const { data: listings, isLoading, refetch } = trpc.listings.myListings.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const deleteListingMutation = trpc.listings.delete.useMutation({
    onSuccess: () => {
      toast.success("Listing deleted successfully");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete listing");
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Please sign in to view your listings</p>
        <Button onClick={() => window.location.href = getLoginUrl()}>Sign In</Button>
      </div>
    );
  }

  const handleDelete = (id: number) => {
    deleteListingMutation.mutate({ id });
  };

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
            <nav className="flex items-center gap-4">
              <Link href="/messages">
                <Button variant="ghost">Messages</Button>
              </Link>
              <Link href="/profile">
                <Button variant="ghost">Profile</Button>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="container py-8 flex-1">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold">My Listings</h2>
            <p className="text-muted-foreground mt-1">
              Manage your personal ads
            </p>
          </div>
          <Link href="/post-listing">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Post New Listing
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading your listings...</p>
          </div>
        ) : !listings || listings.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground mb-4">You haven't posted any listings yet</p>
              <Link href="/post-listing">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Listing
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {listings.map((item) => {
              const images = item.listing.images ? JSON.parse(item.listing.images) : [];
              const isExpired = item.listing.expiresAt && new Date(item.listing.expiresAt) < new Date();
              
              return (
                <Card key={item.listing.id} className={isExpired ? "opacity-60" : ""}>
                  <CardContent className="p-6">
                    <div className="flex gap-6">
                      {images.length > 0 && (
                        <div className="w-32 h-32 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                          <img
                            src={images[0]}
                            alt={item.listing.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Link href={`/listing/${item.listing.id}`}>
                                <h3 className="text-xl font-semibold hover:text-accent cursor-pointer">
                                  {item.listing.title}
                                </h3>
                              </Link>
                              {item.listing.isFeatured === 1 && (
                                <Badge variant="default" className="bg-accent">
                                  <Sparkles className="h-3 w-3 mr-1" />
                                  Featured
                                </Badge>
                              )}
                              {isExpired && (
                                <Badge variant="destructive">Expired</Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Eye className="h-4 w-4" />
                                {item.listing.views} views
                              </span>
                              <span>{item.category?.name}</span>
                              <span>{item.city?.name}, {item.city?.state}</span>
                            </div>
                          </div>
                        </div>
                        
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                          {item.listing.description}
                        </p>
                        
                        <div className="flex items-center gap-2">
                          <Link href={`/listing/${item.listing.id}`}>
                            <Button variant="outline" size="sm">
                              View
                            </Button>
                          </Link>
                          <Link href={`/edit-listing/${item.listing.id}`}>
                            <Button variant="outline" size="sm">
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </Button>
                          </Link>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm" className="text-destructive">
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Listing?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This action cannot be undone. This will permanently delete your listing.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(item.listing.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
