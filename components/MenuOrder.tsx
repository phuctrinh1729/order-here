"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

type MenuItem = { id: string; name: string; price: number; category: string };

const NOTE_MAX = 200;

// Tạo mã phiên. randomUUID không có sẵn khi mở qua http (ví dụ IP trong LAN),
// nên cần nhánh dự phòng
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
}: {
  tableNumber: number;
  menu: MenuItem[];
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
        // Tải lại trang gốc, useEffect sẽ tạo mã phiên mới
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
                <p className="text-sm text-gray-500">
                  {m.price.toLocaleString("vi-VN")} đ
                </p>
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
            {loading
              ? "Đang gửi..."
              : `Gửi đơn · ${total.toLocaleString("vi-VN")} đ`}
          </button>
        </div>
      </div>
    </main>
  );
}
