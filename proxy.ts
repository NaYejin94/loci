import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Next 16 renamed the `middleware` convention to `proxy`. This runs on the edge,
// built from the DB-free Auth.js config, and gates the operator/admin surfaces.
const { auth } = NextAuth(authConfig);

export default auth;

export const config = {
  matcher: [
    "/counter/:path*",
    "/dashboard/:path*",
    "/api/counter/:path*",
    "/api/dashboard/:path*",
  ],
};
