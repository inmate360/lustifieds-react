/**
 * Stripe product and price definitions for premium features
 */

export const STRIPE_PRODUCTS = {
  PREMIUM_MONTHLY: {
    name: "Premium Membership - Monthly",
    description: "Unlimited messaging, featured listings, and profile boosts",
    priceId: process.env.STRIPE_PRICE_PREMIUM_MONTHLY || "price_premium_monthly",
    amount: 1999, // $19.99
    currency: "usd",
    interval: "month",
  },
  PREMIUM_YEARLY: {
    name: "Premium Membership - Yearly",
    description: "Unlimited messaging, featured listings, and profile boosts (Save 40%)",
    priceId: process.env.STRIPE_PRICE_PREMIUM_YEARLY || "price_premium_yearly",
    amount: 14399, // $143.99 (save ~$96/year)
    currency: "usd",
    interval: "year",
  },
  FEATURED_LISTING: {
    name: "Featured Listing - 7 Days",
    description: "Boost your listing to the top for 7 days",
    priceId: process.env.STRIPE_PRICE_FEATURED_LISTING || "price_featured_listing",
    amount: 499, // $4.99
    currency: "usd",
    type: "one_time",
  },
  PROFILE_BOOST: {
    name: "Profile Boost - 24 Hours",
    description: "Increase your profile visibility for 24 hours",
    priceId: process.env.STRIPE_PRICE_PROFILE_BOOST || "price_profile_boost",
    amount: 299, // $2.99
    currency: "usd",
    type: "one_time",
  },
} as const;

export type ProductKey = keyof typeof STRIPE_PRODUCTS;
