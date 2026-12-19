"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ALL_EVENTS, useRealtime } from "@/components/useRealtime";

export default function AutoRefresh({
  fallbackSeconds = 30,
}: {
  fallbackSeconds?: number;
}) {
  const router = useRouter();

  // Có sự kiện thì tải lại dữ liệu từ server
  useRealtime(ALL_EVENTS, () => router.refresh());

  // Phương án dự phòng nếu kết nối realtime bị ngắt
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), fallbackSeconds * 1000);
    return () => clearInterval(timer);
  }, [router, fallbackSeconds]);

  return null;
}
