import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { sanitizeNext } from "@/modules/auth/domain/redirect";
import { createClient } from "@/shared/lib/supabase/server";

const OTP_TYPES: readonly EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

/** Acepta `code` (PKCE) y `token_hash` + `type` (plantillas de correo). */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = sanitizeNext(searchParams.get("next"));

  let success = false;
  try {
    const supabase = await createClient();
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      success = !error;
    } else if (tokenHash && type && OTP_TYPES.includes(type)) {
      const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
      success = !error;
    }
  } catch (e) {
    console.error("[auth] /auth/confirm", e);
  }

  // redirect() fuera del try: lanza una excepcion interna de Next.
  redirect(success ? next : "/entrar?error=enlace");
}
