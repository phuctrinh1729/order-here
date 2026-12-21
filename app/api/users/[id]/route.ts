import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { COOKIE, ROLES, verifySession, type Role } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const token = req.cookies.get(COOKIE)?.value;
  const me = token ? await verifySession(token) : null;

  const body = await req.json().catch(() => null);
  if (!body)
    return NextResponse.json(
      { error: "Dữ liệu không hợp lệ" },
      { status: 400 },
    );

  const isSelf = me?.id === params.id;
  if (
    isSelf &&
    (body.active === false || (body.role && body.role !== "ADMIN"))
  ) {
    return NextResponse.json(
      { error: "Không thể tự khóa hoặc hạ quyền tài khoản của chính mình" },
      { status: 400 },
    );
  }

  const data: { role?: Role; active?: boolean; passwordHash?: string } = {};
  if (body.role !== undefined) {
    if (!ROLES.includes(body.role)) {
      return NextResponse.json(
        { error: "Vai trò không hợp lệ" },
        { status: 400 },
      );
    }
    data.role = body.role;
  }
  if (body.active !== undefined) data.active = Boolean(body.active);
  if (body.password !== undefined) {
    const pw = String(body.password);
    if (pw.length < 8) {
      return NextResponse.json(
        { error: "Mật khẩu tối thiểu 8 ký tự" },
        { status: 400 },
      );
    }
    data.passwordHash = await hashPassword(pw);
  }

  try {
    const user = await prisma.user.update({
      where: { id: params.id },
      data,
      select: {
        id: true,
        username: true,
        role: true,
        active: true,
        createdAt: true,
      },
    });
    return NextResponse.json(user);
  } catch {
    return NextResponse.json(
      { error: "Không tìm thấy tài khoản" },
      { status: 404 },
    );
  }
}
