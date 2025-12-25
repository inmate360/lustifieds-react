import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Heart, Upload, X, Loader2 } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { Link, useParams, useLocation } from "wouter";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";

export default function EditListing() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, user } = useAuth();
  const [, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const listingId = parseInt(id || "0");
  const { data: listing, isLoading } = trpc.listings.get.useQuery({ id: listingId });

  const [formData, setFormData] = useState({
    cityId: "",
    categoryId: "",
    title: "",
    description: "",
    age: "",
    gender: "",
    seeking: "",
    location: "",
  });

  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<{ file: File; preview: string }[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const { data: cities } = trpc.cities.list.useQuery();
  const { data: categories } = trpc.categories.list.useQuery();
  const uploadMutation = trpc.upload.image.useMutation();
  const updateListingMutation = trpc.listings.update.useMutation({
    onSuccess: () => {
      toast.success("Listing updated successfully!");
      setLocation(`/listing/${listingId}`);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update listing");
    },
  });

  useEffect(() => {
    if (listing) {
      setFormData({
        cityId: listing.listing.cityId.toString(),
        categoryId: listing.listing.categoryId.toString(),
        title: listing.listing.title,
        description: listing.listing.description,
        age: listing.listing.age?.toString() || "",
        gender: listing.listing.gender || "",
        seeking: listing.listing.seeking || "",
        location: listing.listing.location || "",
      });

      if (listing.listing.images) {
        try {
          const images = JSON.parse(listing.listing.images);
          setExistingImages(Array.isArray(images) ? images : []);
        } catch (e) {
          setExistingImages([]);
        }
      }
    }
  }, [listing]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Please sign in to edit listings</p>
        <Button onClick={() => window.location.href = getLoginUrl()}>Sign In</Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!listing || listing.user?.id !== user?.id) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Listing not found or you don't have permission to edit it</p>
        <Link href="/my-listings">
          <Button>My Listings</Button>
        </Link>
      </div>
    );
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const totalImages = existingImages.length + newImages.length;
    const remaining = 5 - totalImages;
    
    const newImagePreviews = files.slice(0, remaining).map(file => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    
    setNewImages(prev => [...prev, ...newImagePreviews]);
  };

  const handleRemoveExistingImage = (index: number) => {
    setExistingImages(prev => {
      const updated = [...prev];
      updated.splice(index, 1);
      return updated;
    });
  };

  const handleRemoveNewImage = (index: number) => {
    setNewImages(prev => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.description) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsUploading(true);

    try {
      const uploadedImageUrls: string[] = [];
      for (const image of newImages) {
        const reader = new FileReader();
        const base64Data = await new Promise<string>((resolve) => {
          reader.onloadend = () => {
            const result = reader.result as string;
            const base64 = result.split(',')[1];
            resolve(base64);
          };
          reader.readAsDataURL(image.file);
        });

        const uploadResult = await uploadMutation.mutateAsync({
          filename: image.file.name,
          contentType: image.file.type,
          data: base64Data,
        });

        uploadedImageUrls.push(uploadResult.url);
      }

      const allImages = [...existingImages, ...uploadedImageUrls];

      await updateListingMutation.mutateAsync({
        id: listingId,
        title: formData.title,
        description: formData.description,
        age: formData.age ? parseInt(formData.age) : undefined,
        gender: (formData.gender as any) || undefined,
        seeking: (formData.seeking as any) || undefined,
        location: formData.location || undefined,
        images: allImages.length > 0 ? allImages : undefined,
      });
    } catch (error) {
      console.error("Error updating listing:", error);
    } finally {
      setIsUploading(false);
    }
  };

  const totalImages = existingImages.length + newImages.length;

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
              <Link href="/my-listings">
                <Button variant="ghost">My Listings</Button>
              </Link>
              <Link href="/profile">
                <Button variant="ghost">Profile</Button>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="container py-8 flex-1">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-bold mb-2">Edit Listing</h2>
          <p className="text-muted-foreground mb-8">
            Update your personal ad
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Location & Category</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="city">City *</Label>
                  <Select
                    value={formData.cityId}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, cityId: value }))}
                  >
                    <SelectTrigger id="city">
                      <SelectValue placeholder="Select a city" />
                    </SelectTrigger>
                    <SelectContent>
                      {cities?.map(city => (
                        <SelectItem key={city.id} value={city.id.toString()}>
                          {city.name}, {city.state}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={formData.categoryId}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, categoryId: value }))}
                  >
                    <SelectTrigger id="category">
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map(category => (
                        <SelectItem key={category.id} value={category.id.toString()}>
                          {category.icon} {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="location">Specific Location (optional)</Label>
                  <Input
                    id="location"
                    placeholder="e.g., Downtown, North Side"
                    value={formData.location}
                    onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Listing Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    placeholder="Write a catchy title"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    minLength={10}
                    maxLength={255}
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe yourself and what you're looking for"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    rows={8}
                    minLength={50}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <Label htmlFor="age">Age</Label>
                    <Input
                      id="age"
                      type="number"
                      placeholder="25"
                      value={formData.age}
                      onChange={(e) => setFormData(prev => ({ ...prev, age: e.target.value }))}
                      min={18}
                      max={99}
                    />
                  </div>

                  <div>
                    <Label htmlFor="gender">Gender</Label>
                    <Select
                      value={formData.gender}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, gender: value }))}
                    >
                      <SelectTrigger id="gender">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="couple">Couple</SelectItem>
                        <SelectItem value="trans">Trans</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="seeking">Seeking</Label>
                    <Select
                      value={formData.seeking}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, seeking: value }))}
                    >
                      <SelectTrigger id="seeking">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="couple">Couple</SelectItem>
                        <SelectItem value="trans">Trans</SelectItem>
                        <SelectItem value="any">Any</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Photos</CardTitle>
                <CardDescription>Up to 5 photos total</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageSelect}
                  className="hidden"
                />

                {(existingImages.length > 0 || newImages.length > 0) && (
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {existingImages.map((url, index) => (
                      <div key={`existing-${index}`} className="relative aspect-square bg-muted rounded-lg overflow-hidden group">
                        <img
                          src={url}
                          alt={`Existing ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveExistingImage(index)}
                          className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {newImages.map((image, index) => (
                      <div key={`new-${index}`} className="relative aspect-square bg-muted rounded-lg overflow-hidden group">
                        <img
                          src={image.preview}
                          alt={`New ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveNewImage(index)}
                          className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-4 w-4" />
                        </button>
                        <div className="absolute bottom-2 left-2 bg-primary text-primary-foreground text-xs px-2 py-1 rounded">
                          New
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {totalImages < 5 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {totalImages === 0 ? "Add Photos" : `Add More (${5 - totalImages} remaining)`}
                  </Button>
                )}
              </CardContent>
            </Card>

            <div className="flex gap-4">
              <Link href={`/listing/${listingId}`} className="flex-1">
                <Button type="button" variant="outline" className="w-full">
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                className="flex-1"
                disabled={isUploading || updateListingMutation.isPending}
              >
                {isUploading ? "Uploading..." : updateListingMutation.isPending ? "Updating..." : "Update Listing"}
              </Button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
