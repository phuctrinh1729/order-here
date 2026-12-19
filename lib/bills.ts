export const METHOD_LABEL: Record<string, string> = {
  CASH: "Tiền mặt",
  TRANSFER: "Chuyển khoản",
  CARD: "Thẻ/POS",
};

export const METHOD_VALUES = Object.keys(METHOD_LABEL);

export const vnd = (n: number) => `${n.toLocaleString("vi-VN")} đ`;

// Luôn hiển thị giờ Việt Nam, vì server Vercel chạy theo giờ UTC
export const timeVN = (d: Date) =>
  d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  });

// Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD
export function todayVN() {
  return new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
}

// Khoảng thời gian của một ngày theo giờ Việt Nam
export function dayRange(date: string) {
  const start = new Date(`${date}T00:00:00+07:00`);
  return { start, end: new Date(start.getTime() + 86_400_000) };
}
