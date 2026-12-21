"use client";

import { useState, type FormEvent } from "react";

export default function LoginPage() {
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user, password }),
    });
    setLoading(false);

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Đăng nhập thất bại");
      return;
    }

    const home: Record<string, string> = {
      ADMIN: "/admin",
      KITCHEN: "/kitchen",
      CASHIER: "/cashier",
    };
    const next = new URLSearchParams(window.location.search).get("next");
    const safe =
      next && next.startsWith("/") && !next.startsWith("//")
        ? next
        : (home[data.role] ?? "/");
    window.location.href = safe;
  }

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-xl font-bold">Đăng nhập quản trị</h1>
      <form onSubmit={submit} className="space-y-3">
        {error && (
          <p className="rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>
        )}
        <input
          className="w-full rounded border px-3 py-2"
          placeholder="Tài khoản"
          value={user}
          onChange={(e) => setUser(e.target.value)}
          autoComplete="username"
          required
        />
        <input
          type="password"
          className="w-full rounded border px-3 py-2"
          placeholder="Mật khẩu"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-gray-900 py-2 text-white disabled:opacity-50"
        >
          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </form>
    </main>
  );
}
