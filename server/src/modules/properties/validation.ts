import { z } from "zod";

const idSchema = z.string().uuid();
const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const numeric = (min: number, max: number) => z.number().finite().min(min).max(max);

export const propertyIdParamsSchema = z.object({ id: idSchema }).strict();
const numberQuery = (min: number, max = Number.MAX_SAFE_INTEGER) => z.coerce.number().finite().int().min(min).max(max);
const decimalQuery = (min: number, max: number) => z.coerce.number().finite().min(min).max(max);
const csvEnum = <T extends readonly [string, ...string[]]>(values: T) => z.preprocess(
  (value) => typeof value === "string" ? value.split(",").map((item) => item.trim()).filter(Boolean) : value,
  z.array(z.enum(values)).max(10).optional(),
);
const csvText = z.preprocess((value) => typeof value === "string" ? value.split(",").map((item) => item.trim()).filter(Boolean) : value, z.array(z.string().trim().min(1).max(80)).max(20).optional());
export const propertySearchQuerySchema = z.object({
  page: numberQuery(1, 1_000_000).default(1),
  limit: numberQuery(1, 100).default(20),
  summary: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  ids: z.preprocess((value) => typeof value === "string" ? value.split(",").map((item) => item.trim()).filter(Boolean) : value, z.array(idSchema).max(100).optional()),
  type: z.enum(["sale", "rent", "leasing"]).optional(),
  q: z.string().trim().min(1).max(200).optional(),
  propertyType: z.enum(["Apartment", "Villa", "Plot", "Commercial", "House"]).optional(),
  propertyTypes: csvEnum(["Apartment", "Villa", "Plot", "Commercial", "House"] as const),
  city: z.string().trim().min(1).max(100).optional(),
  locality: z.string().trim().min(1).max(140).optional(),
  minPrice: decimalQuery(0, 1_000_000_000_000).optional(),
  maxPrice: decimalQuery(0, 1_000_000_000_000).optional(),
  minBedrooms: numberQuery(0, 100).optional(),
  maxBedrooms: numberQuery(0, 100).optional(),
  bhk: z.preprocess((value) => typeof value === "string" ? value.split(",").map(Number) : value, z.array(numberQuery(0, 100)).max(10).optional()),
  minBathrooms: numberQuery(0, 100).optional(),
  minArea: decimalQuery(0, 100_000_000).optional(),
  maxArea: decimalQuery(0, 100_000_000).optional(),
  furnished: z.enum(["furnished", "semi-furnished", "unfurnished"]).optional(),
  constructionStatus: z.enum(["ready", "under-construction"]).optional(),
  approvalStatus: z.enum(["pending", "approved", "rejected"]).optional(),
  amenities: csvText,
  sort: z.enum(["newest", "oldest", "priceAsc", "priceDesc", "areaAsc", "areaDesc"]).default("newest"),
}).strict().superRefine((value, context) => {
  for (const [minimum, maximum, label] of [[value.minPrice, value.maxPrice, "price"], [value.minBedrooms, value.maxBedrooms, "bedrooms"], [value.minArea, value.maxArea, "area"]] as const) {
    if (minimum !== undefined && maximum !== undefined && minimum > maximum) context.addIssue({ code: "custom", path: [label], message: `Minimum ${label} cannot exceed maximum ${label}` });
  }
});
export const propertyTypeQuerySchema = propertySearchQuerySchema;
export const propertyCreateSchema = z.object({
  title: text(3, 160), price: numeric(0.01, 1_000_000_000_000), location: text(2, 240), city: text(2, 100), locality: text(2, 140),
  bedrooms: z.number().int().min(0).max(100), bathrooms: z.number().int().min(0).max(100), area: numeric(0.01, 100_000_000),
  image: text(1, 2_000_000), type: z.enum(["sale", "rent", "leasing"]), propertyType: z.enum(["Apartment", "Villa", "Plot", "Commercial", "House"]),
  description: z.string().trim().max(10_000).default(""), amenities: z.array(text(1, 80)).max(100).default([]), images: z.array(text(1, 2_000_000)).max(10).default([]),
  coordinates: z.object({ lat: numeric(-90, 90), lng: numeric(-180, 180) }).strict().default({ lat: 0, lng: 0 }),
  constructionStatus: z.enum(["ready", "under-construction"]).default("ready"), floorPlan: text(1, 2_000_000).optional(), virtualTour: text(1, 2_000).optional(),
  sellerInfo: z.object({ phone: z.string().trim().max(40).default(""), type: z.enum(["owner", "broker", "builder"]).default("owner"), company: text(1, 160).optional() }).strict().default({ phone: "", type: "owner" }),
  neighborhood: z.record(z.unknown()).optional(), facing: text(1, 40).optional(), furnished: z.enum(["furnished", "semi-furnished", "unfurnished"]).optional(),
  parking: z.number().int().min(0).max(100).optional(), floor: z.number().int().min(-10).max(300).optional(), totalFloors: z.number().int().min(1).max(300).optional(), age: z.number().int().min(0).max(500).optional(), bhk: z.number().int().min(0).max(100).optional(),
}).strict();
export const propertyUpdateSchema = propertyCreateSchema.omit({ sellerInfo: true }).partial().extend({ sellerInfo: z.never().optional() }).strict();
export const moderationSchema = z.object({ approvalStatus: z.enum(["approved", "rejected"]) }).strict();
