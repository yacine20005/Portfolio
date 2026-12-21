import { NextRequest, NextResponse } from "next/server"

const WHOAMI_HOSTS = new Set([
  "whoami.yacine-hamadouche.me",
  "whoami.yacine-hamadouche.tech",
  "whoami.localhost",
])

export function proxy(request: NextRequest) {
  const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host") || ""
  const host = rawHost.toLowerCase().split(",")[0].trim().split(":")[0]
  const { pathname } = request.nextUrl

  if (
    process.env.NODE_ENV !== "development" &&
    (WHOAMI_HOSTS.has(host) || pathname === "/whoami" || pathname.startsWith("/whoami/"))
  ) {
    return new NextResponse(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    })
  }

  if (!WHOAMI_HOSTS.has(host)) {
    return NextResponse.next()
  }

  // Let Next.js internals, API routes, already-prefixed paths, and static files pass through.
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/ingest") ||
    pathname.startsWith("/whoami") ||
    /\.[^/]+$/.test(pathname)
  ) {
    return NextResponse.next()
  }

  const url = request.nextUrl.clone()
  url.pathname = pathname === "/" ? "/whoami" : `/whoami${pathname}`
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|ingest|favicon.ico|favicon.png|apple-touch-icon.png|manifest.json|robots.txt|sitemap.xml).*)",
  ],
}
