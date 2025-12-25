import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { storagePut } from "./storage";
import Stripe from "stripe";
import { STRIPE_PRODUCTS } from "./products";
import { TRPCError } from "@trpc/server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-12-15.clover",
});

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // User profile procedures
  profile: router({
    get: protectedProcedure
      .input(z.object({ userId: z.number().optional() }))
      .query(async ({ ctx, input }) => {
        const userId = input.userId || ctx.user.id;
        const user = await db.getUserById(userId);
        
        if (!user) {
          throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
        }
        
        // Track profile view if viewing someone else's profile
        if (userId !== ctx.user.id) {
          await db.trackProfileView(ctx.user.id, userId);
        }
        
        return user;
      }),
    
    update: protectedProcedure
      .input(z.object({
        bio: z.string().optional(),
        age: z.number().optional(),
        gender: z.enum(["male", "female", "couple", "trans", "other"]).optional(),
        seeking: z.enum(["male", "female", "couple", "trans", "any"]).optional(),
        location: z.string().optional(),
        cityId: z.number().optional(),
        profilePhoto: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.updateUserProfile(ctx.user.id, input);
        return { success: true };
      }),
    
    updateLocation: protectedProcedure
      .input(z.object({
        latitude: z.string(),
        longitude: z.string(),
        cityId: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.updateUserLocation(ctx.user.id, input.latitude, input.longitude, input.cityId);
        return { success: true };
      }),
    
    viewers: protectedProcedure
      .query(async ({ ctx }) => {
        return await db.getProfileViewers(ctx.user.id);
      }),
  }),

  // Cities procedures
  cities: router({
    list: publicProcedure.query(async () => {
      return await db.getAllCities();
    }),
    
    get: publicProcedure
      .input(z.object({ 
        id: z.number().optional(),
        slug: z.string().optional(),
      }))
      .query(async ({ input }) => {
        if (input.id) {
          return await db.getCityById(input.id);
        }
        if (input.slug) {
          return await db.getCityBySlug(input.slug);
        }
        throw new TRPCError({ code: "BAD_REQUEST", message: "Must provide id or slug" });
      }),
  }),

  // Categories procedures
  categories: router({
    list: publicProcedure.query(async () => {
      return await db.getAllCategories();
    }),
    
    get: publicProcedure
      .input(z.object({ 
        id: z.number().optional(),
        slug: z.string().optional(),
      }))
      .query(async ({ input }) => {
        if (input.id) {
          return await db.getCategoryById(input.id);
        }
        if (input.slug) {
          return await db.getCategoryBySlug(input.slug);
        }
        throw new TRPCError({ code: "BAD_REQUEST", message: "Must provide id or slug" });
      }),
  }),

  // Listings procedures
  listings: router({
    create: protectedProcedure
      .input(z.object({
        cityId: z.number(),
        categoryId: z.number(),
        title: z.string().min(10).max(255),
        description: z.string().min(50),
        age: z.number().optional(),
        gender: z.enum(["male", "female", "couple", "trans", "other"]).optional(),
        seeking: z.enum(["male", "female", "couple", "trans", "any"]).optional(),
        location: z.string().optional(),
        latitude: z.string().optional(),
        longitude: z.string().optional(),
        images: z.array(z.string()).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const result = await db.createListing({
          userId: ctx.user.id,
          ...input,
        });
        return { success: true, listingId: Number(result[0].insertId) };
      }),
    
    get: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const listing = await db.getListingById(input.id);
        if (!listing) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Listing not found" });
        }
        
        // Increment view count
        await db.incrementListingViews(input.id);
        
        return listing;
      }),
    
    byCity: publicProcedure
      .input(z.object({
        cityId: z.number(),
        categoryId: z.number().optional(),
        limit: z.number().default(20),
        offset: z.number().default(0),
      }))
      .query(async ({ input }) => {
        return await db.getListingsByCity(input.cityId, {
          categoryId: input.categoryId,
          limit: input.limit,
          offset: input.offset,
        });
      }),
    
    search: publicProcedure
      .input(z.object({
        query: z.string(),
        cityId: z.number().optional(),
      }))
      .query(async ({ input }) => {
        return await db.searchListings(input.query, input.cityId);
      }),
    
    myListings: protectedProcedure
      .query(async ({ ctx }) => {
        return await db.getUserListings(ctx.user.id);
      }),
    
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().min(10).max(255).optional(),
        description: z.string().min(50).optional(),
        age: z.number().optional(),
        gender: z.enum(["male", "female", "couple", "trans", "other"]).optional(),
        seeking: z.enum(["male", "female", "couple", "trans", "any"]).optional(),
        location: z.string().optional(),
        latitude: z.string().optional(),
        longitude: z.string().optional(),
        images: z.array(z.string()).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, images, ...data } = input;
        const updateData = {
          ...data,
          images: images ? JSON.stringify(images) : undefined,
        };
        await db.updateListing(id, ctx.user.id, updateData);
        return { success: true };
      }),
    
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteListing(input.id, ctx.user.id);
        return { success: true };
      }),
  }),

  // Nearby users procedures
  nearby: router({
    users: protectedProcedure
      .input(z.object({
        latitude: z.string(),
        longitude: z.string(),
        radiusKm: z.number().default(50),
      }))
      .query(async ({ ctx, input }) => {
        return await db.getNearbyUsers(ctx.user.id, input.latitude, input.longitude, input.radiusKm);
      }),
  }),

  // Favorites procedures
  favorites: router({
    add: protectedProcedure
      .input(z.object({ listingId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.addFavorite(ctx.user.id, input.listingId);
        
        // Get listing to notify owner
        const listing = await db.getListingById(input.listingId);
        if (listing && listing.user) {
          await db.createNotification({
            userId: listing.user.id,
            type: "favorite",
            title: "Someone favorited your listing",
            content: `${ctx.user.name || "Someone"} favorited your listing "${listing.listing.title}"`,
            relatedId: input.listingId,
          });
        }
        
        return { success: true };
      }),
    
    remove: protectedProcedure
      .input(z.object({ listingId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.removeFavorite(ctx.user.id, input.listingId);
        return { success: true };
      }),
    
    list: protectedProcedure
      .query(async ({ ctx }) => {
        return await db.getUserFavorites(ctx.user.id);
      }),
    
    check: protectedProcedure
      .input(z.object({ listingId: z.number() }))
      .query(async ({ ctx, input }) => {
        return await db.isFavorited(ctx.user.id, input.listingId);
      }),
  }),

  // Messaging procedures
  messages: router({
    conversations: protectedProcedure
      .query(async ({ ctx }) => {
        return await db.getUserConversations(ctx.user.id);
      }),
    
    conversation: protectedProcedure
      .input(z.object({ conversationId: z.number() }))
      .query(async ({ ctx, input }) => {
        const messages = await db.getConversationMessages(input.conversationId);
        
        // Mark messages as read
        await db.markMessagesAsRead(input.conversationId, ctx.user.id);
        
        return messages;
      }),
    
    send: protectedProcedure
      .input(z.object({
        recipientId: z.number(),
        message: z.string().min(1),
        listingId: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Get or create conversation
        const conversation = await db.getOrCreateConversation(
          ctx.user.id,
          input.recipientId,
          input.listingId
        );
        
        // Send message
        const messageRecord = await db.sendMessage(
          conversation.id,
          ctx.user.id,
          input.recipientId,
          input.message
        );
        
        // Create notification for recipient
        await db.createNotification({
          userId: input.recipientId,
          type: "message",
          title: "New message",
          content: `${ctx.user.name || "Someone"} sent you a message`,
          relatedId: conversation.id,
        });
        
        // Emit Socket.io event to recipient
        const io = ctx.req.app?.get("io");
        if (io) {
          const { emitToUser } = await import("./_core/socket");
          emitToUser(io, input.recipientId, "message:new", {
            conversationId: conversation.id,
            message: {
              id: messageRecord.id,
              senderId: ctx.user.id,
              senderName: ctx.user.name,
              content: input.message,
              createdAt: messageRecord.createdAt,
            },
          });
        }
        
        return { success: true, conversationId: conversation.id };
      }),
    
    unreadCount: protectedProcedure
      .query(async ({ ctx }) => {
        return await db.getUnreadMessageCount(ctx.user.id);
      }),
  }),

  // Notifications procedures
  notifications: router({
    list: protectedProcedure
      .query(async ({ ctx }) => {
        return await db.getUserNotifications(ctx.user.id);
      }),
    
    unreadCount: protectedProcedure
      .query(async ({ ctx }) => {
        return await db.getUnreadNotificationCount(ctx.user.id);
      }),
    
    markRead: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.markNotificationAsRead(input.id, ctx.user.id);
        return { success: true };
      }),
    
    markAllRead: protectedProcedure
      .mutation(async ({ ctx }) => {
        await db.markAllNotificationsAsRead(ctx.user.id);
        return { success: true };
      }),
  }),

  // Upload procedures
  upload: router({
    image: protectedProcedure
      .input(z.object({
        filename: z.string(),
        contentType: z.string(),
        data: z.string(), // base64 encoded
      }))
      .mutation(async ({ ctx, input }) => {
        const buffer = Buffer.from(input.data, "base64");
        const fileKey = `users/${ctx.user.id}/images/${Date.now()}-${input.filename}`;
        
        const result = await storagePut(fileKey, buffer, input.contentType);
        
        return { url: result.url, key: result.key };
      }),
  }),

  // Payment procedures
  payments: router({
    createCheckoutSession: protectedProcedure
      .input(z.object({
        productType: z.enum(["premium_monthly", "premium_yearly", "featured_listing", "profile_boost"]),
        listingId: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const origin = ctx.req.headers.origin || "http://localhost:3000";
        
        let priceId: string;
        let mode: "subscription" | "payment" = "payment";
        let metadata: any = {
          user_id: ctx.user.id.toString(),
          customer_email: ctx.user.email || "",
          customer_name: ctx.user.name || "",
        };
        
        switch (input.productType) {
          case "premium_monthly":
            priceId = STRIPE_PRODUCTS.PREMIUM_MONTHLY.priceId;
            mode = "subscription";
            metadata.product_type = "premium_subscription";
            break;
          case "premium_yearly":
            priceId = STRIPE_PRODUCTS.PREMIUM_YEARLY.priceId;
            mode = "subscription";
            metadata.product_type = "premium_subscription";
            break;
          case "featured_listing":
            if (!input.listingId) {
              throw new TRPCError({ code: "BAD_REQUEST", message: "Listing ID required" });
            }
            priceId = STRIPE_PRODUCTS.FEATURED_LISTING.priceId;
            metadata.product_type = "featured_listing";
            metadata.listing_id = input.listingId.toString();
            break;
          case "profile_boost":
            priceId = STRIPE_PRODUCTS.PROFILE_BOOST.priceId;
            metadata.product_type = "profile_boost";
            break;
        }
        
        const session = await stripe.checkout.sessions.create({
          mode,
          line_items: [{ price: priceId, quantity: 1 }],
          success_url: `${origin}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${origin}/payment/cancelled`,
          customer_email: ctx.user.email || undefined,
          client_reference_id: ctx.user.id.toString(),
          metadata,
          allow_promotion_codes: true,
        });
        
        return { url: session.url };
      }),
    
    checkPremiumStatus: protectedProcedure
      .query(async ({ ctx }) => {
        const user = await db.getUserById(ctx.user.id);
        if (!user) return { isPremium: false };
        
        const isPremium = user.isPremium === 1 && 
                         user.premiumUntil && 
                         new Date(user.premiumUntil) > new Date();
        
        return { 
          isPremium,
          premiumUntil: user.premiumUntil,
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
