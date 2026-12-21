"use client";

import { useEffect, useState, type FormEvent } from "react";
import LogoutButton from "@/components/LogoutButton";

type User = { id: string; username: string; role: string; active: boolean };

const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Chủ quán",
  KITCHEN: "Bếp",
  CASHIER: "Thu ngân",
};

const JSON_HEADERS = { "Content-Type": "application/json" };

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState({
    username: "",
    password: "",
    role: "CASHIER",
  });
  const [message, setMessage] = useState("");

  const load = () =>
    fetch("/api/users")
      .then((r) => (r.ok ? r.json() : []))
      .then(setUsers);

  useEffect(() => {
    load();
  }, []);

  async function create(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/users", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessage(data.error ?? "Không tạo được tài khoản");
      return;
    }
    setMessage(`Đã tạo tài khoản ${form.username}`);
    setForm({ username: "", password: "", role: "CASHIER" });
    load();
  }

  async function update(id: string, body: object) {
    const res = await fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Đã cập nhật" : (data.error ?? "Lỗi cập nhật"));
    load();
  }

  function resetPassword(u: User) {
    const pw = prompt(`Mật khẩu mới cho ${u.username} (tối thiểu 8 ký tự):`);
    if (pw) update(u.id, { password: pw });
  }

  return (
    <main className="mx-auto max-w-3xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Tài khoản nhân viên</h1>
        <LogoutButton />
      </div>

      {message && (
        <p className="mb-4 rounded bg-gray-100 p-3 text-sm">{message}</p>
      )}

      <form
        onSubmit={create}
        className="mb-6 grid gap-2 rounded-lg border p-4 md:grid-cols-4"
      >
        <input
          className="rounded border px-3 py-2"
          placeholder="Tên đăng nhập"
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
          required
        />
        <input
          type="password"
          className="rounded border px-3 py-2"
          placeholder="Mật khẩu (8+ ký tự)"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
        />
        <select
          className="rounded border px-3 py-2"
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
        >
          <option value="CASHIER">Thu ngân</option>
          <option value="KITCHEN">Bếp</option>
          <option value="ADMIN">Chủ quán</option>
        </select>
        <button className="rounded bg-gray-900 py-2 text-white">
          Tạo tài khoản
        </button>
      </form>

      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="p-2">Tài khoản</th>
            <th className="p-2">Vai trò</th>
            <th className="p-2">Trạng thái</th>
            <th className="p-2 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-t">
              <td className="p-2 font-medium">{u.username}</td>
              <td className="p-2">
                <select
                  className="rounded border px-2 py-1"
                  value={u.role}
                  onChange={(e) => update(u.id, { role: e.target.value })}
                >
                  {Object.entries(ROLE_LABEL).map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </select>
              </td>
              <td className="p-2">{u.active ? "Đang hoạt động" : "Đã khóa"}</td>
              <td className="p-2 text-right whitespace-nowrap">
                <button
                  onClick={() => update(u.id, { active: !u.active })}
                  className="mr-3 text-blue-600"
                >
                  {u.active ? "Khóa" : "Mở khóa"}
                </button>
                <button
                  onClick={() => resetPassword(u)}
                  className="text-blue-600"
                >
                  Đặt lại mật khẩu
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
