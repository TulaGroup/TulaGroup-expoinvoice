import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();

export default NextAuth({
  providers: [Credentials({
    name: "Credentials",
    credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
    async authorize(credentials) {
      const user = await prisma.user.findUnique({ where: { email: credentials.email } });
      if (!user) return null;
      const valid = await bcrypt.compare(credentials.password, user.password);
      if (!valid) return null;
      return { id: user.id, email: user.email, role: user.role, name: user.name || user.email };
    }
  })],
  session: { strategy: "jwt" },
  callbacks: { async jwt({ token, user }) { if (user) token.role = user.role; return token; },
               async session({ session, token }) { session.user.role = token.role; return session; } },
  secret: process.env.NEXTAUTH_SECRET
});
