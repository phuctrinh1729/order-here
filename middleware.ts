import { NextRequest, NextResponse } from "next/server";
import { COOKIE, verifySession, type Role } from "@/lib/auth";

const HOME: Record<Role, string> = {
  ADMIN: "/admin",
  KITCHEN: "/kitchen",
  CASHIER: "/cashier",
};

type Rule = { path: string; methods?: string[]; roles: Role[] };

// Khớp quy tắc đầu tiên. Không khớp quy tắc nào thì từ chối (mặc định đóng)
const RULES: Rule[] = [
  { path: "/admin", roles: ["ADMIN"] },
  { path: "/kitchen", roles: ["ADMIN", "KITCHEN"] },
  { path: "/cashier", roles: ["ADMIN", "CASHIER"] },
  { path: "/bills", roles: ["ADMIN", "CASHIER"] },
  { path: "/api/users", roles: ["ADMIN"] },
  { path: "/api/menu", methods: ["POST", "PATCH", "DELETE"], roles: ["ADMIN"] },
  {
    path: "/api/orders",
    methods: ["GET", "PATCH"],
    roles: ["ADMIN", "KITCHEN"],
  },
  { path: "/api/cashier", roles: ["ADMIN", "CASHIER"] },
];

function isPublic(pathname: string, method: string) {
  return (
    (pathname.startsWith("/api/orders") && method === "POST") ||
    (pathname.startsWith("/api/menu") && method === "GET")
  );
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/kitchen/:path*",
    "/cashier/:path*",
    "/bills/:path*",
    "/api/users/:path*",
    "/api/menu/:path*",
    "/api/orders/:path*",
    "/api/cashier/:path*",
  ],
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const method = req.method;
  if (isPublic(pathname, method)) return NextResponse.next();

  const isApi = pathname.startsWith("/api/");
  const token = req.cookies.get(COOKIE)?.value;
  const session = token ? await verifySession(token) : null;

  if (!session) {
    if (isApi)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  const rule = RULES.find(
    (r) =>
      pathname.startsWith(r.path) && (!r.methods || r.methods.includes(method)),
  );
  if (!rule || !rule.roles.includes(session.r)) {
    if (isApi)
      return NextResponse.json(
        { error: "Không có quyền thực hiện" },
        { status: 403 },
      );
    return NextResponse.redirect(new URL(HOME[session.r], req.url));
  }

  return NextResponse.next();
}
