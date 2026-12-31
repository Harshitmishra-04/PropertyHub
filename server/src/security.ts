import { InMemoryRateLimiter } from "./utils/rateLimiter";

export { InMemoryRateLimiter };
export { propertyCreateSchema, propertyUpdateSchema, moderationSchema } from "./modules/properties/validation";
export { leadCreateSchema, leadUpdateSchema } from "./modules/leads/validation";
export { reviewCreateSchema } from "./modules/reviews/validation";
export { recentViewSchema } from "./modules/recent-views/validation";

export const MIN_JWT_SECRET_LENGTH = 32;

export function readJwtSecret(env: NodeJS.ProcessEnv): string {
  const secret = env.JWT_SECRET;
  if (!secret || secret.trim().length < MIN_JWT_SECRET_LENGTH || new Set(secret).size < 12) {
    throw new Error(`JWT_SECRET must be explicitly configured with at least ${MIN_JWT_SECRET_LENGTH} characters`);
  }
  return secret;
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export type PropertyVisibilityUser = { id: string; role: string };
export type VisibleProperty = { approvalStatus: string; sellerId: string | null };

export function canViewProperty(property: VisibleProperty, user: PropertyVisibilityUser | null): boolean {
  return property.approvalStatus === "approved" || user?.role === "admin" || (!!user && property.sellerId === user.id);
}

export function canAccessLead(lead: { propertySellerId: string | null }, user: PropertyVisibilityUser): boolean {
  return user.role === "admin" || ((user.role === "seller" || user.role === "user") && lead.propertySellerId === user.id);
}

export const SERVER_LISTING_DEFAULTS = Object.freeze({ approvalStatus: "pending" as const, featured: false, listingPackage: "free" as const, views: 0, enquiries: 0 });

export function deriveLeadSeller(property: { sellerId: string | null; sellerName: string | null }): { sellerId: string | null; sellerName: string } {
  return { sellerId: property.sellerId, sellerName: property.sellerName?.trim() || "Property owner" };
}
