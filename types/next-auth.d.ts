import type { DefaultSession } from "next-auth";

// Carry our owner/staff fields through the User, Session, and JWT types.
declare module "next-auth" {
  interface User {
    role?: string;
    cafeId?: string;
  }
  interface Session {
    user: { id: string; role: string; cafeId: string } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    role?: string;
    cafeId?: string;
  }
}
