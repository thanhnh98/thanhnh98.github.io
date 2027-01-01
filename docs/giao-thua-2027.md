# Giao thừa Đinh Mùi trên trang riêng

Đường dẫn dành cho danh sách loại trừ quảng cáo là `https://saptet.vn/giao-thua/`. Trang này không nạp AdSense. Trang chủ chờ kiểm tra điều hướng trước khi nạp quảng cáo.

| Giờ Việt Nam | Trang chủ | /giao-thua/ |
|---|---|---|
| Trước 23:00 ngày 05/02/2027 | Bình thường | Quay về trang chủ |
| 23:00 đến trước 23:30 | Hiện nút vào xem | Đếm ngược trực tiếp |
| 23:30 đến trước 00:00 | Tự chuyển sang trang riêng, kể cả tab đã mở | Đếm ngược trực tiếp |
| 00:00 đến trước 06:00 ngày 06/02 | Tiếp tục tự chuyển sang trang riêng | Lời chúc, pháo hoa, sau đó là thiệp và nút xem lại |
| 06:00 đến hết mùng 1 | Cuốn thư Mùng 1 Tết, lời chúc, nút xem lại | Tab mở qua đêm về trang chủ lúc 06:00, chờ phát lại xong nếu đang xem. Vẫn mở được trang riêng theo yêu cầu |
| Mùng 2 đến hết mùng 7 | Đổi tên mùng và lời chúc lúc 00:00 hằng ngày | Quay về trang chủ |
| Từ ngày 13/02 | Giao diện thông thường | Quay về trang chủ |

Điều hướng dùng `location.replace` ở trình duyệt. Các trang con khác không chuyển hướng. Nút đóng hoặc Esc trước 06:00 mùng 1 trả về `/?stay=1`. Tham số này cho phép ở lại trang chủ kể cả khi tải lại. Mở lại `/` sẽ áp dụng quy tắc theo giờ như bình thường.

Bộ đếm dùng giờ máy và mốc 00:00 ngày 06/02/2027 theo giờ Việt Nam. Kiểm tra cài đặt đồng bộ giờ trước khi chiếu lên TV. Trình duyệt sẽ vẽ số 0 ở khung hình đầu tiên từ mốc này. Nếu trang bị ẩn, khi mở lại người xem thấy đúng cảnh hiện tại.

## Chạy thử

Chạy `./run.sh /index.html` ở thư mục website. Trên địa chỉ localhost hoặc 127.0.0.1 mà lệnh in ra, thêm tham số `eve`. Nếu đã có `?dev=...`, dùng `&eve=15`. Giá trị là số giây còn lại, nhận số âm để xem sau giao thừa. Tham số này không có tác dụng trên saptet.vn. Không đổi đồng hồ hệ thống, ngày điểm danh hoặc phần thưởng.

| Đường dẫn | Cảnh cần kiểm tra |
|---|---|
| `/` | Ngày thường chỉ nạp bộ kiểm tra giờ, không tải tranh và bộ vẽ |
| `/giao-thua/?eve=3605` | Về trang chủ. Sau 5 giây xuất hiện nút vào xem |
| `/?eve=1805` | Sau 5 giây tự chuyển sang trang riêng |
| `/giao-thua/?eve=2400` | Gói bánh chưng |
| `/?eve=750` | Bữa cơm sum họp |
| `/?eve=60` | Vòng 60 vạch, từ 30 chỉ hiện giây |
| `/?eve=15` | Bấm “Bật âm thanh” trước số 10. Kiểm tra giọng đếm, câu chúc tại 0, nhạc và pháo từ giây 1,5 |
| `/giao-thua/?eve=-5` | Vào muộn giữa màn pháo hoa |
| `/giao-thua/?eve=-61` | Phút thứ hai của màn pháo hoa, vào đúng đoạn đang phát |
| `/?eve=-21595` | Chuyển sang thiệp giao thừa, sau 5 giây quay về trang chủ |
| `/?eve=-21600` | Đúng 06:00, hiện cuốn thư Mùng 1 Tết thay cho bốn ô đồng hồ |
| `/?eve=-86400` | Mùng 2 Tết, đổi lời chúc và ẩn nút xem lại |

Để vào lại, bấm “Vào xem giao thừa” cạnh đồng hồ. Phiên xem lại dùng bộ đếm riêng. Âm thanh tắt mặc định. Nút giữ sáng và toàn màn hình chỉ có trên trình duyệt hỗ trợ.

## Nhịp âm thanh và hình ảnh

- Từ 23 giờ 58, trang nạp trước hai tệp MP3 cùng tên miền, tổng cộng khoảng 3,6 MB. Chỉ khi người xem bật loa, Web Audio mới giải mã và lên lịch phát. Từ 23 giờ 59, trống dồn dần, mười tiếng đếm khớp với mười con số cuối.
- Tại 0, trống dừng, chữ hiện và giọng MC hô “Chúc mừng năm mới!”. Trong 1,5 giây này chưa có nhạc hoặc pháo.
- Từ giây 1,5 đến 121,5, nhạc và 459 bông pháo chạy cùng nhau. Từ giây 21,5, chạm màn hình hoặc di chuột để thấy “Xem lại từ 10”, “Gửi lời chúc” và “Về trang chủ”. Khi hết nhạc, các nút giữ nguyên trên thiệp tĩnh.
- Khi ẩn tab, âm thanh dừng. Khi quay lại, cả hình và tiếng tiếp tục theo giờ hiện tại. Phiên xem lại cũng giữ đúng khoảng chờ cho câu chúc. Chế độ giảm chuyển động dùng ảnh pháo tĩnh.

## Trước khi phát hành

- Chạy `npm test`. Kiểm tra Chrome Android, Safari iPhone và máy tính. Xem cả chế độ giảm chuyển động, mất mạng sau khi đã tải đủ, xoay máy, chuyển tab, thoát và quay lại.
- Thử một phiên đủ một giờ trên điện thoại thật. Kiểm tra độ mượt, nhiệt máy và bộ nhớ. Xác nhận không có quảng cáo tự động trên sân khấu thật.
- Nếu cần tắt sự kiện, bỏ thẻ nạp `js/home-eve.js` trong `index.html`. Đồng hồ thường vẫn hoạt động độc lập.

## Tài nguyên

- 12 tranh về bếp và gia đình cùng cảnh sông Hội An được tạo riêng cho trang. Các ảnh WebP bố trí lại theo tỉ lệ màn hình bằng CSS.
- Cảnh phố đèn dùng tranh trong `oanquan/artwork/tet-backgrounds`. Chợ hoa, phố Hàng Mã, ngõ đèn và hoa đăng dùng bộ tranh trong `marketing-video-wallpaper-sets/public/wall`.
- `assets/sounds/eve/dem-nguoc.mp3` dài 61,5 giây. Giọng MC Duy Ân do ElevenLabs tạo, cắt riêng từng số, thêm trống và vang sân khấu. Câu chúc bắt đầu ở giây thứ 60 của tệp.
- `assets/sounds/eve/troi-xuan.mp3` dài 120 giây. Gemini tạo bản hòa tấu riêng “Trời xuân rực sáng”. Căn tiếng kèn mở màn với loạt pháo đầu, phối thêm `firework_big_bump.mp3` của ứng dụng và `x_fireworks.mp3` của bộ video hình nền. Cả hai tệp xuất stereo 44,1 kHz, 160 kb/s. Trang phát trực tiếp từ tệp cục bộ, không gọi dịch vụ tạo âm thanh.
