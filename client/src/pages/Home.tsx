import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { Heart, MapPin, MessageCircle, Search, Sparkles, Users } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { getLoginUrl } from "@/const";

export default function Home() {
  const { isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const { data: cities, isLoading: citiesLoading } = trpc.cities.list.useQuery();

  const filteredCities = cities?.filter(city =>
    city.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    city.state?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const popularCities = cities?.slice(0, 12);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="h-6 w-6 text-accent" fill="currentColor" />
              <h1 className="text-2xl font-bold">Lustifieds</h1>
            </div>
            <nav className="flex items-center gap-4">
              {isAuthenticated ? (
                <>
                  <Link href="/my-listings">
                    <Button variant="ghost">My Listings</Button>
                  </Link>
                  <Link href="/messages">
                    <Button variant="ghost">Messages</Button>
                  </Link>
                  <Link href="/profile">
                    <Button variant="default">Profile</Button>
                  </Link>
                </>
              ) : (
                <>
                  <Button variant="ghost" onClick={() => window.location.href = getLoginUrl()}>Sign In</Button>
                </>
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-primary/5 to-background py-16 md:py-24">
        <div className="container">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
              Find Local Connections
            </h2>
            <p className="mt-4 text-lg text-muted-foreground md:text-xl">
              Meet people in your area for dating, casual encounters, and friendships. 
              Simple, local, and real.
            </p>
            
            {/* City Search */}
            <div className="mt-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Choose Your City
                  </CardTitle>
                  <CardDescription>
                    Select your location to start browsing personals
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Search for a city..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>

                  {/* City Grid */}
                  <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                    {citiesLoading ? (
                      <div className="col-span-full text-center text-muted-foreground">
                        Loading cities...
                      </div>
                    ) : searchQuery ? (
                      filteredCities?.map((city) => (
                        <Link key={city.id} href={`/city/${city.slug}`}>
                          <Button variant="outline" className="w-full">
                            {city.name}, {city.state}
                          </Button>
                        </Link>
                      ))
                    ) : (
                      popularCities?.map((city) => (
                        <Link key={city.id} href={`/city/${city.slug}`}>
                          <Button variant="outline" className="w-full">
                            {city.name}, {city.state}
                          </Button>
                        </Link>
                      ))
                    )}
                  </div>

                  {!citiesLoading && searchQuery && filteredCities?.length === 0 && (
                    <div className="mt-4 text-center text-muted-foreground">
                      No cities found. Try a different search.
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24">
        <div className="container">
          <div className="mx-auto max-w-5xl">
            <h3 className="text-center text-3xl font-bold">Why Lustifieds?</h3>
            <p className="mt-2 text-center text-muted-foreground">
              The modern way to connect locally
            </p>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <MapPin className="h-10 w-10 text-primary" />
                  <CardTitle>Location-Based</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Find people near you with precise location filtering and nearby user discovery.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <MessageCircle className="h-10 w-10 text-primary" />
                  <CardTitle>Real-Time Messaging</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Connect instantly with real-time chat. No waiting, no delays.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <Users className="h-10 w-10 text-primary" />
                  <CardTitle>Diverse Categories</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Dating, casual encounters, friendships, and more. Find exactly what you're looking for.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <Sparkles className="h-10 w-10 text-accent" />
                  <CardTitle>Featured Listings</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Boost your visibility with featured listings and premium membership options.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <Heart className="h-10 w-10 text-accent" fill="currentColor" />
                  <CardTitle>Favorites & Tracking</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Save interesting listings and see who's viewed your profile.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <Search className="h-10 w-10 text-primary" />
                  <CardTitle>Advanced Search</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Filter by category, location, age, gender, and more to find your perfect match.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t bg-muted/50 py-16">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <h3 className="text-3xl font-bold">Ready to Connect?</h3>
            <p className="mt-2 text-muted-foreground">
              Join thousands of people finding connections in their local area
            </p>
            {!isAuthenticated && (
              <div className="mt-6">
                <Button size="lg" onClick={() => window.location.href = getLoginUrl()}>Get Started</Button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t py-8">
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
