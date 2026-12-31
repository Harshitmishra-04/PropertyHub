import type { PrismaClient } from "@prisma/client";
import type { AuthenticatedUser } from "../../types/auth";
export class FavoritesService {
  constructor(private readonly prisma: PrismaClient) {}
  list(user: AuthenticatedUser) { return this.prisma.favorite.findMany({ where: { userId: user.id } }); }
  add(user: AuthenticatedUser, propertyId: string) { return this.prisma.favorite.upsert({ where: { userId_propertyId: { userId: user.id, propertyId } }, update: {}, create: { userId: user.id, propertyId } }); }
  async remove(user: AuthenticatedUser, propertyId: string) { await this.prisma.favorite.delete({ where: { userId_propertyId: { userId: user.id, propertyId } } }); }
}
