import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@loci/db";
import { verifyPassword } from "@/lib/auth/password";
import { authConfig } from "@/auth.config";

// Full Auth.js instance (Node runtime) — adds the DB-backed Credentials provider.
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async (creds) => {
        const email = String(creds?.email ?? "").toLowerCase().trim();
        const password = String(creds?.password ?? "");
        if (!email || !password) return null;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !verifyPassword(password, user.passwordHash)) return null;
        return {
          id: user.id,
          email: user.email,
          name: user.name ?? null,
          role: user.role,
          cafeId: user.cafeId,
        };
      },
    }),
  ],
});
