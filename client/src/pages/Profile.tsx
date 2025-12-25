import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function Profile() {
  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold">Profile</h1>
      <p className="mt-4 text-muted-foreground">Feature coming soon</p>
      <Link href="/"><Button className="mt-4">Go Home</Button></Link>
    </div>
  );
}
