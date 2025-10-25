import { PrismaClient } from "@prisma/client";
import { getUserId } from "../../lib/sessionUser";
import haversine from "haversine-distance";
const prisma = new PrismaClient();

export default async function handler(req, res) {
  const user = await getUserId(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  if (req.method === "GET") {
    const list = await prisma.trip.findMany({ where: { userId: Number(user.id) }, orderBy: { id: 'desc' } });
    return res.json(list);
  }
  if (req.method === "POST") {
    const { startLat, startLng, endLat, endLng, note } = req.body;
    const dist = haversine({ lat: startLat, lon: startLng }, { lat: endLat, lon: endLng }) / 1000.0;
    const trip = await prisma.trip.create({ data: { userId: Number(user.id), startLat, startLng, endLat, endLng, distanceKm: dist, note } });
    return res.json(trip);
  }
  res.status(405).end();
}
