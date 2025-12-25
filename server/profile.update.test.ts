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

describe("profile.update", () => {
  it("updates profile bio successfully", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.profile.update({
      bio: "This is my updated bio with more information about myself.",
    });

    expect(result).toEqual({ success: true });
  });

  it("updates profile age and gender", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.profile.update({
      age: 28,
      gender: "male",
    });

    expect(result).toEqual({ success: true });
  });

  it("updates seeking preference", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.profile.update({
      seeking: "female",
    });

    expect(result).toEqual({ success: true });
  });

  it("updates location information", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.profile.update({
      location: "Downtown Manhattan",
    });

    expect(result).toEqual({ success: true });
  });

  it("updates profile photo", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.profile.update({
      profilePhoto: "https://example.com/profile-photo.jpg",
    });

    expect(result).toEqual({ success: true });
  });

  it("updates multiple fields at once", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.profile.update({
      bio: "Complete profile update test",
      age: 30,
      gender: "female",
      seeking: "male",
      location: "Brooklyn",
      profilePhoto: "https://example.com/new-photo.jpg",
    });

    expect(result).toEqual({ success: true });
  });
});

describe("profile.get", () => {
  it("retrieves user profile by ID", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.profile.get({
      userId: 1,
    });

    expect(result).toBeDefined();
    expect(result?.id).toBe(1);
  });

  it("throws error for non-existent user", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.profile.get({
        userId: 999999,
      })
    ).rejects.toThrow("User not found");
  });
});
