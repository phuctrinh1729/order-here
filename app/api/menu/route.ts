import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateMenu } from "@/lib/validate";
import { notify } from "@/lib/realtime";

export async function GET() {
  const items = await prisma.menuItem.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body)
    return NextResponse.json(
      { error: "Dữ liệu không hợp lệ" },
      { status: 400 },
    );

  const parsed = validateMenu(body, false);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const d = parsed.data;
  const item = await prisma.menuItem.create({
    data: {
      name: d.name!,
      price: d.price!,
      category: d.category!,
      available: d.available ?? true,
    },
  });
  await notify("menu.changed");
  return NextResponse.json(item, { status: 201 });
}
