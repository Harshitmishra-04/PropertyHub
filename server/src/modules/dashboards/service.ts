import type { Prisma, PrismaClient } from "@prisma/client";
import type { AuthenticatedUser } from "../../types/auth";
import { AppError } from "../../utils/appError";
import type { z } from "zod";
import type { adminDashboardQuerySchema, sellerDashboardQuerySchema } from "./validation";

type SellerQuery = z.infer<typeof sellerDashboardQuerySchema>;
type AdminQuery = z.infer<typeof adminDashboardQuerySchema>;
const statuses = ["pending", "approved", "rejected"] as const;
const dashboardPropertySelect = {
  id: true, sellerId: true, title: true, price: true, location: true, city: true, locality: true,
  bedrooms: true, bathrooms: true, area: true, image: true, images: true, type: true, propertyType: true,
  description: true, amenities: true, coordinates: true, approvalStatus: true, constructionStatus: true,
  featured: true, views: true, enquiries: true, createdAt: true, updatedAt: true, sellerInfo: true,
} satisfies Prisma.PropertySelect;

function countByStatus(rows: Array<{ approvalStatus: string; _count: { _all: number } }>, total: number) {
  const known = Object.fromEntries(statuses.map((status) => [status, rows.find((row) => row.approvalStatus === status)?._count._all ?? 0])) as Record<(typeof statuses)[number], number>;
  return { ...known, other: Math.max(0, total - Object.values(known).reduce((sum, count) => sum + count, 0)) };
}
function countLeadsByStatus(rows: Array<{ status: string; _count: { _all: number } }>) {
  return Object.fromEntries(["new", "contacted", "interested", "not-interested", "closed"].map((status) => [status, rows.find((row) => row.status === status)?._count._all ?? 0])) as Record<string, number>;
}
const pagination = (page: number, limit: number, total: number) => ({ page, limit, total, totalPages: Math.ceil(total / limit), hasNextPage: page * limit < total, hasPreviousPage: page > 1 });

export class DashboardsService {
  constructor(private readonly prisma: PrismaClient) {}

  async seller(user: AuthenticatedUser, query: SellerQuery) {
    if (user.role !== "seller" && user.role !== "user") throw new AppError(403, "Forbidden");
    const where = { sellerId: user.id };
    const skip = (query.page - 1) * query.limit;
    const [statusRows, metrics, leadRows, listings, total] = await Promise.all([
      this.prisma.property.groupBy({ by: ["approvalStatus"], where, _count: { _all: true } }),
      this.prisma.property.aggregate({ where, _sum: { views: true, enquiries: true } }),
      this.prisma.lead.groupBy({ by: ["status"], where: { property: { sellerId: user.id } }, _count: { _all: true } }),
      this.prisma.property.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip, take: query.limit, select: dashboardPropertySelect }),
      this.prisma.property.count({ where }),
    ]);
    return {
      summary: {
        listingsByStatus: countByStatus(statusRows, total), totalListings: total,
        totalViews: metrics._sum.views ?? 0, totalEnquiries: metrics._sum.enquiries ?? 0,
        leadsByStatus: countLeadsByStatus(leadRows), totalLeads: leadRows.reduce((sum, row) => sum + row._count._all, 0),
      },
      listings: { data: listings, pagination: pagination(query.page, query.limit, total) },
    };
  }

  async admin(user: AuthenticatedUser, query: AdminQuery) {
    if (user.role !== "admin") throw new AppError(403, "Forbidden");
    const allWhere: Prisma.PropertyWhereInput = query.approvalStatus ? { approvalStatus: query.approvalStatus } : {};
    const pendingWhere: Prisma.PropertyWhereInput = { approvalStatus: "pending" };
    const [statusRows, totalListings, properties, propertyTotal, pending, pendingTotal] = await Promise.all([
      this.prisma.property.groupBy({ by: ["approvalStatus"], _count: { _all: true } }),
      this.prisma.property.count(),
      this.prisma.property.findMany({ where: allWhere, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (query.page - 1) * query.limit, take: query.limit, select: dashboardPropertySelect }),
      this.prisma.property.count({ where: allWhere }),
      this.prisma.property.findMany({ where: pendingWhere, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (query.pendingPage - 1) * query.limit, take: query.limit, select: dashboardPropertySelect }),
      this.prisma.property.count({ where: pendingWhere }),
    ]);
    const listingsByStatus = countByStatus(statusRows, totalListings);
    return {
      summary: { listingsByStatus, totalListings },
      listings: { data: properties, pagination: pagination(query.page, query.limit, propertyTotal) },
      pending: { data: pending, pagination: pagination(query.pendingPage, query.limit, pendingTotal) },
    };
  }

  async adminAnalytics(user: AuthenticatedUser) {
    if (user.role !== "admin") throw new AppError(403, "Forbidden");
    const [statusRows, totalProperties, metrics, totalLeads, propertyTypes, topLocations, pricesByType] = await Promise.all([
      this.prisma.property.groupBy({ by: ["approvalStatus"], _count: { _all: true } }),
      this.prisma.property.count(),
      this.prisma.property.aggregate({ _sum: { views: true, enquiries: true } }),
      this.prisma.lead.count(),
      this.prisma.property.groupBy({ by: ["propertyType"], _count: { _all: true } }),
      this.prisma.property.groupBy({ by: ["city"], _count: { _all: true }, orderBy: { _count: { city: "desc" } }, take: 5 }),
      this.prisma.property.groupBy({ by: ["type"], _count: { _all: true }, _avg: { price: true } }),
    ]);
    const listingsByStatus = countByStatus(statusRows, totalProperties);
    return {
      summary: {
        totalProperties, approvedProperties: listingsByStatus.approved, pendingProperties: listingsByStatus.pending,
        rejectedProperties: listingsByStatus.rejected, totalViews: metrics._sum.views ?? 0,
        totalEnquiries: metrics._sum.enquiries ?? 0, totalLeads,
      },
      propertyTypes: propertyTypes.map((row) => ({ type: row.propertyType, count: row._count._all })),
      topLocations: topLocations.map((row) => ({ location: row.city, count: row._count._all })),
      pricesByType: pricesByType.map((row) => ({ type: row.type, count: row._count._all, averagePrice: row._avg.price ?? 0 })),
    };
  }
}
