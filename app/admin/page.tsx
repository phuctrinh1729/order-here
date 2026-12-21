"use client";

import LogoutButton from "@/components/LogoutButton";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

type Item = {
  id: string;
  name: string;
  price: number;
  category: string;
  available: boolean;
};

const emptyForm = { name: "", price: "", category: "", available: true };

export default function Admin() {
  const [items, setItems] = useState<Item[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () =>
    fetch("/api/menu")
      .then((r) => r.json())
      .then(setItems);

  useEffect(() => {
    load();
  }, []);

  function startEdit(item: Item) {
    setEditId(item.id);
    setForm({
      name: item.name,
      price: String(item.price),
      category: item.category,
      available: item.available,
    });
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setEditId(null);
    setForm(emptyForm);
    setError("");
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await fetch(editId ? `/api/menu/${editId}` : "/api/menu", {
      method: editId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        price: form.price,
        category: form.category,
        available: form.available,
      }),
    });

    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Không lưu được món");
      return;
    }
    reset();
    load();
  }

  async function toggleAvailable(item: Item) {
    await fetch(`/api/menu/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ available: !item.available }),
    });
    load();
  }

  async function remove(item: Item) {
    if (!confirm(`Xóa món "${item.name}"?`)) return;
    await fetch(`/api/menu/${item.id}`, { method: "DELETE" });
    if (editId === item.id) reset();
    load();
  }

  return (
    <main className="mx-auto max-w-5xl p-4">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Quản lý thực đơn</h1>
        <LogoutButton />
      </div>
      <nav className="mb-6 flex flex-wrap gap-2">
        <Link
          href="/admin/users"
          className="rounded border px-3 py-2 text-sm font-semibold"
        >
          Quản lý tài khoản nhân viên
        </Link>
        <Link
          href="/kitchen"
          className="rounded border px-3 py-2 text-sm font-semibold"
        >
          Màn hình bếp
        </Link>
        <Link
          href="/cashier"
          className="rounded border px-3 py-2 text-sm font-semibold"
        >
          Thu ngân
        </Link>
        <Link
          href="/bills"
          className="rounded border px-3 py-2 text-sm font-semibold"
        >
          Danh sách hóa đơn
        </Link>
      </nav>

      <div className="grid gap-6 md:grid-cols-[320px_1fr]">
        {/* Form thêm / sửa */}
        <form onSubmit={save} className="h-fit space-y-3 rounded-lg border p-4">
          <h2 className="font-semibold">
            {editId ? "Sửa món" : "Thêm món mới"}
          </h2>

          {error && (
            <p className="rounded bg-red-100 p-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <label className="block text-sm">
            Tên món
            <input
              className="mt-1 w-full rounded border px-3 py-2"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>

          <label className="block text-sm">
            Giá (VND)
            <input
              type="number"
              min={0}
              className="mt-1 w-full rounded border px-3 py-2"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
          </label>

          <label className="block text-sm">
            Danh mục
            <input
              className="mt-1 w-full rounded border px-3 py-2"
              placeholder="VD: Món chính, Đồ uống"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.available}
              onChange={(e) =>
                setForm({ ...form, available: e.target.checked })
              }
            />
            Đang bán
          </label>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded bg-orange-500 py-2 font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Đang lưu..." : editId ? "Cập nhật" : "Thêm món"}
            </button>
            {editId && (
              <button
                type="button"
                onClick={reset}
                className="rounded border px-4 py-2"
              >
                Hủy
              </button>
            )}
          </div>
        </form>

        {/* Danh sách món */}
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3">Món</th>
                <th className="p-3">Danh mục</th>
                <th className="p-3 text-right">Giá</th>
                <th className="p-3 text-center">Trạng thái</th>
                <th className="p-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t">
                  <td className="p-3 font-medium">{item.name}</td>
                  <td className="p-3 text-gray-500">{item.category}</td>
                  <td className="p-3 text-right">
                    {item.price.toLocaleString("vi-VN")} đ
                  </td>
                  <td className="p-3 text-center">
                    <button
                      onClick={() => toggleAvailable(item)}
                      className={`rounded-full px-3 py-1 text-xs ${
                        item.available
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {item.available ? "Đang bán" : "Tạm hết"}
                    </button>
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <button
                      onClick={() => startEdit(item)}
                      className="mr-3 text-blue-600"
                    >
                      Sửa
                    </button>
                    <button
                      onClick={() => remove(item)}
                      className="text-red-600"
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-gray-500">
                    Chưa có món nào. Hãy thêm món mới hoặc chạy seed.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
