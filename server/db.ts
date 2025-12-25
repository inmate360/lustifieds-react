import { eq, and, desc, asc, sql, or, like, gte, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { alias } from "drizzle-orm/mysql-core";
import { 
  InsertUser, 
  users, 
  cities, 
  categories, 
  listings, 
  conversations, 
  messages, 
  favorites, 
  profileViews, 
  notifications,
  type City,
  type Category,
  type Listing,
  type Conversation,
  type Message,
  type Favorite,
  type Notification,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// User profile queries
export async function getUserById(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result[0];
}

export async function updateUserProfile(userId: number, data: Partial<InsertUser>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(users).set(data).where(eq(users.id, userId));
}

export async function updateUserLocation(userId: number, latitude: string, longitude: string, cityId?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(users).set({ 
    latitude, 
    longitude, 
    cityId,
    isOnline: 1,
    lastSeenAt: new Date(),
  }).where(eq(users.id, userId));
}

// City queries
export async function getAllCities() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(cities).where(eq(cities.isActive, 1)).orderBy(asc(cities.name));
}

export async function getCityById(cityId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(cities).where(eq(cities.id, cityId)).limit(1);
  return result[0];
}

export async function getCityBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(cities).where(eq(cities.slug, slug)).limit(1);
  return result[0];
}

// Category queries
export async function getAllCategories() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(categories).orderBy(asc(categories.displayOrder));
}

export async function getCategoryById(categoryId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(categories).where(eq(categories.id, categoryId)).limit(1);
  return result[0];
}

export async function getCategoryBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return result[0];
}

// Listing queries
export async function createListing(data: {
  userId: number;
  cityId: number;
  categoryId: number;
  title: string;
  description: string;
  age?: number;
  gender?: string;
  seeking?: string;
  location?: string;
  latitude?: string;
  longitude?: string;
  images?: string[];
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // 30 days expiration
  
  const insertData: any = {
    ...data,
    expiresAt,
  };
  
  if (data.images) {
    insertData.images = JSON.stringify(data.images);
  }
  
  const result = await db.insert(listings).values(insertData);
  
  return result;
}

export async function getListingById(listingId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db
    .select({
      listing: listings,
      category: categories,
      user: users,
    })
    .from(listings)
    .leftJoin(categories, eq(listings.categoryId, categories.id))
    .leftJoin(users, eq(listings.userId, users.id))
    .where(eq(listings.id, listingId))
    .limit(1);
  
  return result[0];
}

export async function getListingsByCity(cityId: number, options: {
  categoryId?: number;
  limit?: number;
  offset?: number;
}) {
  const db = await getDb();
  if (!db) return [];
  
  const conditions = [
    eq(listings.cityId, cityId),
    eq(listings.status, "active"),
  ];
  
  if (options.categoryId) {
    conditions.push(eq(listings.categoryId, options.categoryId));
  }
  
  return await db
    .select({
      listing: listings,
      category: categories,
      user: users,
    })
    .from(listings)
    .leftJoin(categories, eq(listings.categoryId, categories.id))
    .leftJoin(users, eq(listings.userId, users.id))
    .where(and(...conditions))
    .orderBy(desc(listings.isFeatured), desc(listings.createdAt))
    .limit(options.limit || 20)
    .offset(options.offset || 0);
}

export async function searchListings(query: string, cityId?: number) {
  const db = await getDb();
  if (!db) return [];
  
  const conditions = [
    eq(listings.status, "active"),
    or(
      like(listings.title, `%${query}%`),
      like(listings.description, `%${query}%`)
    ),
  ];
  
  if (cityId) {
    conditions.push(eq(listings.cityId, cityId));
  }
  
  return await db
    .select({
      listing: listings,
      category: categories,
      user: users,
    })
    .from(listings)
    .leftJoin(categories, eq(listings.categoryId, categories.id))
    .leftJoin(users, eq(listings.userId, users.id))
    .where(and(...conditions))
    .orderBy(desc(listings.isFeatured), desc(listings.createdAt))
    .limit(50);
}

export async function getUserListings(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select({
      listing: listings,
      category: categories,
      city: cities,
    })
    .from(listings)
    .leftJoin(categories, eq(listings.categoryId, categories.id))
    .leftJoin(cities, eq(listings.cityId, cities.id))
    .where(and(
      eq(listings.userId, userId),
      eq(listings.status, "active")
    ))
    .orderBy(desc(listings.createdAt));
}

export async function updateListing(listingId: number, userId: number, data: Partial<typeof listings.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db
    .update(listings)
    .set(data)
    .where(and(
      eq(listings.id, listingId),
      eq(listings.userId, userId)
    ));
}

export async function deleteListing(listingId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db
    .update(listings)
    .set({ status: "deleted" })
    .where(and(
      eq(listings.id, listingId),
      eq(listings.userId, userId)
    ));
}

export async function incrementListingViews(listingId: number) {
  const db = await getDb();
  if (!db) return;
  
  await db
    .update(listings)
    .set({ views: sql`${listings.views} + 1` })
    .where(eq(listings.id, listingId));
}

// Nearby users query
export async function getNearbyUsers(userId: number, latitude: string, longitude: string, radiusKm: number = 50) {
  const db = await getDb();
  if (!db) return [];
  
  // Haversine formula for distance calculation
  const result = await db.execute(sql`
    SELECT 
      u.*,
      (6371 * acos(cos(radians(${latitude})) * cos(radians(u.latitude)) * 
      cos(radians(u.longitude) - radians(${longitude})) + 
      sin(radians(${latitude})) * sin(radians(u.latitude)))) AS distance
    FROM users u
    WHERE u.id != ${userId}
    AND u.latitude IS NOT NULL
    AND u.longitude IS NOT NULL
    AND u.isOnline = 1
    HAVING distance < ${radiusKm}
    ORDER BY distance ASC
    LIMIT 50
  `);
  
  return (result[0] as unknown) as any[];
}

// Favorites queries
export async function addFavorite(userId: number, listingId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(favorites).values({ userId, listingId });
}

export async function removeFavorite(userId: number, listingId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(favorites).where(and(
    eq(favorites.userId, userId),
    eq(favorites.listingId, listingId)
  ));
}

export async function getUserFavorites(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select({
      favorite: favorites,
      listing: listings,
      category: categories,
      user: users,
    })
    .from(favorites)
    .leftJoin(listings, eq(favorites.listingId, listings.id))
    .leftJoin(categories, eq(listings.categoryId, categories.id))
    .leftJoin(users, eq(listings.userId, users.id))
    .where(eq(favorites.userId, userId))
    .orderBy(desc(favorites.createdAt));
}

export async function isFavorited(userId: number, listingId: number) {
  const db = await getDb();
  if (!db) return false;
  
  const result = await db
    .select()
    .from(favorites)
    .where(and(
      eq(favorites.userId, userId),
      eq(favorites.listingId, listingId)
    ))
    .limit(1);
  
  return result.length > 0;
}

// Messaging queries
export async function getOrCreateConversation(user1Id: number, user2Id: number, listingId?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Check if conversation exists
  const existing = await db
    .select()
    .from(conversations)
    .where(
      or(
        and(eq(conversations.user1Id, user1Id), eq(conversations.user2Id, user2Id)),
        and(eq(conversations.user1Id, user2Id), eq(conversations.user2Id, user1Id))
      )
    )
    .limit(1);
  
  if (existing[0]) {
    return existing[0];
  }
  
  // Create new conversation
  const result = await db.insert(conversations).values({
    user1Id,
    user2Id,
    listingId,
  });
  
  const newConv = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, Number(result[0].insertId)))
    .limit(1);
  
  return newConv[0];
}

export async function sendMessage(conversationId: number, senderId: number, recipientId: number, message: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(messages).values({
    conversationId,
    senderId,
    recipientId,
    message,
  });
  
  // Update conversation last message time
  await db
    .update(conversations)
    .set({ lastMessageAt: new Date() })
    .where(eq(conversations.id, conversationId));
  
  // Return the created message
  const insertId = (result as any).insertId;
  if (!insertId || isNaN(Number(insertId))) {
    // Fallback: get the most recent message for this conversation
    const newMessage = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(desc(messages.createdAt))
      .limit(1);
    return newMessage[0];
  }
  
  const newMessage = await db
    .select()
    .from(messages)
    .where(eq(messages.id, Number(insertId)))
    .limit(1);
  
  return newMessage[0];
}

export async function getConversationMessages(conversationId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select({
      message: messages,
      sender: users,
    })
    .from(messages)
    .leftJoin(users, eq(messages.senderId, users.id))
    .where(eq(messages.conversationId, conversationId))
    .orderBy(desc(messages.createdAt))
    .limit(limit);
}

export async function getUserConversations(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const user1 = alias(users, 'user1');
  const user2 = alias(users, 'user2');
  
  const convs = await db
    .select({
      id: conversations.id,
      user1Id: conversations.user1Id,
      user2Id: conversations.user2Id,
      listingId: conversations.listingId,
      lastMessageAt: conversations.lastMessageAt,
      createdAt: conversations.createdAt,
      user1: user1,
      user2: user2,
    })
    .from(conversations)
    .leftJoin(user1, eq(conversations.user1Id, user1.id))
    .leftJoin(user2, eq(conversations.user2Id, user2.id))
    .where(
      or(
        eq(conversations.user1Id, userId),
        eq(conversations.user2Id, userId)
      )
    )
    .orderBy(desc(conversations.lastMessageAt));
  
  // Get last message and unread count for each conversation
  const result = await Promise.all(
    convs.map(async (conv) => {
      const lastMsg = await db
        .select({ message: messages.message })
        .from(messages)
        .where(eq(messages.conversationId, conv.id))
        .orderBy(desc(messages.createdAt))
        .limit(1);
      
      const unreadResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(messages)
        .where(
          and(
            eq(messages.conversationId, conv.id),
            eq(messages.recipientId, userId),
            eq(messages.isRead, 0)
          )
        );
      
      return {
        ...conv,
        lastMessage: lastMsg[0]?.message || null,
        unreadCount: unreadResult[0]?.count || 0,
      };
    })
  );
  
  return result;
}

export async function getUnreadMessageCount(userId: number) {
  const db = await getDb();
  if (!db) return 0;
  
  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(messages)
    .where(and(
      eq(messages.recipientId, userId),
      eq(messages.isRead, 0)
    ));
  
  return result[0]?.count || 0;
}

export async function markMessagesAsRead(conversationId: number, userId: number) {
  const db = await getDb();
  if (!db) return;
  
  await db
    .update(messages)
    .set({ isRead: 1 })
    .where(and(
      eq(messages.conversationId, conversationId),
      eq(messages.recipientId, userId)
    ));
}

// Profile views
export async function trackProfileView(viewerId: number, viewedUserId: number) {
  const db = await getDb();
  if (!db) return;
  
  if (viewerId === viewedUserId) return; // Don't track self-views
  
  await db.insert(profileViews).values({
    viewerId,
    viewedUserId,
  });
}

export async function getProfileViewers(userId: number, limit: number = 20) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select({
      view: profileViews,
      viewer: users,
    })
    .from(profileViews)
    .leftJoin(users, eq(profileViews.viewerId, users.id))
    .where(eq(profileViews.viewedUserId, userId))
    .orderBy(desc(profileViews.createdAt))
    .limit(limit);
}

// Notifications
export async function createNotification(data: {
  userId: number;
  type: "message" | "profile_view" | "favorite" | "nearby_user" | "premium_expiring";
  title: string;
  content: string;
  relatedId?: number;
}) {
  const db = await getDb();
  if (!db) return;
  
  await db.insert(notifications).values(data);
}

export async function getUserNotifications(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function getUnreadNotificationCount(userId: number) {
  const db = await getDb();
  if (!db) return 0;
  
  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(notifications)
    .where(and(
      eq(notifications.userId, userId),
      eq(notifications.isRead, 0)
    ));
  
  return result[0]?.count || 0;
}

export async function markNotificationAsRead(notificationId: number, userId: number) {
  const db = await getDb();
  if (!db) return;
  
  await db
    .update(notifications)
    .set({ isRead: 1 })
    .where(and(
      eq(notifications.id, notificationId),
      eq(notifications.userId, userId)
    ));
}

export async function markAllNotificationsAsRead(userId: number) {
  const db = await getDb();
  if (!db) return;
  
  await db
    .update(notifications)
    .set({ isRead: 1 })
    .where(eq(notifications.userId, userId));
}
