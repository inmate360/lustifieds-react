import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1): TrpcContext {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `test-user-${userId}`,
    email: `user${userId}@example.com`,
    name: `Test User ${userId}`,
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
      headers: { origin: "https://test.example.com" },
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return ctx;
}

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("listings procedures", () => {
  it("should create a listing when authenticated", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.listings.create({
      cityId: 1,
      categoryId: 1,
      title: "Test Listing Title Here",
      description: "This is a test listing description that meets the minimum length requirement of 50 characters.",
      age: 25,
      gender: "male",
      seeking: "female",
    });

    expect(result.success).toBe(true);
    expect(result.listingId).toBeGreaterThan(0);
  });

  it("should reject listing creation with short title", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.listings.create({
        cityId: 1,
        categoryId: 1,
        title: "Short",
        description: "This is a test listing description that meets the minimum length requirement.",
      })
    ).rejects.toThrow();
  });

  it("should reject listing creation with short description", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.listings.create({
        cityId: 1,
        categoryId: 1,
        title: "Test Listing Title",
        description: "Too short",
      })
    ).rejects.toThrow();
  });

  it("should allow public users to view listings by city", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.listings.byCity({
      cityId: 1,
      limit: 10,
      offset: 0,
    });

    expect(Array.isArray(result)).toBe(true);
  });

  it("should allow public users to search listings", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.listings.search({
      query: "test",
    });

    expect(Array.isArray(result)).toBe(true);
  });

  it("should require authentication to view my listings", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.listings.myListings()).rejects.toThrow();
  });

  it("should allow authenticated users to view their own listings", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.listings.myListings();

    expect(Array.isArray(result)).toBe(true);
  });
});

describe("cities procedures", () => {
  it("should allow public users to list all cities", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.cities.list();

    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });

  it("should allow public users to get city by slug", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.cities.get({ slug: "chicago" });

    expect(result).toBeDefined();
    if (result) {
      expect(result.slug).toBe("chicago");
    }
  });
});

describe("categories procedures", () => {
  it("should allow public users to list all categories", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.categories.list();

    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });
});
