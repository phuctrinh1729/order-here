// Thời gian không hoạt động tối đa, mặc định 4 giờ
export const SESSION_TTL_MS =
  (Number(process.env.SESSION_TTL_HOURS) || 1) * 60 * 60 * 1000;

export function isSessionExpired(
  s: { lastActiveAt: Date; closedAt: Date | null },
  now = Date.now(),
) {
  if (s.closedAt) return true;
  return now - s.lastActiveAt.getTime() > SESSION_TTL_MS;
}
