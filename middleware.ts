import { NextRequest, NextResponse } from "next/server";
import { COOKIE, makeToken } from "@/lib/auth";

export const config = {
  matcher: [
    "/admin/:path*",
    "/kitchen/:path*",
    "/cashier/:path*",
    "/bills/:path*",
    "/api/menu/:path*",
    "/api/orders/:path*",
    "/api/cashier/:path*",
  ],
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Khách được phép: gửi đơn và xem menu
  const isPublic =
    (pathname.startsWith("/api/orders") && req.method === "POST") ||
    (pathname.startsWith("/api/menu") && req.method === "GET");
  if (isPublic) return NextResponse.next();

  const cookie = req.cookies.get(COOKIE)?.value;
  const expected = await makeToken();
  if (expected && cookie === expected) return NextResponse.next();

  // API trả về 401, trang thường chuyển sang màn hình đăng nhập
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(pathname)}`;
  return NextResponse.redirect(url);
}
