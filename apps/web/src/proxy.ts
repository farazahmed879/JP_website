import { type NextRequest, NextResponse } from "next/server";

/**
 * Admin pages: send visitors without a session cookie to the login page before anything renders.
 * This is only a convenience gate; the API checks the token on every request.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = request.cookies.has("__Host-jp_rt") || request.cookies.has("jp_rt");
  if (!signedIn && pathname !== "/admin/login") {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", pathname + search);
    return withNoIndex(NextResponse.redirect(url));
  }
  return withNoIndex(NextResponse.next());
}

const withNoIndex = (res: NextResponse) => {
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
};

export const config = { matcher: ["/admin", "/admin/:path*"] };
