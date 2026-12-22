# Dê về đích: trò chơi thả tim cho Year End Party (hướng A, video dựng sẵn)

## Chạy
```
npm install
npm start
```
Cửa sổ dòng lệnh in ra 3 địa chỉ và mã PIN (PIN lưu trong `data/config.json`).

| Trang | Mở ở đâu |
|---|---|
| `/man-hinh` | Máy nối LED, nhấn F để toàn màn hình |
| `/dieu-khien` | Máy tính hoặc điện thoại của bạn, nhập PIN |
| `/` | Điện thoại người chơi (vào bằng QR) |

## Mạng
**Mọi người dùng 4G:** chạy `npm run online` thay cho `npm start`. Lệnh này mở một địa chỉ internet tạm (Cloudflare Quick Tunnel) và tự đổi mã QR sang địa chỉ đó. Cần `cloudflared` hoặc Docker, và máy chạy phải có internet suốt sự kiện. Địa chỉ đổi mỗi lần chạy lại, nên đừng in QR ra giấy.

**Chung wifi:** `npm start`, QR trỏ tới địa chỉ mạng nội bộ. Nếu có máy chủ riêng, điền địa chỉ ở trang điều khiển hoặc biến `PUBLIC_URL`.

## Diễn biến
Tim 0–33%: Đà Nẵng, 33–67%: Hà Nội, 67–100%: Nhật Bản. Đủ 100% thì phát `ve-dich.mp4` (9,6 giây) rồi hiện ảnh kết.

## Đổi hình
- Ảnh kết, logo, chữ: đổi trong trang điều khiển, có hiệu lực ngay.
- Clip nằm trong `media/` (5:2, H.264, không tiếng): `idle-*` (dê đứng), `run-*` (dê chạy, lặp 12 giây) cho `danang`, `hanoi`, `japan`, và `ve-dich`. Ba clip `run-*` phải có dê chuyển động giống hệt nhau, chu kỳ 6 giây, để đổi cảnh liền mạch.
- Vẽ lại clip từ code: `npm run render` (hoặc `npm run render ve-dich`), cần ffmpeg. Cảnh nằm trong `render/scenes.js`, Cầu Rồng ở `render/dragon-bridge.js`.

## Kiểm thử
`npm test`, và `node test/rehearsal.mjs <thư mục ảnh>` để diễn thử trọn ván với 15 người ảo (cần Chrome).
