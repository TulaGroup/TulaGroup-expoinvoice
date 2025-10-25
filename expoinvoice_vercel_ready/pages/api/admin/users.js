import { PrismaClient } from "@prisma/client";
import { getToken } from "next-auth/jwt";
const prisma = new PrismaClient();

export default async function handler(req, res) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token || token.role !== 'ADMIN') return res.status(403).json({ error: "Forbidden" });
  const users = await prisma.user.findMany({ select: { id: true, email: true, role: true } });
  res.json(users);
}
