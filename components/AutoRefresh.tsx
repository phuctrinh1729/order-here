"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Tự làm mới dữ liệu trang định kỳ (dùng cho trang hóa đơn của khách)
export default function AutoRefresh({ seconds = 5 }: { seconds?: number }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(timer);
  }, [router, seconds]);

  return null;
}
