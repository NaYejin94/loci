import type { NextAuthConfig } from "next-auth";

// Edge-safe Auth.js config shared with middleware. NO database/Node imports here —
// the real Credentials provider (which hits Prisma) is added in auth.ts (Node runtime).
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    // Middleware uses this to gate matched routes; false → redirect to signIn.
    authorized: ({ auth }) => !!auth?.user,
    jwt: ({ token, user }) => {
      if (user) {
        token.userId = (user as { id?: string }).id;
        token.role = (user as { role?: string }).role;
        token.cafeId = (user as { cafeId?: string }).cafeId;
      }
      return token;
    },
    session: ({ session, token }) => {
      if (session.user) {
        session.user.id = (token.userId as string) ?? "";
        session.user.role = (token.role as string) ?? ""; // absent role = unprivileged (fail closed)
        session.user.cafeId = (token.cafeId as string) ?? "";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
