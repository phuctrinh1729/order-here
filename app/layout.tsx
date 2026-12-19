import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gọi món",
  description: "Gọi món tại bàn qua điện thoại",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-white text-gray-900 antialiased">{children}</body>
    </html>
  );
}
