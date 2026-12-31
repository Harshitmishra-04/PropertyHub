import type { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { AppError } from "../../utils/appError";

export class AuthService {
  constructor(private readonly prisma: PrismaClient, private readonly secret: string) {}

  private token(user: { id: string; email: string; name: string; role: string }): string {
    return jwt.sign({ sub: user.id, email: user.email, name: user.name, role: user.role }, this.secret, { expiresIn: "7d" });
  }

  async signUp(data: { name: string; email: string; password: string }) {
    if (await this.prisma.user.findUnique({ where: { email: data.email } })) throw new AppError(400, "User with this email already exists");
    const { password, ...profile } = data;
    const user = await this.prisma.user.create({ data: { ...profile, passwordHash: await bcrypt.hash(password, 10), role: "user" } });
    return { token: this.token(user), user: { id: user.id, email: user.email, name: user.name, role: user.role } };
  }

  async login(data: { email: string; password: string }) {
    const user = await this.prisma.user.findUnique({ where: { email: data.email } });
    if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) throw new AppError(400, "Invalid email or password");
    return { token: this.token(user), user: { id: user.id, email: user.email, name: user.name, role: user.role } };
  }
}
