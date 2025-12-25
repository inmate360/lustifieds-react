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
    bio: null,
    age: null,
    gender: null,
    seeking: null,
    location: null,
    latitude: null,
    longitude: null,
    cityId: null,
    profilePhoto: null,
    photos: null,
    isPremium: 0,
    premiumUntil: null,
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
      app: {
        get: () => null, // Mock io
      },
    } as any,
    res: {} as any,
  };

  return ctx;
}

describe("messages.send", () => {
  it("creates a conversation and sends a message", async () => {
    const ctx = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    const result = await caller.messages.send({
      recipientId: 2,
      message: "Hello, this is a test message!",
    });

    expect(result.success).toBe(true);
    expect(result.conversationId).toBeTypeOf("number");
  });

  it("requires authentication", async () => {
    const ctx: TrpcContext = {
      user: null,
      req: { protocol: "https", headers: {} } as any,
      res: {} as any,
    };
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.messages.send({
        recipientId: 2,
        message: "Test",
      })
    ).rejects.toThrow();
  });
});

describe("messages.conversations", () => {
  it("returns user conversations", async () => {
    const ctx = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    const conversations = await caller.messages.conversations();

    expect(Array.isArray(conversations)).toBe(true);
  });

  it("requires authentication", async () => {
    const ctx: TrpcContext = {
      user: null,
      req: { protocol: "https", headers: {} } as any,
      res: {} as any,
    };
    const caller = appRouter.createCaller(ctx);

    await expect(caller.messages.conversations()).rejects.toThrow();
  });
});
