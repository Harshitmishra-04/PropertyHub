import type { PrismaClient } from "@prisma/client";
import type { AuthenticatedUser } from "../../types/auth";
import { AppError } from "../../utils/appError";
import { canViewProperty } from "../../security";
export class RecentViewsService {
  constructor(private readonly prisma: PrismaClient) {}
  list(user: AuthenticatedUser) { return this.prisma.recentlyViewed.findMany({ where: { userId: user.id }, orderBy: { viewedAt: "desc" }, take: 10, select: { propertyId: true } }); }
  async add(user: AuthenticatedUser, propertyId: string) {
    const property = await this.prisma.property.findUnique({ where: { id: propertyId } });
    if (!property || !canViewProperty(property, user)) throw new AppError(404, "Property not found");
    const viewed = await this.prisma.recentlyViewed.upsert({ where: { userId_propertyId: { userId: user.id, propertyId } }, create: { userId: user.id, propertyId }, update: { viewedAt: new Date() } });
    const excess = await this.prisma.recentlyViewed.findMany({ where: { userId: user.id }, orderBy: { viewedAt: "desc" }, skip: 10, select: { id: true } });
    if (excess.length) await this.prisma.recentlyViewed.deleteMany({ where: { id: { in: excess.map((row) => row.id) } } });
    return viewed;
  }
}
