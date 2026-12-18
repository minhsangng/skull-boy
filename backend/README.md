# Backend bảng xếp hạng + lưu tiến trình (Neon + Cloudflare Worker)

Vì game chạy trên itch.io (trình duyệt), KHÔNG được để chuỗi kết nối Neon trong code game
(ai cũng đọc được). Giải pháp: một Worker nhỏ giữ chuỗi kết nối, game chỉ gọi Worker.

## 1. Neon
1. Tạo project trên https://neon.tech, mở **SQL Editor**, dán và chạy `schema.sql`.
2. Vào **Connection details**, copy chuỗi kết nối (dạng `postgresql://...neon.tech/...?sslmode=require`).

## 2. Cloudflare Worker (miễn phí)
```bash
cd backend
npm install
npx wrangler login
npx wrangler secret put DATABASE_URL     # dán chuỗi kết nối Neon khi được hỏi
npx wrangler deploy                      # in ra URL dạng https://skull-boy-api.<tên>.workers.dev
```

## 3. Nối vào game
Mở `index.html`, tìm dòng đầu script:
```js
const API='';
```
dán URL Worker vào (không có dấu `/` ở cuối), rồi nén lại và upload lên itch.io.

## Game gửi/nhận gì
- `PUT /save`         lưu tên, số map đã qua, checkpoint gần nhất của từng map (không lưu vị trí player)
- `GET /save?pid=`    tải tiến trình khi mở game
- `POST /score`       gửi thời gian speedrun (mỗi người giữ kỷ lục tốt nhất của từng mục)
- `GET /leaderboard?cat=0..3&pid=`   top 10 + hạng của bạn (0 = toàn bộ 3 map, 1..3 = từng map)

## Lưu ý
- `pid` là id ẩn danh tạo ngẫu nhiên và lưu trong trình duyệt. Xóa dữ liệu trình duyệt = mất liên kết với tiến trình cũ.
- Server chặn thời gian bất khả thi (xem `MIN_MS` trong worker.js) và làm sạch tên. Không có hệ thống tài khoản,
  nên chống gian lận chỉ ở mức cơ bản. Muốn chặt hơn: thêm lọc từ tục, giới hạn tần suất (Cloudflare Rate Limiting).
- Nếu `API` để trống hoặc Worker lỗi, game vẫn chơi bình thường: tiến trình lưu trong trình duyệt,
  bảng xếp hạng chỉ hiện kỷ lục cá nhân.

## Cập nhật (phiên bản mới)
- Mục **TỔNG 3 MAP** (cat 0) = tổng kỷ lục tốt nhất của map 1+2+3, chỉ người đã qua đủ 3 map mới có mặt.
- Đổi tên trong game sẽ cập nhật luôn tên trên mọi dòng điểm.
- Sau khi thay `worker.js`, nhớ chạy lại `npx wrangler deploy`.

## Cập nhật v4
- `GET /leaderboard` trả thêm `mine` (thời gian + hạng của bạn) để game ghim dòng của bạn khi nằm ngoài top 10.
- Thành tựu, bí mật, New Game+ và bộ nâng cấp được lưu trong cột `cp` (khóa `x`) của bảng `saves`, **không cần đổi schema**.
- Muốn xem lỗi chi tiết khi server báo 500: `npx wrangler secret put DEBUG` rồi nhập `1` (xong nhớ xóa lại). Phản hồi lỗi sẽ có thêm trường `detail`.
- Chạy lại `npx wrangler deploy` sau khi thay `worker.js`.
