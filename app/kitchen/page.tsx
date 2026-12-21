"use client";

import { useEffect, useState } from "react";
import { timeVN } from "@/lib/bills";
import { useRealtime } from "@/components/useRealtime";
import LogoutButton from "@/components/LogoutButton";

type Order = {
  id: string;
  status: string;
  createdAt: string;
  doneAt: string | null;
  note: string | null;
  table: { number: number };
  items: { id: string; name: string; qty: number }[];
};

const STORAGE_KEY = "kitchen_hide_done_minutes";
const DEFAULT_HIDE = 30;

export default function Kitchen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<"active" | "done">("active");
  const [hideMinutes, setHideMinutes] = useState(DEFAULT_HIDE);
  const [now, setNow] = useState(0);

  // Đọc cài đặt đã lưu trên máy này
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null && !Number.isNaN(Number(saved))) {
      setHideMinutes(Number(saved));
    }
  }, []);

  const load = () =>
    fetch("/api/orders")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        setOrders(data);
        setNow(Date.now());
      })
      .catch(() => {});

  useRealtime(["order.created", "order.status"], load);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  function changeHide(value: number) {
    const n = Math.min(1440, Math.max(0, Math.floor(value) || 0));
    setHideMinutes(n);
    localStorage.setItem(STORAGE_KEY, String(n));
  }

  async function advance(id: string) {
    await fetch(`/api/orders/${id}`, { method: "PATCH" });
    load();
  }

  const active = orders
    .filter((o) => o.status !== "DONE")
    .sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));

  const done = orders
    .filter((o) => {
      if (o.status !== "DONE" || !o.doneAt) return false;
      if (hideMinutes === 0) return true;
      return now - new Date(o.doneAt).getTime() <= hideMinutes * 60_000;
    })
    .sort((a, b) => +new Date(b.doneAt!) - +new Date(a.doneAt!));

  const shown = tab === "active" ? active : done;

  return (
    <main className="mx-auto max-w-5xl p-4">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Màn hình bếp</h1>
        <LogoutButton />
        {/* <label className="text-sm">
          Ẩn đơn đã xong sau (phút, 0 = không ẩn)
          <input
            type="number"
            min={0}
            max={1440}
            value={hideMinutes}
            onChange={(e) => changeHide(Number(e.target.value))}
            className="ml-2 w-20 rounded border px-2 py-1"
          />
        </label> */}
      </header>

      <div className="mb-4 flex gap-2">
        <TabButton
          active={tab === "active"}
          onClick={() => setTab("active")}
          label="Đang làm"
          count={active.length}
        />
        <TabButton
          active={tab === "done"}
          onClick={() => setTab("done")}
          label="Đã xong"
          count={done.length}
        />
      </div>

      {shown.length === 0 && (
        <p className="py-10 text-center text-gray-500">
          {tab === "active"
            ? "Không có đơn nào đang làm."
            : "Chưa có đơn nào hoàn thành."}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-4">
        {shown.map((o) => {
          const isDone = o.status === "DONE";
          return (
            <div
              key={o.id}
              className={`rounded-lg border-2 p-4 shadow-sm ${
                isDone
                  ? "border-green-400 bg-green-50"
                  : o.status === "NEW"
                    ? "border-orange-400"
                    : "border-blue-400"
              }`}
            >
              <div className="flex justify-between font-bold">
                <span>Bàn {o.table.number}</span>
                <span className="text-sm">
                  {isDone
                    ? "✅ Đã xong"
                    : o.status === "NEW"
                      ? "🆕 Mới"
                      : "🍳 Đang làm"}
                </span>
              </div>
              <p className="text-xs text-gray-500">
                Gửi {timeVN(new Date(o.createdAt))}
                {isDone && o.doneAt && ` · xong ${timeVN(new Date(o.doneAt))}`}
              </p>

              <ul className="my-3 list-disc pl-5">
                {o.items.map((it) => (
                  <li key={it.id}>
                    {it.qty} × {it.name}
                  </li>
                ))}
              </ul>

              {o.note && (
                <p className="mb-3 text-sm italic">Ghi chú: {o.note}</p>
              )}

              {!isDone && (
                <button
                  onClick={() => advance(o.id)}
                  className="w-full rounded bg-gray-900 py-2 text-white"
                >
                  {o.status === "NEW" ? "Bắt đầu làm" : "Xong món"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}

function TabButton({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-sm font-semibold ${
        active ? "bg-gray-900 text-white" : "border text-gray-700"
      }`}
    >
      {label} ({count})
    </button>
  );
}
