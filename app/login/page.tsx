import { signIn } from "@/auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";

async function login(formData: FormData) {
  "use server";
  try {
    await signIn("credentials", {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      redirectTo: "/dashboard",
    });
  } catch (e) {
    if (e instanceof AuthError) redirect("/login?error=1");
    throw e; // re-throw the NEXT_REDIRECT thrown by a successful sign-in
  }
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main style={{ maxWidth: 320, margin: "12vh auto", fontFamily: "system-ui", padding: 16 }}>
      <h1 style={{ fontSize: 20, marginBottom: 16 }}>Staff sign in</h1>
      {error && (
        <p style={{ color: "crimson", fontSize: 14, marginBottom: 8 }}>Invalid email or password.</p>
      )}
      <form action={login} style={{ display: "grid", gap: 8 }}>
        <input name="email" type="email" placeholder="Email" required style={{ padding: 8 }} />
        <input name="password" type="password" placeholder="Password" required style={{ padding: 8 }} />
        <button type="submit" style={{ padding: 8 }}>Sign in</button>
      </form>
    </main>
  );
}
