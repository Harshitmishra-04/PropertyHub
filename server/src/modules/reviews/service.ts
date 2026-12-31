import type { PrismaClient } from "@prisma/client";
import type { z } from "zod";
import type { AuthenticatedUser } from "../../types/auth";
import type { reviewCreateSchema } from "./validation";
import { AppError } from "../../utils/appError";
import { canViewProperty } from "../../security";

export class ReviewsService {
  constructor(private readonly prisma: PrismaClient) {}
  async list(propertyId: string, user: AuthenticatedUser | null) {
    const property = await this.prisma.property.findUnique({ where: { id: propertyId } });
    if (!property || !canViewProperty(property, user)) throw new AppError(404, "Property not found");
    const reviews = await this.prisma.review.findMany({ where: { propertyId }, orderBy: { date: "desc" }, include: { user: { select: { name: true } } } });
    const votes = user ? await this.prisma.reviewHelpfulVote.findMany({ where: { userId: user.id, reviewId: { in: reviews.map((r) => r.id) } }, select: { reviewId: true } }) : [];
    const voted = new Set(votes.map((v) => v.reviewId));
    return reviews.map(({ user: author, ...review }) => ({ ...review, userName: author?.name ?? "Former member", hasVotedHelpful: voted.has(review.id) }));
  }
  async create(propertyId: string, body: z.infer<typeof reviewCreateSchema>, user: AuthenticatedUser) {
    const property = await this.prisma.property.findUnique({ where: { id: propertyId }, select: { approvalStatus: true } });
    if (!property || property.approvalStatus !== "approved") throw new AppError(404, "Property not found");
    try {
      const review = await this.prisma.review.create({ data: { propertyId, userId: user.id, rating: body.rating, comment: body.comment }, include: { user: { select: { name: true } } } });
      return { ...review, userName: review.user?.name ?? user.name, hasVotedHelpful: false };
    } catch (error) {
      if (isUniqueConflict(error)) throw new AppError(409, "You have already reviewed this property");
      throw error;
    }
  }
  async markHelpful(reviewId: string, user: AuthenticatedUser) {
    if (!(await this.prisma.review.findUnique({ where: { id: reviewId }, select: { id: true } }))) throw new AppError(404, "Review not found");
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.reviewHelpfulVote.create({ data: { reviewId, userId: user.id } });
        const review = await tx.review.update({ where: { id: reviewId }, data: { helpful: { increment: 1 } }, include: { user: { select: { name: true } } } });
        return { ...review, userName: review.user?.name ?? "Former member", hasVotedHelpful: true };
      });
    } catch (error) {
      if (isUniqueConflict(error)) throw new AppError(409, "You already marked this review helpful");
      throw error;
    }
  }
}
function isUniqueConflict(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}
