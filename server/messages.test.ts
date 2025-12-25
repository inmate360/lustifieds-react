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

describe("messages procedures", () => {
  it("should require authentication to view conversations", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.messages.conversations()).rejects.toThrow();
  });

  it("should allow authenticated users to view their conversations", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.messages.conversations();

    expect(Array.isArray(result)).toBe(true);
  });

  it("should require authentication to send messages", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.messages.send({
        recipientId: 2,
        message: "Test message",
      })
    ).rejects.toThrow();
  });

  it("should allow authenticated users to send messages", async () => {
    const ctx = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    const result = await caller.messages.send({
      recipientId: 2,
      message: "Test message content",
    });

    expect(result.success).toBe(true);
    expect(result.conversationId).toBeGreaterThan(0);
  });

  it("should require authentication to check unread count", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.messages.unreadCount()).rejects.toThrow();
  });

  it("should allow authenticated users to check unread count", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.messages.unreadCount();

    expect(typeof result).toBe("number");
    expect(result).toBeGreaterThanOrEqual(0);
  });
});

describe("favorites procedures", () => {
  it("should require authentication to add favorites", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.favorites.add({ listingId: 1 })
    ).rejects.toThrow();
  });

  it("should require authentication to list favorites", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.favorites.list()).rejects.toThrow();
  });

  it("should allow authenticated users to list their favorites", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.favorites.list();

    expect(Array.isArray(result)).toBe(true);
  });
});

describe("notifications procedures", () => {
  it("should require authentication to view notifications", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.notifications.list()).rejects.toThrow();
  });

  it("should allow authenticated users to view their notifications", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.notifications.list();

    expect(Array.isArray(result)).toBe(true);
  });

  it("should allow authenticated users to check unread notification count", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.notifications.unreadCount();

    expect(typeof result).toBe("number");
    expect(result).toBeGreaterThanOrEqual(0);
  });

  it("should require authentication to mark notifications as read", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.notifications.markRead({ id: 1 })
    ).rejects.toThrow();
  });
});
