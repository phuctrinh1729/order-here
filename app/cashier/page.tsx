"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRealtime } from "@/components/useRealtime";
import LogoutButton from "@/components/LogoutButton";

type Item = { id: string; name: string; qty: number; price: number };
type Order = { id: string; status: string; items: Item[] };
type SessionBill = {
  id: string;
  number: number;
  createdAt: string;
  total: number;
  orders: Order[];
};

const METHODS = [
  { value: "CASH", label: "Tiền mặt" },
  { value: "TRANSFER", label: "Chuyển khoản" },
  { value: "CARD", label: "Thẻ/POS" },
];

export default function Cashier() {
  const [sessions, setSessions] = useState<SessionBill[]>([]);
  const [methods, setMethods] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  const load = () =>
    fetch("/api/cashier")
      .then((r) => (r.ok ? r.json() : []))
      .then(setSessions)
      .catch(() => {});
  useRealtime(["order.created", "order.status", "payment.created"], load);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  async function pay(s: SessionBill) {
    const method = methods[s.id] ?? "CASH";
    const label = METHODS.find((m) => m.value === method)?.label;
    const money = s.total.toLocaleString("vi-VN");
    if (!confirm(`Bàn ${s.number}: xác nhận thu ${money} đ bằng ${label}?`))
      return;

    const res = await fetch(`/api/cashier/session/${s.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(
      res.ok
        ? `Đã thu ${money} đ của bàn ${s.number} (${label})`
        : (data.error ?? "Lỗi thanh toán"),
    );
    load();
  }

  return (
    <main className="mx-auto max-w-3xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Thu ngân</h1>
        <LogoutButton />
        <Link href="/bills" className="text-sm text-orange-600 underline">
          Xem tất cả hóa đơn
        </Link>
      </div>

      {message && (
        <p className="mb-4 rounded bg-gray-100 p-3 text-sm">{message}</p>
      )}

      {sessions.length === 0 && (
        <p className="py-10 text-center text-gray-500">
          Không có hóa đơn nào cần thanh toán.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {sessions.map((s) => {
          const unfinished = s.orders.filter((o) => o.status !== "DONE").length;
          const time = new Date(s.createdAt).toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Ho_Chi_Minh",
          });
          return (
            <div key={s.id} className="rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-lg font-bold">Bàn {s.number}</span>
                  <p className="text-xs text-gray-500">
                    Vào lúc {time} · mã …{s.id.slice(-4)}
                  </p>
                </div>
                <span className="text-lg font-bold">
                  {s.total.toLocaleString("vi-VN")} đ
                </span>
              </div>

              <ul className="my-3 space-y-1 text-sm">
                {s.orders.flatMap((o) =>
                  o.items.map((it) => (
                    <li key={it.id} className="flex justify-between">
                      <span>
                        {it.qty} × {it.name}
                      </span>
                      <span>
                        {(it.qty * it.price).toLocaleString("vi-VN")} đ
                      </span>
                    </li>
                  )),
                )}
              </ul>

              {unfinished > 0 && (
                <p className="mb-2 text-sm text-red-600">
                  Còn {unfinished} đơn bếp chưa làm xong
                </p>
              )}

              <div className="flex gap-2">
                <select
                  className="rounded border px-2 py-2 text-sm"
                  value={methods[s.id] ?? "CASH"}
                  onChange={(e) =>
                    setMethods({ ...methods, [s.id]: e.target.value })
                  }
                >
                  {METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => pay(s)}
                  disabled={unfinished > 0}
                  className="flex-1 rounded bg-green-600 py-2 font-semibold text-white disabled:opacity-40"
                >
                  Xác nhận đã thu
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
