import { Request, Response } from "express";
import Stripe from "stripe";
import { getDb } from "./db";
import { users, listings } from "../drizzle/schema";
import { eq } from "drizzle-orm";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-12-15.clover",
});

export async function handleStripeWebhook(req: Request, res: Response) {
  const sig = req.headers["stripe-signature"];

  if (!sig) {
    console.error("[Webhook] Missing stripe-signature header");
    return res.status(400).send("Missing signature");
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("[Webhook] Signature verification failed:", err);
    return res.status(400).send(`Webhook Error: ${err}`);
  }

  // Handle test events
  if (event.id.startsWith("evt_test_")) {
    console.log("[Webhook] Test event detected, returning verification response");
    return res.json({
      verified: true,
    });
  }

  console.log(`[Webhook] Processing event: ${event.type}`);

  try {
    const db = await getDb();
    if (!db) {
      console.error("[Webhook] Database not available");
      return res.status(500).send("Database unavailable");
    }

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.user_id;
        const productType = session.metadata?.product_type;
        const listingId = session.metadata?.listing_id;

        if (!userId) {
          console.error("[Webhook] Missing user_id in session metadata");
          break;
        }

        // Handle premium subscription
        if (productType === "premium_subscription") {
          const subscriptionId = session.subscription as string;
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          
          const premiumUntil = new Date((subscription as any).current_period_end * 1000);

          await db
            .update(users)
            .set({
              isPremium: 1,
              premiumUntil,
              stripeCustomerId: session.customer as string,
            })
            .where(eq(users.id, parseInt(userId)));

          console.log(`[Webhook] Premium activated for user ${userId} until ${premiumUntil}`);
        }

        // Handle featured listing
        if (productType === "featured_listing" && listingId) {
          const featuredUntil = new Date();
          featuredUntil.setDate(featuredUntil.getDate() + 7); // 7 days

          await db
            .update(listings)
            .set({
              isFeatured: 1,
              featuredUntil,
            })
            .where(eq(listings.id, parseInt(listingId)));

          console.log(`[Webhook] Featured listing ${listingId} until ${featuredUntil}`);
        }

        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        // Find user by Stripe customer ID
        const userResults = await db
          .select()
          .from(users)
          .where(eq(users.stripeCustomerId, customerId))
          .limit(1);

        if (userResults.length === 0) {
          console.error(`[Webhook] User not found for customer ${customerId}`);
          break;
        }

        const user = userResults[0];
        const premiumUntil = new Date((subscription as any).current_period_end * 1000);
        const isPremium = subscription.status === "active" ? 1 : 0;

        await db
          .update(users)
          .set({
            isPremium,
            premiumUntil,
          })
          .where(eq(users.id, user!.id));

        console.log(`[Webhook] Subscription updated for user ${user!.id}: isPremium=${isPremium}`);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        const userResults = await db
          .select()
          .from(users)
          .where(eq(users.stripeCustomerId, customerId))
          .limit(1);

        if (userResults.length === 0) {
          console.error(`[Webhook] User not found for customer ${customerId}`);
          break;
        }

        const user = userResults[0];

        await db
          .update(users)
          .set({
            isPremium: 0,
            premiumUntil: null,
          })
          .where(eq(users.id, user!.id));

        console.log(`[Webhook] Premium cancelled for user ${user!.id}`);
        break;
      }

      default:
        console.log(`[Webhook] Unhandled event type: ${event.type}`);
    }

    return res.json({ received: true });
  } catch (error) {
    console.error("[Webhook] Error processing event:", error);
    return res.status(500).send("Webhook processing failed");
  }
}
