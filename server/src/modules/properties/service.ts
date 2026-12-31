import type { Prisma, PrismaClient } from "@prisma/client";
import type { AuthenticatedUser } from "../../types/auth";
import { AppError } from "../../utils/appError";
import { canViewProperty, SERVER_LISTING_DEFAULTS } from "../../security";
import type { z } from "zod";
import type { propertyCreateSchema, propertyUpdateSchema, propertySearchQuerySchema } from "./validation";
type CreateProperty = z.infer<typeof propertyCreateSchema>;
type UpdateProperty = z.infer<typeof propertyUpdateSchema>;
type PropertySearch = z.infer<typeof propertySearchQuerySchema>;
const searchPropertySelect = {
  id: true, sellerId: true, title: true, price: true, location: true, city: true, locality: true,
  bedrooms: true, bathrooms: true, area: true, image: true, type: true, propertyType: true,
  amenities: true, coordinates: true, approvalStatus: true, constructionStatus: true, featured: true,
  furnished: true, bhk: true,
} satisfies Prisma.PropertySelect;

export class PropertiesService {
  constructor(private readonly prisma: PrismaClient) {}
  async list(query: PropertySearch, user: AuthenticatedUser | null) {
    const clauses: Prisma.PropertyWhereInput[] = [];
    if (!user) clauses.push({ approvalStatus: "approved" });
    else if (user.role !== "admin") clauses.push({ OR: [{ approvalStatus: "approved" }, { sellerId: user.id }] });
    if (query.type) clauses.push({ type: query.type });
    if (query.ids?.length) clauses.push({ id: { in: query.ids } });
    if (query.approvalStatus) clauses.push({ approvalStatus: query.approvalStatus });
    if (query.propertyType) clauses.push({ propertyType: query.propertyType });
    if (query.propertyTypes?.length) clauses.push({ propertyType: { in: query.propertyTypes } });
    if (query.city) clauses.push({ city: { contains: query.city, mode: "insensitive" } });
    if (query.locality) clauses.push({ locality: { contains: query.locality, mode: "insensitive" } });
    if (query.q) clauses.push({ OR: ["title", "location", "city", "locality"].map((field) => ({ [field]: { contains: query.q, mode: "insensitive" } })) });
    if (query.minPrice !== undefined || query.maxPrice !== undefined) clauses.push({ price: { ...(query.minPrice === undefined ? {} : { gte: query.minPrice }), ...(query.maxPrice === undefined ? {} : { lte: query.maxPrice }) } });
    if (query.minBedrooms !== undefined || query.maxBedrooms !== undefined) clauses.push({ bedrooms: { ...(query.minBedrooms === undefined ? {} : { gte: query.minBedrooms }), ...(query.maxBedrooms === undefined ? {} : { lte: query.maxBedrooms }) } });
    if (query.bhk?.length) clauses.push({ OR: [...query.bhk.map((bhk) => ({ bhk })), ...query.bhk.map((bedrooms) => ({ bhk: null, bedrooms }))] });
    if (query.minBathrooms !== undefined) clauses.push({ bathrooms: { gte: query.minBathrooms } });
    if (query.minArea !== undefined || query.maxArea !== undefined) clauses.push({ area: { ...(query.minArea === undefined ? {} : { gte: query.minArea }), ...(query.maxArea === undefined ? {} : { lte: query.maxArea }) } });
    if (query.furnished) clauses.push({ furnished: query.furnished });
    if (query.constructionStatus) clauses.push({ constructionStatus: query.constructionStatus });
    for (const amenity of query.amenities ?? []) clauses.push({ amenities: { array_contains: [amenity] } });

    const orderBy: Prisma.PropertyOrderByWithRelationInput[] = (() => {
      switch (query.sort) {
        case "oldest": return [{ createdAt: "asc" }, { id: "asc" }];
        case "priceAsc": return [{ price: "asc" }, { id: "asc" }];
        case "priceDesc": return [{ price: "desc" }, { id: "desc" }];
        case "areaAsc": return [{ area: "asc" }, { id: "asc" }];
        case "areaDesc": return [{ area: "desc" }, { id: "desc" }];
        default: return [{ createdAt: "desc" }, { id: "desc" }];
      }
    })();
    const where: Prisma.PropertyWhereInput = { AND: clauses };
    const skip = (query.page - 1) * query.limit;
    const [data, total] = await Promise.all([
      this.prisma.property.findMany({ where, orderBy, skip, take: query.limit, ...(query.summary ? { select: searchPropertySelect } : {}) }),
      this.prisma.property.count({ where }),
    ]);
    const totalPages = Math.ceil(total / query.limit);
    return { data, pagination: { page: query.page, limit: query.limit, total, totalPages, hasNextPage: query.page < totalPages, hasPreviousPage: query.page > 1 } };
  }
  async get(id: string, user: AuthenticatedUser | null) {
    const property = await this.prisma.property.findUnique({ where: { id } });
    if (!property || !canViewProperty(property, user)) throw new AppError(404, "Property not found");
    return property;
  }
  create(body: CreateProperty, user: AuthenticatedUser) {
    return this.prisma.property.create({ data: {
      title: body.title, price: body.price, location: body.location, city: body.city, locality: body.locality,
      bedrooms: body.bedrooms, bathrooms: body.bathrooms, area: body.area, image: body.image, type: body.type,
      propertyType: body.propertyType, description: body.description ?? "", amenities: body.amenities ?? [], images: body.images ?? [],
      coordinates: body.coordinates ?? { lat: 0, lng: 0 }, constructionStatus: body.constructionStatus ?? "ready",
      floorPlan: body.floorPlan ?? null, virtualTour: body.virtualTour ?? null,
      sellerInfo: { id: user.id, name: user.name, email: user.email, phone: body.sellerInfo.phone, type: body.sellerInfo.type, company: body.sellerInfo.company },
      ...SERVER_LISTING_DEFAULTS, neighborhood: body.neighborhood as Prisma.InputJsonObject | undefined,
      facing: body.facing ?? null, furnished: body.furnished ?? null, parking: body.parking ?? null,
      floor: body.floor ?? null, totalFloors: body.totalFloors ?? null, age: body.age ?? null, bhk: body.bhk ?? null, sellerId: user.id,
    } });
  }
  async update(id: string, body: UpdateProperty, user: AuthenticatedUser) {
    const existing = await this.prisma.property.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, "Property not found");
    if (user.role !== "admin" && existing.sellerId !== user.id) throw new AppError(403, "Forbidden");
    return this.prisma.property.update({ where: { id }, data: { ...body, neighborhood: body.neighborhood as Prisma.InputJsonObject | undefined } });
  }
  async moderate(id: string, approvalStatus: "approved" | "rejected") {
    const existing = await this.prisma.property.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, "Property not found");
    if (existing.approvalStatus !== "pending") throw new AppError(409, "Only pending properties can be moderated");
    return this.prisma.property.update({ where: { id }, data: { approvalStatus } });
  }
  async remove(id: string, user: AuthenticatedUser) {
    const existing = await this.prisma.property.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, "Property not found");
    if (user.role !== "admin" && existing.sellerId !== user.id) throw new AppError(403, "Forbidden");
    await this.prisma.$transaction([
      this.prisma.review.deleteMany({ where: { propertyId: id } }), this.prisma.lead.deleteMany({ where: { propertyId: id } }),
      this.prisma.favorite.deleteMany({ where: { propertyId: id } }), this.prisma.comparison.deleteMany({ where: { propertyId: id } }),
      this.prisma.recentlyViewed.deleteMany({ where: { propertyId: id } }), this.prisma.property.delete({ where: { id } }),
    ]);
  }
  async recordView(id: string) {
    const property = await this.prisma.property.findUnique({ where: { id }, select: { approvalStatus: true } });
    if (!property || property.approvalStatus !== "approved") throw new AppError(404, "Property not found");
    await this.prisma.property.update({ where: { id }, data: { views: { increment: 1 } } });
  }
}
