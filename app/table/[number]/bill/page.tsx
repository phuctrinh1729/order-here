import { notFound } from "next/navigation";
import { timeVN } from "@/lib/bills";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import AutoRefresh from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  NEW: "Đang chờ",
  PREPARING: "Đang làm",
  DONE: "Đã xong",
};

export default async function BillPage({
  params,
  searchParams,
}: {
  params: { number: string };
  searchParams: { s?: string };
}) {
  const number = Number(params.number);
  if (!Number.isInteger(number)) notFound();

  const sid = searchParams.s ?? "";
  const session = sid
    ? await prisma.session.findUnique({
        where: { id: sid },
        include: {
          table: true,
          orders: {
            where: { status: { not: "PAID" } },
            include: { items: true },
            orderBy: { createdAt: "asc" },
          },
        },
      })
    : null;

  if (!session || session.table.number !== number) {
    return (
      <main className="mx-auto max-w-md p-4">
        <h1 className="text-xl font-bold">Không tìm thấy hóa đơn</h1>
        <p className="mt-2 text-gray-600">
          Vui lòng quét lại mã QR trên bàn để xem hóa đơn của bạn.
        </p>
      </main>
    );
  }

  const total = session.orders.reduce((s, o) => s + o.total, 0);

  return (
    <main className="mx-auto max-w-md p-4 pb-24">
      <AutoRefresh />

      <header className="mb-4">
        <h1 className="text-xl font-bold">Hóa đơn</h1>
        <p className="text-sm text-gray-500">Bàn {number}</p>
      </header>

      {session.orders.length === 0 ? (
        <p className="py-10 text-center text-gray-500">
          Chưa có món nào cần thanh toán trong phiên này.
        </p>
      ) : (
        <>
          {session.orders.map((o, idx) => (
            <section key={o.id} className="mb-5 rounded-lg border p-3">
              <div className="mb-2 flex justify-between text-sm text-gray-500">
                <span>
                  Đơn {idx + 1} · {STATUS_LABEL[o.status] ?? o.status}
                </span>
                <span>{timeVN(o.createdAt)}</span>
              </div>
              <ul className="space-y-1">
                {o.items.map((it) => (
                  <li key={it.id} className="flex justify-between text-sm">
                    <span>
                      {it.qty} × {it.name}
                    </span>
                    <span>{(it.qty * it.price).toLocaleString("vi-VN")} đ</span>
                  </li>
                ))}
              </ul>
              {o.note && (
                <p className="mt-2 text-xs italic text-gray-500">
                  Ghi chú: {o.note}
                </p>
              )}
              <p className="mt-2 border-t pt-2 text-right text-sm font-medium">
                Đơn này: {o.total.toLocaleString("vi-VN")} đ
              </p>
            </section>
          ))}

          <div className="flex justify-between border-t-2 pt-4 text-lg font-bold">
            <span>Tổng cộng</span>
            <span>{total.toLocaleString("vi-VN")} đ</span>
          </div>
          <p className="mt-3 text-sm text-gray-500">
            Vui lòng thanh toán tại quầy. Nhân viên sẽ xác nhận sau khi khách
            trả tiền.
          </p>
        </>
      )}

      <div className="fixed inset-x-0 bottom-0 border-t bg-white p-4">
        <div className="mx-auto max-w-md">
          <Link
            href={`/table/${number}?s=${sid}`}
            className="block rounded bg-gray-900 py-3 text-center font-semibold text-white"
          >
            Gọi thêm món
          </Link>
        </div>
      </div>
    </main>
  );
}
