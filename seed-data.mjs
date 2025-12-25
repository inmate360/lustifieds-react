import { drizzle } from "drizzle-orm/mysql2";
import { cities, categories } from "./drizzle/schema.ts";

const db = drizzle(process.env.DATABASE_URL);

const initialCities = [
  { name: "New York", slug: "new-york", state: "NY", country: "USA", latitude: "40.7128", longitude: "-74.0060" },
  { name: "Los Angeles", slug: "los-angeles", state: "CA", country: "USA", latitude: "34.0522", longitude: "-118.2437" },
  { name: "Chicago", slug: "chicago", state: "IL", country: "USA", latitude: "41.8781", longitude: "-87.6298" },
  { name: "Houston", slug: "houston", state: "TX", country: "USA", latitude: "29.7604", longitude: "-95.3698" },
  { name: "Phoenix", slug: "phoenix", state: "AZ", country: "USA", latitude: "33.4484", longitude: "-112.0740" },
  { name: "Philadelphia", slug: "philadelphia", state: "PA", country: "USA", latitude: "39.9526", longitude: "-75.1652" },
  { name: "San Antonio", slug: "san-antonio", state: "TX", country: "USA", latitude: "29.4241", longitude: "-98.4936" },
  { name: "San Diego", slug: "san-diego", state: "CA", country: "USA", latitude: "32.7157", longitude: "-117.1611" },
  { name: "Dallas", slug: "dallas", state: "TX", country: "USA", latitude: "32.7767", longitude: "-96.7970" },
  { name: "San Jose", slug: "san-jose", state: "CA", country: "USA", latitude: "37.3382", longitude: "-121.8863" },
];

const initialCategories = [
  { name: "Dating", slug: "dating", description: "Personal dating ads", icon: "❤️", displayOrder: 1 },
  { name: "Casual Encounters", slug: "casual", description: "Casual encounters and hookups", icon: "🔥", displayOrder: 2 },
  { name: "Men Seeking Women", slug: "men-seeking-women", description: "Men looking for women", icon: "👨", displayOrder: 3 },
  { name: "Women Seeking Men", slug: "women-seeking-men", description: "Women looking for men", icon: "👩", displayOrder: 4 },
  { name: "Men Seeking Men", slug: "men-seeking-men", description: "Men looking for men", icon: "👨‍❤️‍👨", displayOrder: 5 },
  { name: "Women Seeking Women", slug: "women-seeking-women", description: "Women looking for women", icon: "👩‍❤️‍👩", displayOrder: 6 },
  { name: "Couples", slug: "couples", description: "Couples seeking others", icon: "💑", displayOrder: 7 },
  { name: "Platonic", slug: "platonic", description: "Friendship and platonic relationships", icon: "🤝", displayOrder: 8 },
  { name: "Misc Romance", slug: "misc-romance", description: "Other romantic connections", icon: "💝", displayOrder: 9 },
];

async function seed() {
  console.log("Seeding cities...");
  for (const city of initialCities) {
    await db.insert(cities).values(city).onDuplicateKeyUpdate({ set: { isActive: 1 } });
  }
  
  console.log("Seeding categories...");
  for (const category of initialCategories) {
    await db.insert(categories).values(category).onDuplicateKeyUpdate({ set: { displayOrder: category.displayOrder } });
  }
  
  console.log("Seed complete!");
  process.exit(0);
}

seed().catch(console.error);
