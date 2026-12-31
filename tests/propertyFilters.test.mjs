import test from "node:test";
import assert from "node:assert/strict";
import { filterProperties } from "../src/lib/filterProperties.mjs";
import { guestCollectionKey, readGuestCollection, writeGuestCollection } from "../src/lib/guestCollections.mjs";

const records = [
  { id: "zero", price: 0, bedrooms: 0, bhk: 0, propertyType: "Plot", amenities: [] },
  { id: "min", price: 5_000_000, bedrooms: 2, bhk: 2, propertyType: "Apartment", amenities: ["Parking"] },
  { id: "mid", price: 10_000_000, bedrooms: 3, bhk: 3, propertyType: "Villa", amenities: ["Parking", "Gym"] },
  { id: "max", price: 20_000_000, bedrooms: 4, bhk: 4, propertyType: "House", amenities: ["Gym"] },
];

const ids = (filters) => filterProperties(records, filters).map((property) => property.id);

test("minimum-only price filter includes the boundary", () => {
  assert.deepEqual(ids({ minPrice: 10_000_000 }), ["mid", "max"]);
});

test("maximum-only price filter includes zero and the boundary", () => {
  assert.deepEqual(ids({ maxPrice: 5_000_000 }), ["zero", "min"]);
});

test("bounded and search-string ranges use inclusive numeric bounds", () => {
  assert.deepEqual(ids({ minPrice: 5_000_000, maxPrice: 10_000_000 }), ["min", "mid"]);
  assert.deepEqual(ids({ priceRange: "50-100" }), ["min", "mid"]);
  assert.deepEqual(ids({ priceRange: "200+" }), ["max"]);
});

test("no price filter and zero-valued bounds are handled consistently", () => {
  assert.deepEqual(ids({}), ["zero", "min", "mid", "max"]);
  assert.deepEqual(ids({ minPrice: 0, maxPrice: 0 }), ["zero"]);
});

test("bedroom, BHK and property type filters match independently and together", () => {
  assert.deepEqual(ids({ bedrooms: [3] }), ["mid"]);
  assert.deepEqual(ids({ bhk: [0] }), ["zero"]);
  assert.deepEqual(ids({ propertyType: "apartment" }), ["min"]);
  assert.deepEqual(ids({ propertyTypes: ["villa", "house"] }), ["mid", "max"]);
});

test("guest favorites and comparisons persist under separate keys without account merging", () => {
  const data = new Map([["ph:favorites:user-1", '["account-property"]']]);
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  writeGuestCollection(storage, "favorites", ["guest-property"]);
  writeGuestCollection(storage, "comparisons", ["guest-compare"]);
  assert.deepEqual(readGuestCollection(storage, "favorites"), ["guest-property"]);
  assert.deepEqual(readGuestCollection(storage, "comparisons"), ["guest-compare"]);
  assert.notEqual(guestCollectionKey("favorites"), "ph:favorites:user-1");
  assert.equal(data.get("ph:favorites:user-1"), '["account-property"]');
});
