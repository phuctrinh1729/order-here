import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { COOKIE, signSession, type Role } from "@/lib/auth";

export async function POST(req: Request) {
  const { user, password } = await req.json().catch(() => ({}));
  const username = String(user ?? "")
    .trim()
    .toLowerCase();
  const account = username
    ? await prisma.user.findUnique({ where: { username } })
    : null;

  const valid =
    !!account &&
    account.active &&
    (await verifyPassword(String(password ?? ""), account.passwordHash));

  if (!account || !valid) {
    return NextResponse.json(
      { error: "Sai tài khoản hoặc mật khẩu" },
      { status: 401 },
    );
  }

  const token = await signSession({
    id: account.id,
    u: account.username,
    r: account.role as Role,
  });

  const res = NextResponse.json({ ok: true, role: account.role });
  res.cookies.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 3600,
  });
  return res;
}
