import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { ROLES, USERNAME_RE, type Role } from "@/lib/auth";

const SAFE_FIELDS = {
  id: true,
  username: true,
  role: true,
  active: true,
  createdAt: true,
};

export async function GET() {
  const users = await prisma.user.findMany({
    select: SAFE_FIELDS,
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body)
    return NextResponse.json(
      { error: "Dữ liệu không hợp lệ" },
      { status: 400 },
    );

  const username = String(body.username ?? "")
    .trim()
    .toLowerCase();
  const password = String(body.password ?? "");
  const role = String(body.role ?? "") as Role;

  if (!USERNAME_RE.test(username)) {
    return NextResponse.json(
      {
        error:
          "Tên đăng nhập 3-32 ký tự, chỉ gồm chữ thường, số, dấu chấm, gạch dưới, gạch ngang",
      },
      { status: 400 },
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Mật khẩu tối thiểu 8 ký tự" },
      { status: 400 },
    );
  }
  if (!ROLES.includes(role)) {
    return NextResponse.json(
      { error: "Vai trò không hợp lệ" },
      { status: 400 },
    );
  }

  try {
    const user = await prisma.user.create({
      data: { username, role, passwordHash: await hashPassword(password) },
      select: SAFE_FIELDS,
    });
    return NextResponse.json(user, { status: 201 });
  } catch (e: any) {
    if (e?.code === "P2002") {
      return NextResponse.json(
        { error: "Tên đăng nhập đã tồn tại" },
        { status: 409 },
      );
    }
    throw e;
  }
}
