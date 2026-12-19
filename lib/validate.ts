export type MenuInput = {
  name?: string;
  price?: number;
  category?: string;
  available?: boolean;
};

/**
 * partial = false: dùng khi tạo mới, bắt buộc name và price.
 * partial = true: dùng khi cập nhật, chỉ kiểm tra những trường được gửi lên.
 */
export function validateMenu(
  body: any,
  partial: boolean
): { error: string } | { data: MenuInput } {
  const data: MenuInput = {};

  if (body.name !== undefined || !partial) {
    const name = String(body.name ?? "").trim();
    if (!name) return { error: "Thiếu tên món" };
    if (name.length > 100) return { error: "Tên món quá dài" };
    data.name = name;
  }

  if (body.price !== undefined || !partial) {
    const price = Number(body.price);
    if (!Number.isInteger(price) || price < 0 || price > 100_000_000) {
      return { error: "Giá không hợp lệ" };
    }
    data.price = price;
  }

  if (body.category !== undefined || !partial) {
    data.category = String(body.category ?? "").trim() || "Khác";
  }

  if (body.available !== undefined) {
    data.available = Boolean(body.available);
  }

  return { data };
}
