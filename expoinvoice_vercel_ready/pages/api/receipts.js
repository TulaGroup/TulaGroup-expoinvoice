import { PrismaClient } from "@prisma/client";
import { getUserId } from "../../lib/sessionUser";
import { put } from "@vercel/blob";
const prisma = new PrismaClient();
export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  const user = await getUserId(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  if (req.method === "GET") {
    const list = await prisma.receipt.findMany({ where: { userId: Number(user.id) }, orderBy: { id: 'desc' } });
    return res.json(list);
  }
  if (req.method === "POST") {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', async () => {
      const buffer = Buffer.concat(chunks);
      const str = buffer.toString('binary');
      const match = /filename="([^"]+)"/i.exec(str);
      const filename = match ? match[1] : 'upload.bin';
      const start = str.indexOf('\r\n\r\n') + 4;
      const end = str.lastIndexOf('\r\n------');
      const fileBuffer = buffer.slice(start, end);

      const blob = await put(`receipts/${Date.now()}-${filename}`, fileBuffer, {
        access: "public",
        token: process.env.BLOB_READ_WRITE_TOKEN,
        contentType: "application/octet-stream"
      });

      const rec = await prisma.receipt.create({ data: { userId: Number(user.id), filename, blobUrl: blob.url } });
      res.json(rec);
    });
    return;
  }
  res.status(405).end();
}
