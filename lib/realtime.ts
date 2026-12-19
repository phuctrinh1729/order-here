import Pusher from "pusher";

const CHANNEL = "restaurant";

export type RealtimeEvent =
  | "order.created"
  | "order.status"
  | "payment.created"
  | "menu.changed";

let client: Pusher | null = null;

function getClient(): Pusher | null {
  if (!process.env.PUSHER_APP_ID || !process.env.PUSHER_SECRET) return null;
  if (!client) {
    client = new Pusher({
      appId: process.env.PUSHER_APP_ID,
      key: process.env.NEXT_PUBLIC_PUSHER_KEY!,
      secret: process.env.PUSHER_SECRET,
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
      useTLS: true,
    });
  }
  return client;
}

// Lỗi realtime không được làm hỏng thao tác chính (gửi đơn, thu tiền...)
export async function notify(event: RealtimeEvent) {
  const p = getClient();
  if (!p) return;
  try {
    await p.trigger(CHANNEL, event, {});
  } catch (err) {
    console.error("Lỗi realtime:", err);
  }
}
