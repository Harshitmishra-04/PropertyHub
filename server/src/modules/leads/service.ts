import type { Prisma, PrismaClient } from "@prisma/client";
import type { z } from "zod";
import type { leadCreateSchema, leadUpdateSchema } from "./validation";
import type { AuthenticatedUser } from "../../types/auth";
import { AppError } from "../../utils/appError";
import { canAccessLead, deriveLeadSeller } from "../../security";

type CreateLead = z.infer<typeof leadCreateSchema>;
type UpdateLead = z.infer<typeof leadUpdateSchema>;
export class LeadsService {
  constructor(private readonly prisma: PrismaClient) {}
  async create(body: CreateLead) {
    const property = await this.prisma.property.findUnique({ where: { id: body.propertyId }, include: { seller: { select: { name: true } } } });
    if (!property || property.approvalStatus !== "approved") throw new AppError(404, "Property not found");
    const seller = deriveLeadSeller({ sellerId: property.sellerId, sellerName: property.seller?.name ?? null });
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.lead.create({ data: { propertyId: body.propertyId, sellerId: seller.sellerId, sellerName: seller.sellerName, buyerName: body.buyerName, buyerEmail: body.buyerEmail, buyerPhone: body.buyerPhone, message: body.message ?? null }, include: { property: { select: { title: true } } } });
      await tx.property.update({ where: { id: property.id }, data: { enquiries: { increment: 1 } } });
      const { property: p, ...lead } = created; return { ...lead, propertyTitle: p.title };
    });
  }
  async list(user: AuthenticatedUser) {
    if (user.role !== "seller" && user.role !== "user" && user.role !== "admin") throw new AppError(403, "Forbidden");
    const where: Prisma.LeadWhereInput = user.role === "admin" ? {} : { property: { sellerId: user.id } };
    const rows = await this.prisma.lead.findMany({ where, orderBy: { createdAt: "desc" }, include: { property: { select: { title: true } } } });
    return rows.map(({ property, ...lead }) => ({ ...lead, propertyTitle: property.title }));
  }
  async update(id: string, body: UpdateLead, user: AuthenticatedUser) {
    const existing = await this.prisma.lead.findUnique({ where: { id }, include: { property: { select: { sellerId: true } } } });
    if (!existing) throw new AppError(404, "Lead not found");
    if (!canAccessLead({ propertySellerId: existing.property.sellerId }, user)) throw new AppError(403, "Forbidden");
    const updated = await this.prisma.lead.update({ where: { id }, data: { status: body.status ?? existing.status, notes: body.notes === undefined ? existing.notes : body.notes }, include: { property: { select: { title: true } } } });
    const { property, ...lead } = updated; return { ...lead, propertyTitle: property.title };
  }
  async remove(id: string, user: AuthenticatedUser) {
    const existing = await this.prisma.lead.findUnique({ where: { id }, include: { property: { select: { sellerId: true } } } });
    if (!existing) throw new AppError(404, "Lead not found");
    if (!canAccessLead({ propertySellerId: existing.property.sellerId }, user)) throw new AppError(403, "Forbidden");
    await this.prisma.lead.delete({ where: { id } });
  }
}
