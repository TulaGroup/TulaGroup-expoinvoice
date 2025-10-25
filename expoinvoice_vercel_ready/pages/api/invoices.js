import { PrismaClient } from "@prisma/client";
import { getUserId } from "../../lib/sessionUser";
import nodemailer from "nodemailer";
import createMollieClient from "@mollie/api-client";

const prisma = new PrismaClient();

async function sendEmail(to, subject, html) {
  if (!process.env.SMTP_HOST) return;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
  });
  await transporter.sendMail({ from: process.env.SMTP_FROM || 'no-reply@expoinvoice.nl', to, subject, html });
}

export default async function handler(req, res) {
  const user = await getUserId(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  if (req.method === "GET") {
    const list = await prisma.invoice.findMany({ where: { userId: Number(user.id) }, orderBy: { id: 'desc' } });
    return res.json(list);
  }
  if (req.method === "POST") {
    const { customer, email, items } = req.body;
    const total = (items || []).reduce((s, x)=> s + (x.qty * x.price), 0);
    const count = await prisma.invoice.count({ where: { userId: Number(user.id) } });
    const number = `INV-${String(count + 1).padStart(4,'0')}`;

    let mollieUrl = null;
    if (process.env.MOLLIE_API_KEY) {
      try {
        const mollie = createMollieClient({ apiKey: process.env.MOLLIE_API_KEY });
        const payment = await mollie.payments.create({
          amount: { currency: "EUR", value: total.toFixed(2) },
          description: `Invoice ${number}`,
          redirectUrl: process.env.MOLLIE_REDIRECT_URL || (process.env.NEXTAUTH_URL || "http://localhost:3000") + "/portal",
        });
        mollieUrl = payment.getCheckoutUrl();
      } catch (e) {
        console.error('Mollie error', e.message);
      }
    }

    const inv = await prisma.invoice.create({
      data: { userId: Number(user.id), number, customer, email, items, total, status: 'SENT', mollieUrl }
    });

    await sendEmail(email, `Invoice ${number}`, `<p>Dear ${customer},</p><p>Please pay €${total.toFixed(2)}.</p>${mollieUrl ? `<p><a href="${mollieUrl}">Pay via Mollie</a></p>` : ''}`);
    return res.json(inv);
  }
  res.status(405).end();
}
