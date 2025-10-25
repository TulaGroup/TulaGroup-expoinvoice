import { getToken } from "next-auth/jwt";
export async function getUserId(req) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return null;
  return { id: token.sub, role: token.role, email: token.email };
}
