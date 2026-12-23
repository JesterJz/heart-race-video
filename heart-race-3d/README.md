# Dê về đích: bản 3D thời gian thực (hướng B)

Cùng trò chơi với `heart-race-video`, nhưng màn hình lớn vẽ cảnh 3D trực tiếp bằng Three.js thay vì phát video dựng sẵn. Dê chạy đúng tới chỗ mà số tim đưa nó tới: ngừng bấm thì dê chậm lại rồi đứng yên tại đó, không bao giờ lùi.

## Chạy
```
npm install
npm start          # dùng chung wifi
npm run online     # mọi người dùng 4G (cần cloudflared hoặc Docker)
```
Mặc định chạy ở cổng **3001**, nên chạy song song được với bản video (cổng 3000).

| Trang | Mở ở đâu |
|---|---|
| `/man-hinh` | Máy nối LED. Phím F: toàn màn hình. Phím D: xem số khung hình/giây |
| `/dieu-khien` | Trang của bạn (cần PIN in ra khi chạy) |
| `/` | Điện thoại người chơi (vào bằng QR) |

## Diễn biến
- **Đà Nẵng:** Cầu Rồng, vòng quay mặt trời. **Hà Nội:** Khuê Văn Các, tháp Rùa, đèn lồng. **Nhật Bản:** cổng Torii, chùa tháp, núi Phú Sĩ, hoa anh đào.
- Đủ 100% thì dê lao qua chớp sáng về Đà Nẵng ban đêm. Góc máy vòng ra sau lưng dê, cổng ở giữa màn hình mở ra, dê nhảy vào ánh sáng, rồi hiện ảnh kết.
- Hoa văn trên mình dê và dải lụa dùng màu logo TDA.

## Máy chiếu
Cảnh 3D cần card đồ hoạ. Hãy thử trước trên đúng máy nối LED: mở `/man-hinh`, nhấn F rồi nhấn D. Nên đạt từ 40 khung hình/giây trở lên. Nếu máy yếu, trang sẽ tự giảm độ nét (tối thiểu 50%).

## Mã nguồn
- `public/3d/goat.js`: con dê. `public/3d/places.js`: các địa danh và cổng. `public/3d/world.js`: bầu trời, mây, ánh sáng, góc máy, chuyển động.
- `server.js`, `game.js`, `public/play.html`, `public/admin.html`: giống bản video.

## Kiểm thử
- `npm test`
- `node test/rehearsal.mjs <thư mục ảnh>`: diễn thử trọn ván với 15 người ảo.
- `node test/preview.mjs <thư mục ảnh> ten:race:86:96 ...`: chụp cảnh ở vị trí bất kỳ.
