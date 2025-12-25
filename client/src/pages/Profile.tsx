import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc";
import { 
  Heart, 
  MapPin, 
  Calendar, 
  Edit, 
  User, 
  Sparkles,
  Eye,
  MessageCircle 
} from "lucide-react";
import { Link, useParams, useLocation } from "wouter";
import { getLoginUrl } from "@/const";

export default function Profile() {
  const { id } = useParams<{ id?: string }>();
  const { isAuthenticated, user: currentUser } = useAuth();
  const [, setLocation] = useLocation();

  // If no ID provided, show current user's profile
  const userId = id ? parseInt(id) : currentUser?.id;
  const isOwnProfile = !id || (currentUser && userId === currentUser.id);

  const { data: profileData, isLoading } = trpc.profile.get.useQuery(
    { userId: userId || 0 },
    { enabled: !!userId }
  );

  // Get user's own listings if viewing own profile
  const { data: displayListings } = trpc.listings.myListings.useQuery(
    undefined,
    { enabled: !!(isOwnProfile && isAuthenticated) }
  );

  if (!isAuthenticated && isOwnProfile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background">
        <p className="text-muted-foreground">Please sign in to view your profile</p>
        <Button onClick={() => window.location.href = getLoginUrl()}>Sign In</Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading profile...</p>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background">
        <p className="text-muted-foreground">Profile not found</p>
        <Link href="/">
          <Button>Go Home</Button>
        </Link>
      </div>
    );
  }

  const user = profileData;
  const photos = user.photos ? JSON.parse(user.photos) : [];
  const allPhotos = user.profilePhoto ? [user.profilePhoto, ...photos] : photos;
  
  // Calculate profile completion
  const completionFields = [
    user.bio,
    user.age,
    user.gender,
    user.seeking,
    user.location,
    user.profilePhoto,
    photos.length > 0,
  ];
  const completedFields = completionFields.filter(Boolean).length;
  const completionPercentage = Math.round((completedFields / completionFields.length) * 100);

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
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
              {isAuthenticated && (
                <>
                  <Link href="/my-listings">
                    <Button variant="ghost">My Listings</Button>
                  </Link>
                  <Link href="/messages">
                    <Button variant="ghost">Messages</Button>
                  </Link>
                </>
              )}
            </nav>
          </div>
        </div>
      </header>

      <main className="container py-8 flex-1">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Column - Profile Info */}
          <div className="lg:col-span-1 space-y-6">
            <Card className="bg-card text-card-foreground">
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center">
                  <Avatar className="h-32 w-32 mb-4">
                    <AvatarImage src={user.profilePhoto || undefined} alt={user.name || "User"} />
                    <AvatarFallback className="text-4xl bg-muted text-muted-foreground">
                      {user.name?.[0]?.toUpperCase() || <User className="h-12 w-12" />}
                    </AvatarFallback>
                  </Avatar>
                  
                  <h2 className="text-2xl font-bold mb-1">{user.name || "Anonymous"}</h2>
                  
                  {user.location && (
                    <div className="flex items-center gap-1 text-muted-foreground mb-4">
                      <MapPin className="h-4 w-4" />
                      <span>{user.location}</span>
                    </div>
                  )}

                  {user.isPremium === 1 && (
                    <Badge variant="default" className="mb-4 bg-accent text-accent-foreground">
                      <Sparkles className="h-3 w-3 mr-1" />
                      Premium Member
                    </Badge>
                  )}

                  {isOwnProfile && (
                    <Link href="/edit-profile" className="w-full">
                      <Button variant="default" className="w-full mb-4 bg-accent hover:bg-accent/90">
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Profile
                      </Button>
                    </Link>
                  )}

                  {!isOwnProfile && isAuthenticated && (
                    <Link href={`/messages?user=${userId}`} className="w-full">
                      <Button variant="default" className="w-full mb-4 bg-accent hover:bg-accent/90">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Send Message
                      </Button>
                    </Link>
                  )}

                  <Separator className="my-4" />

                  <div className="w-full space-y-3 text-sm">
                    {user.age && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Age</span>
                        <span className="font-medium">{user.age}</span>
                      </div>
                    )}
                    {user.gender && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Gender</span>
                        <span className="font-medium capitalize">{user.gender}</span>
                      </div>
                    )}
                    {user.seeking && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Seeking</span>
                        <span className="font-medium capitalize">{user.seeking}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Member Since</span>
                      <span className="font-medium">{formatDate(user.createdAt)}</span>
                    </div>
                  </div>

                  {isOwnProfile && (
                    <>
                      <Separator className="my-4" />
                      <div className="w-full">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm text-muted-foreground">Profile Completion</span>
                          <span className="text-sm font-medium">{completionPercentage}%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div 
                            className="bg-accent h-2 rounded-full transition-all" 
                            style={{ width: `${completionPercentage}%` }}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {allPhotos.length > 0 && (
              <Card className="bg-card text-card-foreground">
                <CardHeader>
                  <CardTitle>Photos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-2">
                    {allPhotos.map((photo: string, index: number) => (
                      <div key={index} className="aspect-square bg-muted rounded-lg overflow-hidden">
                        <img
                          src={photo}
                          alt={`Photo ${index + 1}`}
                          className="w-full h-full object-cover hover:scale-105 transition-transform cursor-pointer"
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column - About & Activity */}
          <div className="lg:col-span-2 space-y-6">
            {user.bio && (
              <Card className="bg-card text-card-foreground">
                <CardHeader>
                  <CardTitle>About</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground whitespace-pre-wrap">{user.bio}</p>
                </CardContent>
              </Card>
            )}

            <Card className="bg-card text-card-foreground">
              <CardHeader>
                <CardTitle>Recent Listings</CardTitle>
              </CardHeader>
              <CardContent>
                {!displayListings || displayListings.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No listings yet</p>
                ) : (
                  <div className="space-y-4">
                    {displayListings.slice(0, 5).map((item: any) => {
                      const images = item.listing.images ? JSON.parse(item.listing.images) : [];
                      
                      return (
                        <Link key={item.listing.id} href={`/listing/${item.listing.id}`}>
                          <div className="flex gap-4 p-4 rounded-lg border border-border hover:border-accent transition-colors cursor-pointer bg-muted/50">
                            {images.length > 0 && (
                              <div className="w-20 h-20 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                                <img
                                  src={images[0]}
                                  alt={item.listing.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold mb-1 truncate">{item.listing.title}</h3>
                              <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                                {item.listing.description}
                              </p>
                              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Eye className="h-3 w-3" />
                                  {item.listing.views} views
                                </span>
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {formatDate(item.listing.createdAt)}
                                </span>
                                {item.listing.isFeatured === 1 && (
                                  <Badge variant="default" className="bg-accent text-accent-foreground">
                                    Featured
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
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
