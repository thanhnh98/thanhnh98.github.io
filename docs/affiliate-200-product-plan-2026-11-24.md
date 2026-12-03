# Kế hoạch bổ sung 200 sản phẩm Shopee Affiliate

Ngày lập: 24/11/2026. Phạm vi: gian hàng trên saptet.vn, dữ liệu nguồn `data/aff/products`. Trước khi nhập có 656 sản phẩm, 32 category và 43 bộ sưu tập dịp/sự kiện (27 bộ có sản phẩm). Danh sách bên dưới là kế hoạch tuyển chọn theo loại hàng, không phải tên chính xác của các listing đã nhập.

**Trạng thái 24/11/2026:** Đã nhập 200 sản phẩm thực tế từ Shopee Affiliate vào `data/aff/products`, nâng tổng số lên 856. Mỗi chủ đề có 10 sản phẩm; một listing trùng với catalog cũ đã được thay bằng listing khác. Dữ liệu mới lưu link hoa hồng xuất từ Shopee, ảnh, mã shop/sản phẩm, nhóm, ngày kiểm tra và tỷ lệ hoa hồng lúc kiểm tra. Catalog mới hiển thị trước trong danh sách cửa hàng; bộ sưu tập 10 món theo từng sự kiện vẫn được biên tập riêng. Cần kiểm tra lại giá, tình trạng hàng và hoa hồng định kỳ trên Shopee.

## Phân bổ và thứ tự thực hiện

| Đợt | Nhóm | Số lượng | Mục đích |
| --- | --- | ---: | --- |
| 1 | 20. Giáng sinh/Black Friday, 5. Đầu năm, 1–4. Tết | 60 | Phục vụ nhu cầu mua sắm gần nhất; chọn món có thể dùng qua nhiều mùa |
| 2 | 6–11. Quà theo người nhận và dịp | 60 | Mở rộng bộ sưu tập Valentine, 8/3, 20/10, cha mẹ, thầy cô, thiếu nhi |
| 3 | 12–18. Nhu cầu quanh năm | 70 | Tăng độ đa dạng và giữ gian hàng hữu ích ngoài mùa Tết |
| 4 | 19. Trung Thu | 10 | Chuẩn bị trước mùa, chỉ lấy listing theo mùa khi còn hàng |
| **Tổng** | **20 nhóm × 10 vị trí** | **200** | |

Các số đầu dòng là số nhóm bên dưới; đợt 1 ưu tiên kiểm tra Black Friday/Giáng sinh trước, sau đó đầu năm và Tết. Không cần đăng đồng loạt 200 món: nhập từng lô 20–30, kiểm tra hiển thị và click rồi mới nhập lô tiếp.

## Danh sách 200 vị trí

Mỗi dòng có đúng 10 loại sản phẩm khác nhau. Category trong ngoặc là category đang có trong `data/aff/products`; có thể gắn thêm category thứ hai khi listing phù hợp. Tên dưới đây nên được biên tập lại theo sản phẩm thực tế sau khi chọn shop.

1. **Trang trí Tết 2027** (`decorations`, `lucky-money`; Tết Nguyên Đán): dây treo chữ Phúc bằng vải; decal cửa kính hoa mai; cành đào giả để bàn; chậu quất mini trang trí; đèn LED dây hình lồng đèn; bộ câu đối đỏ thư pháp; rèm treo cửa chủ đề Tết; dây treo đồng xu may mắn; khăn trải bàn đỏ họa tiết Tết; bộ phụ kiện chụp ảnh Tết.
2. **Bàn tiếp khách ngày Tết** (`kitchen-dining`, `home-essentials`; Tết Nguyên Đán): hộp mứt nhiều ngăn có nắp; bình trà sứ kèm chén; bộ ly thủy tinh uống trà; khay gỗ đựng trà bánh; đĩa sứ chia ngăn bày hạt; bình giữ nhiệt dung tích lớn; hộp đựng khăn giấy để bàn; lọ hoa để bàn thấp; khăn lót bàn ăn chống thấm; bộ cốc đôi tiếp khách.
3. **Bếp và mâm cỗ Tết** (`kitchen-dining`, `pantry-food`; Ông Táo/Tết): khuôn gói bánh chưng; dây lạt buộc bánh chưng; xửng hấp inox nhiều tầng; nồi luộc bánh chưng dung tích lớn; hộp hút chân không thực phẩm; túi hút chân không thực phẩm; rổ rá tre bày mâm cỗ; dao thái thịt có bao bảo vệ; bộ thớt phân loại thực phẩm; hũ thủy tinh kín hơi đựng đồ khô.
4. **Lì xì và du xuân** (`lucky-money`, `personal-accessories`; Tết Nguyên Đán): bao lì xì trơn viết lời chúc; túi vải đựng phong bao lì xì; hộp gỗ đựng tiền lì xì; ví mini đựng tiền lẻ; túi đeo chéo gọn nhẹ du xuân; mũ bucket chống nắng; kính râm phân cực; áo khoác mỏng đi chơi xuân; dây đeo điện thoại chống rơi; bộ nhãn dán chụp ảnh ngày Tết.
5. **Khởi đầu năm mới** (`stationery`, `home-essentials`; Tết Dương lịch/đầu năm): planner tuần 2027; sổ mục tiêu năm mới; bảng kế hoạch nam châm; bộ nhãn phân loại hồ sơ; giá đỡ sách để bàn; hộp cất tài liệu A4; bảng ghi chú xóa được; bộ bút gel nhiều màu; hộp đựng dây sạc bàn làm việc; đồng hồ báo thức để bàn.
6. **Valentine và Thất Tịch** (`gift-sets`, `decorations`; Valentine/Thất Tịch): hộp nhạc khắc lời nhắn; album ảnh đôi DIY; bộ khung ảnh để bàn đôi; nến thơm hương nhẹ kèm thiệp; set cốc gốm đôi tối giản; bộ vòng tay đôi; bộ nguyên liệu làm socola; đèn ngủ hình trái tim ánh sáng dịu; túi quà đỏ kèm giấy lót; hộp thiệp pop-up tình yêu.
7. **Quà 8/3 và 20/10** (`beauty-personal-care`, `gift-sets`; Quốc tế Phụ nữ/Phụ nữ Việt Nam): hộp đựng trang sức du lịch; gương trang điểm gập có đèn; lược gỗ chải tóc; kẹp tóc ngọc trai set nhiều chiếc; túi tote vải hoa; bộ cọ trang điểm cơ bản; hộp quà dưỡng tay; khăn lụa vuông; sổ tay bìa hoa tặng đồng nghiệp; bộ trà và cốc làm quà.
8. **Quà cho bố và nam giới** (`personal-accessories`, `gift-sets`; Ngày của Cha/Quốc tế Nam giới): dây lưng da có hộp; hộp đựng đồng hồ; bộ chăm sóc giày; ví đựng hộ chiếu; túi đựng đồ vệ sinh cá nhân; cốc giữ nhiệt khắc tên; tạp dề nấu ăn cho bố; bộ dụng cụ sửa chữa mini; đèn pin sạc cầm tay; khung ảnh gia đình để bàn.
9. **Quà cho mẹ và ông bà** (`home-comfort`, `gift-sets`; Ngày của Mẹ/Vu Lan/mừng thọ): đệm tựa lưng sofa; chăn mỏng mùa hè; dép đi trong nhà chống trượt; đèn ngủ cảm biến chuyển động; bình tưới cây cảnh cầm tay; bộ kim chỉ tiện dụng; hộp đựng thuốc chia ngày không kèm thuốc; đèn đọc sách kẹp đầu giường; khăn choàng vai mềm; album ảnh gia đình in sẵn khung.
10. **Thầy cô và nhân viên y tế** (`stationery`, `gift-sets`; Nhà giáo/Thầy thuốc): bút máy kèm hộp quà; giá đỡ bút gỗ; sổ bìa da khắc tên; túi đựng laptop đi làm; bình nước giữ nhiệt màu trung tính; bookmark kim loại khắc lời cảm ơn; chậu cây để bàn dễ chăm; bộ trà hoa kèm hộp; bảng tên để bàn; hộp đựng vật dụng cá nhân đi trực.
11. **Quà cho trẻ em** (`games-toys`, `learning-tools`; Quốc tế Thiếu nhi/sinh nhật): bộ xếp hình nam châm; sách tranh tương tác; bộ đồ chơi lắp ghép gỗ; bộ màu sáp không lem; bộ thí nghiệm khoa học cơ bản; lều chơi trong nhà; bộ dụng cụ trồng cây cho bé; puzzle bản đồ Việt Nam; đồng hồ học giờ cho bé; bộ giấy thủ công gấp hình.
12. **Đi chơi và du lịch** (`personal-accessories`, `home-essentials`; nghỉ lễ/hè): túi nén quần áo du lịch; gối cổ du lịch; bình nước gập gọn; bộ chai chiết du lịch rỗng; túi chống nước điện thoại; mũ che nắng rộng vành; khăn đi biển nhanh khô; túi đựng giày riêng; ổ cắm du lịch nhiều cổng; cân hành lý cầm tay.
13. **Sắp xếp nhà cửa** (`home-essentials`; quanh năm/dọn nhà trước Tết): hộp nhựa xếp chồng trong suốt; ngăn kéo chia đồ lót; túi treo sau cửa; kệ gia vị gắn tường; hộp bảo quản chăn màn; giỏ phân loại quần áo; khay chia ngăn kéo bếp; giá để giày lắp ghép; móc dán tường chịu lực; hộp cất dây điện có nắp.
14. **Dọn dẹp và chăm nhà** (`home-essentials`, `home-appliances`; quanh năm/trước Tết): cây lau kính hai mặt; chổi quét bụi khe cửa; bàn chải vệ sinh ron gạch; cây gạt nước sàn; túi lưới giặt quần áo; bóng giặt chống rối; cây lăn bụi tái sử dụng; máy hút bụi cầm tay cho bàn; bộ khăn microfiber đa năng; thùng rác phân loại hai ngăn.
15. **Nấu ăn mỗi ngày** (`kitchen-dining`, `home-appliances`; quanh năm): cân điện tử nhà bếp; nhiệt kế thực phẩm; bình xịt dầu ăn; kẹp gắp silicone chịu nhiệt; hộp cơm chia ngăn chống rò; túi đựng hộp cơm cách nhiệt; thớt gập đổ thực phẩm; máy đánh trứng cầm tay; rây lọc inox mịn; bộ đo lường cốc và thìa.
16. **Học tập và làm việc** (`stationery`, `learning-tools`; tựu trường/đầu năm): đèn bàn chống chói; giá kê laptop có thể gập; bàn phím Bluetooth nhỏ gọn; chuột không dây yên tĩnh; bảng ghim vải để bàn; bộ thẻ flashcard trống; tai nghe chống ồn thụ động; tấm lót bàn chống trượt; hộp đựng bút nhiều ngăn; timer học tập cơ học.
17. **Phụ kiện công nghệ** (`phone-accessories`, `electronics-gadgets`; quanh năm/Black Friday): cáp USB-C bọc dù; củ sạc GaN hai cổng; pin dự phòng dung lượng phổ thông; đế sạc không dây chuẩn tương thích; kẹp điện thoại cho bàn; chân máy điện thoại mini; bộ vệ sinh bàn phím; hộp đựng thẻ nhớ; túi chống sốc máy tính bảng; đèn LED kẹp màn hình.
18. **Chăm sóc bản thân** (`beauty-personal-care`, `personal-accessories`; quanh năm): khăn mặt cotton mềm; miếng silicone vệ sinh cọ trang điểm; máy sấy tóc gấp gọn; lược massage da đầu; túi đựng đồ trang điểm chống nước; dụng cụ cắt móng có hộp; gương cầm tay hai mặt; bộ chai đựng mỹ phẩm rỗng; khăn quấn tóc nhanh khô; hộp đựng đồ vệ sinh cá nhân có ngăn.
19. **Trung Thu gia đình** (`games-toys`, `decorations`; Trung Thu): bộ lắp ráp lồng đèn giấy; đèn lồng ngôi sao bằng tre; bộ khuôn bánh Trung Thu mini; túi giấy đựng bánh Trung Thu; hộp thiếc đựng bánh Trung Thu; khăn trải bàn tiệc trăng rằm; bộ mặt nạ giấy bồi DIY; sticker thỏ ngọc và mặt trăng; bộ tô màu chủ đề Trung Thu; cờ dây trang trí trăng sao.
20. **Giáng sinh và săn sale** (`decorations`, `gift-sets`, `electronics-gadgets`; Giáng sinh/Black Friday): tất treo lò sưởi trang trí; vòng nguyệt quế cửa nhà; dây đèn ánh sáng ấm; giấy gói quà Giáng sinh; hộp quà carton có nơ; đồ treo cây thông bằng gỗ; đế sạc nhiều cổng để bàn; thẻ nhớ microSD chính hãng; ổ cắm điện có công tắc; túi chống sốc laptop.

## Cách chọn listing thật từ Shopee Affiliate

1. Tìm từng cụm sản phẩm trong **Hoa hồng Sản phẩm**, đối chiếu mô tả, ảnh, biến thể, lượt bán, đánh giá, shop và mức hoa hồng hiển thị. Mức hoa hồng rất cao nhưng ít đơn chưa đủ để ưu tiên.
2. Chọn listing có ảnh rõ, tên đọc được, giá/biến thể hợp lý, còn hàng, giao hàng tại Việt Nam. Tránh hàng giả nhãn hiệu, thực phẩm chức năng có tuyên bố chữa bệnh và món điện không rõ thông số/bảo hành.
3. Đối chiếu `shopId + id` và URL với `data/aff/products` để tránh trùng SKU; tránh thêm nhiều listing cùng một công dụng vào cùng bộ sưu tập. Giữ sản phẩm có thể dùng quanh năm ở nhóm chung; gắn dịp khi thật sự liên quan.
4. Dùng **Lấy link** hoặc **Lấy link hàng loạt** của Shopee Affiliate; trang đang giới hạn 100 sản phẩm mỗi lượt. Lưu link sản phẩm đã gắn affiliate, thumbnail thực tế, `affiliateOfferId`, ngày kiểm tra, và mức hoa hồng tại thời điểm kiểm tra. Không tự ghép link hay lấy link tìm kiếm làm link sản phẩm.
5. Thêm vào `data/aff/products` theo schema hiện có (`id`, `shopId`, `thumbnail`, `images`, `name`, `description`, `type`, `group`, `category`, `buyText`, `url`, `editorialId`, `occasionName`, `sourceType`, `affiliateOfferId`, `affiliateCheckedAt`, `commissionRateAtCheck`). Cập nhật `data/occasion-gifts.json` có chọn lọc: mỗi bộ hiện chỉ có 10 vị trí, nên thay món kém phù hợp thay vì tăng cứng lên 20 mà chưa sửa UI/test.
6. Kiểm tra JSON, trùng ID/URL, ảnh, link đến trang sản phẩm, lọc category trên mobile và desktop. Ghi ngày kiểm tra để rà soát lại giá, tồn kho và hoa hồng sau này; các mức này thay đổi theo thời điểm.

## Mốc kiểm tra

Sau từng lô 20–30 sản phẩm: số món có ảnh hợp lệ; số link affiliate mở được; phân bổ category/nhóm; tỷ lệ món trùng công dụng; click ra sàn theo nhóm. Chỉ đưa vào trang các listing đã xác minh, không dùng 200 ý tưởng trong bản kế hoạch như dữ liệu sản phẩm thật.
