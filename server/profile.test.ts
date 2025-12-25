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
      headers: {},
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

describe("profile procedures", () => {
  it("should require authentication to get profile", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.profile.get({})).rejects.toThrow();
  });

  it("should allow authenticated users to get their own profile", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.profile.get({});

    expect(result).toBeDefined();
    expect(result.id).toBe(ctx.user!.id);
  });

  it("should require authentication to update profile", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.profile.update({
        bio: "Test bio",
      })
    ).rejects.toThrow();
  });

  it("should allow authenticated users to update their profile", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.profile.update({
      bio: "Updated bio",
      age: 30,
      gender: "male",
    });

    expect(result.success).toBe(true);
  });

  it("should require authentication to update location", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.profile.updateLocation({
        latitude: "40.7128",
        longitude: "-74.0060",
      })
    ).rejects.toThrow();
  });

  it("should allow authenticated users to update their location", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.profile.updateLocation({
      latitude: "40.7128",
      longitude: "-74.0060",
      cityId: 1,
    });

    expect(result.success).toBe(true);
  });

  it("should require authentication to view profile viewers", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.profile.viewers()).rejects.toThrow();
  });

  it("should allow authenticated users to view their profile viewers", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.profile.viewers();

    expect(Array.isArray(result)).toBe(true);
  });
});

describe("nearby procedures", () => {
  it("should require authentication to find nearby users", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.nearby.users({
        latitude: "40.7128",
        longitude: "-74.0060",
      })
    ).rejects.toThrow();
  });

  it("should allow authenticated users to find nearby users", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.nearby.users({
      latitude: "40.7128",
      longitude: "-74.0060",
      radiusKm: 50,
    });

    expect(Array.isArray(result)).toBe(true);
  });
});

describe("upload procedures", () => {
  it("should require authentication to upload images", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.upload.image({
        filename: "test.jpg",
        contentType: "image/jpeg",
        data: "base64data",
      })
    ).rejects.toThrow();
  });
});
