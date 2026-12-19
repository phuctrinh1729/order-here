"use client";

import { useEffect, useRef } from "react";
import PusherJS from "pusher-js";

export const ALL_EVENTS = [
  "order.created",
  "order.status",
  "payment.created",
  "menu.changed",
] as const;

const CHANNEL = "restaurant";

let client: PusherJS | null = null;

function getClient() {
  if (!client) {
    client = new PusherJS(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    });
  }
  return client;
}

// Gọi onEvent mỗi khi có một trong các sự kiện được liệt kê
export function useRealtime(events: readonly string[], onEvent: () => void) {
  const cb = useRef(onEvent);
  cb.current = onEvent;

  useEffect(() => {
    const channel = getClient().subscribe(CHANNEL);
    const handlers = events.map((evt) => {
      const handler = () => cb.current();
      channel.bind(evt, handler);
      return [evt, handler] as const;
    });
    return () => {
      handlers.forEach(([evt, handler]) => channel.unbind(evt, handler));
    };
    // Chỉ đăng ký một lần khi mở trang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
