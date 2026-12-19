import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { METHOD_LABEL, dayRange, todayVN, timeVN, vnd } from "@/lib/bills";
import AutoRefresh from "@/components/AutoRefresh";
export const dynamic = "force-dynamic";

export default async function BillsPage({
  searchParams,
}: {
  searchParams: { date?: string; status?: string };
}) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.date ?? "")
    ? searchParams.date!
    : todayVN();
  const status = ["all", "unpaid", "paid"].includes(searchParams.status ?? "")
    ? searchParams.status!
    : "all";
  const { start, end } = dayRange(date);

  const sessions = await prisma.session.findMany({
    where: { createdAt: { gte: start, lt: end } },
    include: {
      table: true,
      orders: { include: { items: true }, orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "asc" },
  });

  const rows = sessions
    .filter((s) => s.orders.length > 0)
    .map((s) => {
      const total = s.orders.reduce((sum, o) => sum + o.total, 0);
      const paid = s.orders.every((o) => o.status === "PAID");
      const pay = s.payments[0];
      return {
        id: s.id,
        table: s.table.number,
        createdAt: s.createdAt,
        total,
        paid,
        method: pay?.method ?? null,
        paidAt: pay?.createdAt ?? null,
        orders: s.orders,
      };
    });

  type Row = (typeof rows)[number];
  const sum = (xs: Row[]) => xs.reduce((s, r) => s + r.total, 0);

  const paidRows = rows.filter((r) => r.paid);
  const unpaidRows = rows.filter((r) => !r.paid);
  const byMethod = ["CASH", "TRANSFER", "CARD"].map((m) => ({
    m,
    amount: sum(paidRows.filter((r) => r.method === m)),
  }));
  const unknownPaid = sum(paidRows.filter((r) => !r.method));

  // Lọc theo trạng thái, rồi gom theo bàn
  const shown = rows.filter(
    (r) => status === "all" || (status === "paid") === r.paid,
  );
  const groups = new Map<number, Row[]>();
  for (const r of shown)
    groups.set(r.table, [...(groups.get(r.table) ?? []), r]);
  const tables = [...groups.entries()].sort((a, b) => a[0] - b[0]);

  return (
    <main className="mx-auto max-w-4xl p-4">
      <AutoRefresh />
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Hóa đơn</h1>
        <Link href="/cashier" className="text-sm text-orange-600 underline">
          Về trang thu ngân
        </Link>
      </div>

      <form method="GET" className="mb-6 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          Ngày
          <input
            type="date"
            name="date"
            defaultValue={date}
            className="mt-1 block rounded border px-2 py-1"
          />
        </label>
        <label className="text-sm">
          Trạng thái
          <select
            name="status"
            defaultValue={status}
            className="mt-1 block rounded border px-2 py-1"
          >
            <option value="all">Tất cả</option>
            <option value="unpaid">Chưa thanh toán</option>
            <option value="paid">Đã thanh toán</option>
          </select>
        </label>
        <button
          type="submit"
          className="rounded bg-gray-900 px-4 py-2 text-white"
        >
          Lọc
        </button>
      </form>

      <section className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Số phiên" value={String(rows.length)} />
        <Stat label="Tổng doanh thu" value={vnd(sum(rows))} />
        <Stat label="Đã thu" value={vnd(sum(paidRows))} tone="green" />
        <Stat label="Chưa thu" value={vnd(sum(unpaidRows))} tone="red" />
      </section>

      <section className="mb-8 rounded-lg border p-4">
        <h2 className="mb-2 font-semibold">Đã thu theo phương thức</h2>
        <ul className="space-y-1 text-sm">
          {byMethod.map((x) => (
            <li key={x.m} className="flex justify-between">
              <span>{METHOD_LABEL[x.m]}</span>
              <span>{vnd(x.amount)}</span>
            </li>
          ))}
          {unknownPaid > 0 && (
            <li className="flex justify-between text-gray-500">
              <span>Không rõ phương thức (dữ liệu cũ)</span>
              <span>{vnd(unknownPaid)}</span>
            </li>
          )}
        </ul>
      </section>

      {tables.length === 0 && (
        <p className="py-10 text-center text-gray-500">
          Không có hóa đơn nào trong bộ lọc này.
        </p>
      )}

      {tables.map(([tableNumber, list]) => (
        <section key={tableNumber} className="mb-8">
          <div className="mb-3 flex items-baseline justify-between border-b pb-2">
            <h2 className="text-lg font-bold">Bàn {tableNumber}</h2>
            <span className="text-sm text-gray-600">
              {list.length} phiên · {vnd(sum(list))}
              {" · "}đã thu {vnd(sum(list.filter((r) => r.paid)))}
            </span>
          </div>

          <div className="space-y-3">
            {list.map((r) => (
              <div key={r.id} className="rounded-lg border p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm">
                    <span className="font-medium">{timeVN(r.createdAt)}</span>
                    <span className="ml-2 text-gray-400">
                      mã …{r.id.slice(-4)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    {r.paid ? (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-green-800">
                        Đã thanh toán ·{" "}
                        {r.method ? METHOD_LABEL[r.method] : "không rõ"}
                        {r.paidAt && ` · ${timeVN(r.paidAt)}`}
                      </span>
                    ) : (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-red-800">
                        Chưa thanh toán
                      </span>
                    )}
                    <span className="font-bold">{vnd(r.total)}</span>
                  </div>
                </div>
                <ul className="space-y-0.5 text-sm text-gray-700">
                  {r.orders.flatMap((o) =>
                    o.items.map((it) => (
                      <li key={it.id} className="flex justify-between">
                        <span>
                          {it.qty} × {it.name}
                        </span>
                        <span>{vnd(it.qty * it.price)}</span>
                      </li>
                    )),
                  )}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "green" | "red";
}) {
  const color =
    tone === "green" ? "text-green-700" : tone === "red" ? "text-red-700" : "";
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`text-lg font-bold ${color}`}>{value}</p>
    </div>
  );
}
