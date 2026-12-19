"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AutoRefresh from "@/components/AutoRefresh";
import OrderProgress from "@/components/OrderProgress";
import { vnd } from "@/lib/bills";

type MenuItem = { id: string; name: string; price: number; category: string };

export type MyOrder = {
  id: string;
  status: string;
  total: number;
  createdAt: string;
  doneAt: string | null;
  items: { id: string; name: string; qty: number }[];
};

const NOTE_MAX = 200;

// Tạo mã phiên. randomUUID không có khi mở qua http (ví dụ IP trong LAN)
function newId(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();

  const bytes = new Uint8Array(16);
  if (c) c.getRandomValues(bytes);
  else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);

  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export default function MenuOrder({
  tableNumber,
  menu,
  myOrders = [],
}: {
  tableNumber: number;
  menu: MenuItem[];
  myOrders?: MyOrder[];
}) {
  const router = useRouter();
  const sid = useSearchParams().get("s");

  // Mỗi lần mở QR (không có ?s=) sẽ tạo một phiên mới
  useEffect(() => {
    if (!sid) router.replace(`${window.location.pathname}?s=${newId()}`);
  }, [sid, router]);

  const [cart, setCart] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const change = (id: string, delta: number) =>
    setCart((c) => {
      const qty = (c[id] ?? 0) + delta;
      const next = { ...c };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });

  const total = useMemo(
    () => menu.reduce((s, m) => s + m.price * (cart[m.id] ?? 0), 0),
    [cart, menu],
  );

  const categories = useMemo(() => {
    const map: Record<string, MenuItem[]> = {};
    for (const m of menu) (map[m.category] ??= []).push(m);
    return Object.entries(map);
  }, [menu]);

  async function submit() {
    if (!sid) return;
    setLoading(true);
    setMessage(null);
    const items = Object.entries(cart).map(([menuItemId, qty]) => ({
      menuItemId,
      qty,
    }));
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableNumber,
          sessionId: sid,
          items,
          note: note.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCart({});
        setNote("");
        setMessage({ type: "ok", text: "Đã gửi đơn! Bếp đang chuẩn bị món." });
      } else if (data.code === "SESSION_EXPIRED") {
        setMessage({
          type: "err",
          text: "Phiên đã hết hạn. Đang chuyển sang phiên mới...",
        });
        setTimeout(() => {
          window.location.href = window.location.pathname;
        }, 1500);
      } else {
        setMessage({ type: "err", text: data.error ?? "Không gửi được đơn" });
      }
    } catch {
      setMessage({ type: "err", text: "Lỗi kết nối, vui lòng thử lại" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-md p-4 pb-56">
      <header className="mb-4">
        <h1 className="text-xl font-bold">Thực đơn</h1>
        <p className="text-sm text-gray-500">Bàn {tableNumber}</p>
        {sid && (
          <a
            href={`/table/${tableNumber}/bill?s=${sid}`}
            className="text-sm text-orange-600 underline"
          >
            Xem hóa đơn của tôi
          </a>
        )}
      </header>

      {message && (
        <p
          className={`mb-4 rounded p-3 text-sm ${
            message.type === "ok"
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {message.text}
        </p>
      )}

      {myOrders.length > 0 && (
        <section className="mb-6 rounded-lg border border-orange-200 bg-orange-50 p-3">
          <AutoRefresh />
          <h2 className="mb-2 font-semibold">Đơn của bạn</h2>
          <div className="space-y-3">
            {myOrders.map((o, idx) => (
              <div key={o.id} className="rounded bg-white p-3">
                <div className="mb-2 flex justify-between text-sm">
                  <span className="font-medium">Đơn {idx + 1}</span>
                  <span className="text-gray-500">{vnd(o.total)}</span>
                </div>
                <OrderProgress status={o.status} />
                <p className="mt-2 text-xs text-gray-600">
                  {o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {categories.map(([category, items]) => (
        <section key={category} className="mb-6">
          <h2 className="mb-2 font-semibold text-orange-600">{category}</h2>
          {items.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between border-b py-3"
            >
              <div>
                <p className="font-medium">{m.name}</p>
                <p className="text-sm text-gray-500">{vnd(m.price)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => change(m.id, -1)}
                  className="h-9 w-9 rounded border text-lg"
                  aria-label="Giảm"
                >
                  −
                </button>
                <span className="w-6 text-center">{cart[m.id] ?? 0}</span>
                <button
                  onClick={() => change(m.id, 1)}
                  className="h-9 w-9 rounded border text-lg"
                  aria-label="Tăng"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </section>
      ))}

      <div className="fixed inset-x-0 bottom-0 border-t bg-white p-4">
        <div className="mx-auto max-w-md space-y-3">
          <div>
            <label htmlFor="note" className="mb-1 block text-sm font-medium">
              Ghi chú cho bếp (không bắt buộc)
            </label>
            <textarea
              id="note"
              rows={2}
              maxLength={NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: ít hành, không cay, phở tái chín"
              className="w-full resize-none rounded border px-3 py-2 text-sm"
            />
            <p className="text-right text-xs text-gray-400">
              {note.length}/{NOTE_MAX}
            </p>
          </div>

          <button
            disabled={total === 0 || loading || !sid}
            onClick={submit}
            className="w-full rounded bg-orange-500 py-3 font-semibold text-white disabled:opacity-40"
          >
            {loading ? "Đang gửi..." : `Gửi đơn · ${vnd(total)}`}
          </button>
        </div>
      </div>
    </main>
  );
}
