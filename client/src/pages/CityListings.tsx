import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { Heart, MapPin, Search, Sparkles, Eye, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useLocation } from "wouter";
import { getLoginUrl } from "@/const";

export default function CityListings() {
  const { slug } = useParams<{ slug: string }>();
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();

  const { data: city } = trpc.cities.get.useQuery({ slug });
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: listings, isLoading } = trpc.listings.byCity.useQuery(
    { 
      cityId: city?.id || 0,
      categoryId: selectedCategory,
      limit: 50,
    },
    { enabled: !!city }
  );

  const filteredListings = listings?.filter(item =>
    searchQuery === "" ||
    item.listing.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.listing.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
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
              {isAuthenticated ? (
                <>
                  <Link href="/post-listing">
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Post Ad
                    </Button>
                  </Link>
                  <Link href="/messages">
                    <Button variant="ghost">Messages</Button>
                  </Link>
                  <Link href="/profile">
                    <Button variant="ghost">Profile</Button>
                  </Link>
                </>
              ) : (
                <Button onClick={() => window.location.href = getLoginUrl()}>Sign In to Post</Button>
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* City Header */}
      <section className="border-b bg-card">
        <div className="container py-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-muted-foreground" />
                <h2 className="text-3xl font-bold">{city?.name}, {city?.state}</h2>
              </div>
              <p className="mt-1 text-muted-foreground">
                {filteredListings?.length || 0} active listings
              </p>
            </div>
            <Link href="/">
              <Button variant="outline">Change City</Button>
            </Link>
          </div>

          {/* Search Bar */}
          <div className="mt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search listings..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="border-b bg-muted/30">
        <div className="container py-4">
          <div className="flex gap-2 overflow-x-auto pb-2">
            <Button
              variant={selectedCategory === undefined ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(undefined)}
            >
              All
            </Button>
            {categories?.map((category) => (
              <Button
                key={category.id}
                variant={selectedCategory === category.id ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category.id)}
              >
                {category.icon} {category.name}
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* Listings Grid */}
      <main className="container py-8 flex-1">
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">
            Loading listings...
          </div>
        ) : filteredListings && filteredListings.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredListings.map((item) => {
              const images = item.listing.images ? JSON.parse(item.listing.images) : [];
              const firstImage = images[0];
              
              return (
                <Link key={item.listing.id} href={`/listing/${item.listing.id}`}>
                  <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                    {item.listing.isFeatured === 1 && (
                      <div className="bg-accent text-accent-foreground px-3 py-1 text-xs font-semibold flex items-center gap-1">
                        <Sparkles className="h-3 w-3" />
                        FEATURED
                      </div>
                    )}
                    {firstImage && (
                      <div className="aspect-video bg-muted overflow-hidden">
                        <img
                          src={firstImage}
                          alt={item.listing.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="line-clamp-2">{item.listing.title}</CardTitle>
                        {item.user?.isPremium === 1 && (
                          <Badge variant="secondary" className="shrink-0">Premium</Badge>
                        )}
                      </div>
                      <CardDescription className="flex items-center gap-4 text-xs">
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          {item.listing.views} views
                        </span>
                        {item.listing.age && <span>{item.listing.age} years old</span>}
                        {item.listing.gender && <span className="capitalize">{item.listing.gender}</span>}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground line-clamp-3">
                        {item.listing.description}
                      </p>
                      <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                        <span>{item.category?.name}</span>
                        <span>{new Date(item.listing.createdAt).toLocaleDateString()}</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">
                No listings found. {searchQuery && "Try a different search or "}
                {isAuthenticated ? (
                  <Link href="/post-listing">
                    <Button variant="link" className="p-0">be the first to post</Button>
                  </Link>
                ) : (
                  <Button variant="link" className="p-0" onClick={() => window.location.href = getLoginUrl()}>
                    sign in to post
                  </Button>
                )}
              </p>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t py-6 bg-card">
        <div className="container">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <p className="text-sm text-muted-foreground">
              © 2024 Lustifieds. All rights reserved.
            </p>
            <nav className="flex gap-4">
              <Link href="/safety">
                <Button variant="link" size="sm">Safety</Button>
              </Link>
              <Link href="/terms">
                <Button variant="link" size="sm">Terms</Button>
              </Link>
              <Link href="/privacy">
                <Button variant="link" size="sm">Privacy</Button>
              </Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
