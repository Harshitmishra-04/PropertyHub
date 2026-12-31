import type { PrismaClient } from "@prisma/client";
import type { AuthenticatedUser } from "../../types/auth";
export class ComparisonsService {
  constructor(private readonly prisma: PrismaClient) {}
  list(user: AuthenticatedUser) { return this.prisma.comparison.findMany({ where: { userId: user.id } }); }
  add(user: AuthenticatedUser, propertyId: string) { return this.prisma.comparison.upsert({ where: { userId_propertyId: { userId: user.id, propertyId } }, update: {}, create: { userId: user.id, propertyId } }); }
  async remove(user: AuthenticatedUser, propertyId: string) { await this.prisma.comparison.delete({ where: { userId_propertyId: { userId: user.id, propertyId } } }); }
  async clear(user: AuthenticatedUser) { await this.prisma.comparison.deleteMany({ where: { userId: user.id } }); }
}
