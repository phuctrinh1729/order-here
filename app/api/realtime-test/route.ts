import { NextResponse } from "next/server";
import Pusher from "pusher";

export const dynamic = "force-dynamic";

// Route tạm để kiểm tra cấu hình Pusher trên Vercel. Xóa sau khi test xong.
export async function GET() {
  const info = {
    hasAppId: !!process.env.PUSHER_APP_ID,
    hasSecret: !!process.env.PUSHER_SECRET,
    hasKey: !!process.env.NEXT_PUBLIC_PUSHER_KEY,
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER ?? null,
  };

  if (!info.hasAppId || !info.hasSecret || !info.hasKey) {
    return NextResponse.json(
      { ...info, result: "THIẾU BIẾN MÔI TRƯỜNG" },
      { status: 500 },
    );
  }

  const p = new Pusher({
    appId: process.env.PUSHER_APP_ID!,
    key: process.env.NEXT_PUBLIC_PUSHER_KEY!,
    secret: process.env.PUSHER_SECRET!,
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    useTLS: true,
  });

  try {
    const r = await p.trigger("restaurant", "test", { ok: true });
    return NextResponse.json({
      ...info,
      result: "GỬI THÀNH CÔNG",
      status: r.status,
    });
  } catch (e: any) {
    return NextResponse.json(
      {
        ...info,
        result: "LỖI",
        status: e.status ?? null,
        body: e.body ?? e.message,
      },
      { status: 500 },
    );
  }
}
