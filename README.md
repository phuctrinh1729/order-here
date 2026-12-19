# Hệ thống gọi món cho quán ăn nhỏ

Khách quét QR trên bàn → chọn món → gửi đơn. Bếp thấy đơn ngay trên màn hình. Chủ quán quản lý menu ở `/admin`.

## Chạy thử

Yêu cầu: Node.js 18.18 trở lên.

```bash
npm install
cp .env.example .env        # Windows: copy .env.example .env
# Sửa ADMIN_PASSWORD trong .env trước khi chạy
npm run setup               # tạo database SQLite, 8 bàn và menu mẫu
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`:

| Đường dẫn | Dành cho | Đăng nhập |
|---|---|---|
| `/table/1` | Khách (QR bàn 1) | Không |
| `/kitchen` | Bếp | Có |
| `/admin` | Chủ quán, quản lý menu | Có |

Tài khoản đăng nhập mặc định là `ADMIN_USER` / `ADMIN_PASSWORD` trong `.env`.

## Cấu trúc chính

```
app/
  table/[number]/page.tsx   Menu khách theo số bàn
  kitchen/page.tsx          Màn hình bếp, tự cập nhật mỗi 5 giây
  admin/page.tsx            CRUD thực đơn
  api/menu/                 GET, POST món; PATCH, DELETE theo id
  api/orders/               POST gửi đơn; GET đơn đang chờ; PATCH đổi trạng thái
components/MenuOrder.tsx    Giỏ hàng phía khách
lib/validate.ts             Kiểm tra dữ liệu món
middleware.ts               Bảo vệ /admin, /kitchen và API quản trị
prisma/schema.prisma        Cấu trúc database
prisma/seed.ts              Dữ liệu mẫu
```

## Tạo QR cho bàn

Mỗi bàn dùng một link dạng `https://<domain>/table/<số bàn>`. Dùng bất kỳ công cụ tạo QR nào để in link này ra cho từng bàn.

Khi chạy ở máy cá nhân, khách dùng cùng Wi-Fi có thể mở bằng địa chỉ IP của máy (ví dụ `http://192.168.1.10:3000/table/1`).

## Trạng thái đơn

`NEW` (mới) → `PREPARING` (đang làm) → `DONE` (xong, ẩn khỏi màn hình bếp) → `PAID` (đã thanh toán)

## Đưa lên production

- Đổi `DATABASE_URL` sang PostgreSQL và đổi `provider` trong `schema.prisma` thành `postgresql`.
- Dùng HTTPS khi in QR để khách không bị cảnh báo.
- Thay polling bằng SSE hoặc WebSocket nếu quán đông đơn.
- Tích hợp thanh toán QR (VNPay, MoMo, chuyển khoản ngân hàng) khi cần.
