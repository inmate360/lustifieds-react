import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };

  return ctx;
}

describe("listings.create", () => {
  it("creates a listing with required fields", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.listings.create({
      cityId: 1,
      categoryId: 1,
      title: "Test Listing Title",
      description: "This is a test listing description with enough characters to meet the minimum requirement.",
    });

    expect(result).toHaveProperty("listingId");
    expect(typeof result.listingId).toBe("number");
  });

  it("creates a listing with optional fields", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.listings.create({
      cityId: 1,
      categoryId: 1,
      title: "Complete Test Listing",
      description: "This is a complete test listing with all optional fields included for testing purposes.",
      age: 25,
      gender: "male",
      seeking: "female",
      location: "Downtown",
      images: ["https://example.com/image1.jpg", "https://example.com/image2.jpg"],
    });

    expect(result).toHaveProperty("listingId");
    expect(typeof result.listingId).toBe("number");
  });

  it("rejects listing with title too short", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.listings.create({
        cityId: 1,
        categoryId: 1,
        title: "Short",
        description: "This is a test listing description with enough characters.",
      })
    ).rejects.toThrow();
  });

  it("rejects listing with description too short", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.listings.create({
        cityId: 1,
        categoryId: 1,
        title: "Valid Title Here",
        description: "Too short",
      })
    ).rejects.toThrow();
  });
});

describe("listings.update", () => {
  it("updates listing title and description", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // First create a listing
    const created = await caller.listings.create({
      cityId: 1,
      categoryId: 1,
      title: "Original Title Here",
      description: "Original description with enough characters to meet requirements.",
    });

    // Then update it
    const result = await caller.listings.update({
      id: created.listingId,
      title: "Updated Title Here",
      description: "Updated description with enough characters to meet the minimum requirement.",
    });

    expect(result).toEqual({ success: true });
  });

  it("updates listing with images", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const created = await caller.listings.create({
      cityId: 1,
      categoryId: 1,
      title: "Listing With Images",
      description: "This listing will have images added to it during the update process.",
    });

    const result = await caller.listings.update({
      id: created.listingId,
      images: ["https://example.com/new-image.jpg"],
    });

    expect(result).toEqual({ success: true });
  });
});

describe("listings.delete", () => {
  it("deletes a listing successfully", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const created = await caller.listings.create({
      cityId: 1,
      categoryId: 1,
      title: "Listing To Delete",
      description: "This listing will be deleted as part of the test suite.",
    });

    const result = await caller.listings.delete({
      id: created.listingId,
    });

    expect(result).toEqual({ success: true });
  });
});

describe("listings.myListings", () => {
  it("returns user's listings", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.listings.myListings();

    expect(Array.isArray(result)).toBe(true);
  });
});
