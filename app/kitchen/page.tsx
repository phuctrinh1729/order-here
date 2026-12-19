"use client";

import { useEffect, useState } from "react";

type Order = {
  id: string;
  status: string;
  createdAt: string;
  note: string | null;
  table: { number: number };
  items: { id: string; name: string; qty: number }[];
};

export default function Kitchen() {
  const [orders, setOrders] = useState<Order[]>([]);

  const load = () =>
    fetch("/api/orders")
      .then((r) => (r.ok ? r.json() : []))
      .then(setOrders)
      .catch(() => {});

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  async function advance(id: string) {
    await fetch(`/api/orders/${id}`, { method: "PATCH" });
    load();
  }

  if (orders.length === 0) {
    return <p className="p-8 text-center text-gray-500">Chưa có đơn nào đang chờ.</p>;
  }

  return (
    <main className="grid gap-4 p-4 md:grid-cols-3 xl:grid-cols-4">
      {orders.map((o) => (
        <div
          key={o.id}
          className={`rounded-lg border-2 p-4 shadow-sm ${
            o.status === "NEW" ? "border-orange-400" : "border-blue-400"
          }`}
        >
          <div className="flex justify-between font-bold">
            <span>Bàn {o.table.number}</span>
            <span className="text-sm">
              {o.status === "NEW" ? "🆕 Mới" : "🍳 Đang làm"}
            </span>
          </div>
          <p className="text-xs text-gray-400">
            {new Date(o.createdAt).toLocaleTimeString("vi-VN")}
          </p>
          <ul className="my-3 list-disc pl-5">
            {o.items.map((it) => (
              <li key={it.id}>
                {it.qty} × {it.name}
              </li>
            ))}
          </ul>
          {o.note && <p className="mb-3 text-sm italic">Ghi chú: {o.note}</p>}
          <button
            onClick={() => advance(o.id)}
            className="w-full rounded bg-gray-900 py-2 text-white"
          >
            {o.status === "NEW" ? "Bắt đầu làm" : "Xong món"}
          </button>
        </div>
      ))}
    </main>
  );
}
