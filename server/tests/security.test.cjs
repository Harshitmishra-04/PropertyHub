const test = require("node:test");
const assert = require("node:assert/strict");
const {
  canAccessLead,
  canViewProperty,
  deriveLeadSeller,
  InMemoryRateLimiter,
  isUuid,
  leadCreateSchema,
  leadUpdateSchema,
  propertyCreateSchema,
  propertyUpdateSchema,
  readJwtSecret,
  reviewCreateSchema,
  SERVER_LISTING_DEFAULTS,
} = require("../dist/security.js");

const propertyId = "23e45678-e89b-42d3-a456-426614174000";
const sellerId = "123e4567-e89b-42d3-a456-426614174000";
const otherSellerId = "323e4567-e89b-42d3-a456-426614174000";
const adminId = "423e4567-e89b-42d3-a456-426614174000";

function validProperty() {
  return {
    title: "Good apartment",
    price: 8500000,
    location: "Bandra West",
    city: "Mumbai",
    locality: "Bandra",
    bedrooms: 3,
    bathrooms: 2,
    area: 1200,
    image: "/property.jpg",
    type: "sale",
    propertyType: "Apartment",
    coordinates: { lat: 19.05, lng: 72.82 },
    sellerInfo: { phone: "+91 9876543210", type: "owner" },
  };
}

test("property visibility allows approved listing for guest", () => {
  assert.equal(canViewProperty({ approvalStatus: "approved", sellerId }, null), true);
});

test("property visibility hides pending and rejected listings from guests", () => {
  assert.equal(canViewProperty({ approvalStatus: "pending", sellerId }, null), false);
  assert.equal(canViewProperty({ approvalStatus: "rejected", sellerId }, null), false);
});

test("owner can view own non-public listing; other seller cannot; admin can", () => {
  const pending = { approvalStatus: "pending", sellerId };
  assert.equal(canViewProperty(pending, { id: sellerId, role: "seller" }), true);
  assert.equal(canViewProperty(pending, { id: otherSellerId, role: "seller" }), false);
  assert.equal(canViewProperty(pending, { id: adminId, role: "admin" }), true);
});

test("seller escalation fields are rejected by strict create and update schemas", () => {
  for (const [field, value] of Object.entries({
    approvalStatus: "approved",
    featured: true,
    listingPackage: "premium",
    views: 400,
    enquiries: 400,
    sellerId: otherSellerId,
  })) {
    assert.equal(propertyCreateSchema.safeParse({ ...validProperty(), [field]: value }).success, false, field);
    assert.equal(propertyUpdateSchema.safeParse({ [field]: value }).success, false, field);
  }
});

test("safe listing input is accepted and server-controlled defaults stay fixed", () => {
  assert.equal(propertyCreateSchema.safeParse(validProperty()).success, true);
  assert.deepEqual(SERVER_LISTING_DEFAULTS, {
    approvalStatus: "pending",
    featured: false,
    listingPackage: "free",
    views: 0,
    enquiries: 0,
  });
});

test("lead intake validates buyer fields and rejects forged seller attribution", () => {
  const buyerFields = {
    propertyId,
    buyerName: "Taylor Buyer",
    buyerEmail: "buyer@example.com",
    buyerPhone: "+1 555 123 4567",
    message: "Please contact me.",
  };
  assert.equal(leadCreateSchema.safeParse(buyerFields).success, true);
  assert.equal(leadCreateSchema.safeParse({ ...buyerFields, sellerId, sellerName: "Forged" }).success, false);
  assert.equal(leadCreateSchema.safeParse({ ...buyerFields, buyerEmail: "bad" }).success, false);
  assert.deepEqual(deriveLeadSeller({ sellerId, sellerName: " Actual Seller " }), { sellerId, sellerName: "Actual Seller" });
});

test("lead access follows property ownership for users and sellers, with admin access to all", () => {
  const lead = { propertySellerId: sellerId };
  assert.equal(canAccessLead(lead, { id: sellerId, role: "seller" }), true);
  assert.equal(canAccessLead(lead, { id: sellerId, role: "user" }), true);
  assert.equal(canAccessLead(lead, { id: otherSellerId, role: "seller" }), false);
  assert.equal(canAccessLead(lead, { id: otherSellerId, role: "user" }), false);
  assert.equal(canAccessLead(lead, { id: adminId, role: "admin" }), true);
  assert.equal(canAccessLead({ propertySellerId: null }, { id: adminId, role: "admin" }), true);
});

test("lead update accepts only valid status/notes and rejects empty or unexpected payloads", () => {
  assert.equal(leadUpdateSchema.safeParse({ status: "contacted" }).success, true);
  assert.equal(leadUpdateSchema.safeParse({ status: "root" }).success, false);
  assert.equal(leadUpdateSchema.safeParse({ buyerEmail: "attacker@example.com" }).success, false);
  assert.equal(leadUpdateSchema.safeParse({}).success, false);
});

test("JWT configuration rejects missing and weak secrets and accepts strong explicit value", () => {
  assert.throws(() => readJwtSecret({ NODE_ENV: "production" }), /JWT_SECRET/);
  assert.throws(() => readJwtSecret({ JWT_SECRET: "dev-secret-change-me" }), /JWT_SECRET/);
  assert.equal(readJwtSecret({ NODE_ENV: "production", JWT_SECRET: "2o4G!rX9pL7#vQ1mK8z$C3nB5yT6wD0a" }), "2o4G!rX9pL7#vQ1mK8z$C3nB5yT6wD0a");
});

test("UUID validation and lead rate limiting behave at boundary", () => {
  assert.equal(isUuid(propertyId), true);
  assert.equal(isUuid("not-an-id"), false);
  const limiter = new InMemoryRateLimiter(2, 1000);
  assert.equal(limiter.allow("client", 10), true);
  assert.equal(limiter.allow("client", 11), true);
  assert.equal(limiter.allow("client", 12), false);
  assert.equal(limiter.allow("client", 1010), true);
});

test("review payloads require authenticated-policy fields and rating/comment bounds", () => {
  assert.equal(reviewCreateSchema.safeParse({ rating: 1, comment: "Good." }).success, true);
  assert.equal(reviewCreateSchema.safeParse({ rating: 5, comment: "x" }).success, false);
  assert.equal(reviewCreateSchema.safeParse({ rating: 6, comment: "Very good property." }).success, false);
  assert.equal(reviewCreateSchema.safeParse({ rating: 4, comment: "Valid comment", userId: sellerId }).success, false);
});
