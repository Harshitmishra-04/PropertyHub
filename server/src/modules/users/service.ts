import type { PrismaClient } from "@prisma/client";

export class UsersService {
  constructor(private readonly prisma: PrismaClient) {}
  list() {
    return this.prisma.user.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, email: true, name: true, role: true, provider: true, createdAt: true } });
  }
}
