import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  let cacheHeaders: Record<string, string> = {}
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        cacheHeaders = headers
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v))
      },
    },
  })
  const { data } = await supabase.auth.getClaims() // verified, unlike getSession()
  const { pathname } = request.nextUrl
  const redirectTo = !data?.claims && pathname !== "/login" && !pathname.startsWith("/b/") ? "/login" : data?.claims && pathname === "/login" ? "/batches" : null
  if (!redirectTo) return response

  const redirect = NextResponse.redirect(new URL(redirectTo, request.url))
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c))
  Object.entries(cacheHeaders).forEach(([k, v]) => redirect.headers.set(k, v))
  return redirect
}

export const config = { matcher: ["/((?!_next/static|_next/image|_vercel|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"] }
