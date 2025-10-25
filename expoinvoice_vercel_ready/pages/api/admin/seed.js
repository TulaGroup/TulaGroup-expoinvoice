import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!process.env.SEED_TOKEN || req.headers['x-seed-token'] !== process.env.SEED_TOKEN) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@expoinvoice.nl';
  const adminPass = process.env.ADMIN_PASSWORD || 'password123';
  const clientEmail = process.env.CLIENT_EMAIL || 'client@expoinvoice.nl';
  const clientPass = process.env.CLIENT_PASSWORD || 'password123';
  const hash1 = await bcrypt.hash(adminPass, 10);
  const hash2 = await bcrypt.hash(clientPass, 10);
  await prisma.user.upsert({ where: { email: adminEmail }, update: {}, create: { email: adminEmail, password: hash1, role: 'ADMIN', name: 'Admin User' } });
  await prisma.user.upsert({ where: { email: clientEmail }, update: {}, create: { email: clientEmail, password: hash2, role: 'CLIENT', name: 'Client User' } });
  res.json({ ok: true, adminEmail, clientEmail });
}
