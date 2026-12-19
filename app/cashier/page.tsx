"use client";

import { useEffect, useState } from "react";

type Item = { id: string; name: string; qty: number; price: number };
type Order = { id: string; status: string; items: Item[] };
type SessionBill = {
  id: string;
  number: number;
  createdAt: string;
  total: number;
  orders: Order[];
};

export default function Cashier() {
  const [sessions, setSessions] = useState<SessionBill[]>([]);
  const [message, setMessage] = useState("");

  const load = () =>
    fetch("/api/cashier")
      .then((r) => (r.ok ? r.json() : []))
      .then(setSessions)
      .catch(() => {});

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  async function pay(s: SessionBill) {
    const money = s.total.toLocaleString("vi-VN");
    if (!confirm(`Xác nhận bàn ${s.number} thanh toán ${money} đ?`)) return;
    const res = await fetch(`/api/cashier/session/${s.id}`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setMessage(
      res.ok
        ? `Đã thanh toán bàn ${s.number}`
        : (data.error ?? "Lỗi thanh toán"),
    );
    load();
  }

  return (
    <main className="mx-auto max-w-3xl p-4">
      <h1 className="mb-4 text-2xl font-bold">Thu ngân</h1>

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
          });
          return (
            <div key={s.id} className="rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-lg font-bold">Bàn {s.number}</span>
                  <p className="text-xs text-gray-500">
                    Khách vào lúc {time} · mã …{s.id.slice(-4)}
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

              <button
                onClick={() => pay(s)}
                disabled={unfinished > 0}
                className="w-full rounded bg-green-600 py-2 font-semibold text-white disabled:opacity-40"
              >
                Đã thanh toán
              </button>
            </div>
          );
        })}
      </div>
    </main>
  );
}
