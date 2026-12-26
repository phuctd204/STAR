# STAR: bản thiết kế game (v0.1)

Tên tạm: STAR. Bản nháp để thống nhất hướng làm, mọi con số sẽ chỉnh sau khi chơi thử.

## Một câu
Bạn điều hành một trạm không gian cũ, đi khắp các hành tinh lấy nguyên liệu, nghiên cứu chúng và nấu cho những thực khách ngoài hành tinh.

## Vòng chơi
Một ngày gồm ba phần:

| Phần | Góc nhìn | Việc làm |
|---|---|---|
| Thám hiểm | 2D | Lái tàu, đổ bộ, thu thập mẫu vật và nguyên liệu |
| Nghiên cứu | 3D thứ nhất | Phân tích mẫu, mở công thức và trang bị |
| Mở quán | 3D thứ nhất | Nấu, phục vụ, nghe chuyện của khách |

Cách ba phần nuôi nhau:
- Thám hiểm cho mẫu vật.
- Nghiên cứu cho biết món nào ăn được, ai dị ứng, và chế được trang bị gì.
- Quán cho tiền và tin tức để tới hành tinh mới.

## Điểm riêng: học món từ nghiên cứu
Mỗi nguyên liệu có vài tính chất (ví dụ: phát sáng, ăn mòn, giữ nhiệt), chỉ lộ ra khi nghiên cứu. Phân tích đủ nguyên liệu của một món thì món đó hiện trong sách công thức. Món càng dùng nguyên liệu hiếm càng nhiều bước canh lửa và giá càng cao. Giao sai món hoặc món cháy có hậu quả vui, như khách đổi màu hoặc bay lơ lửng.

## Sinh tồn
- Trạm cần điện và dưỡng khí. Tàu cần nhiên liệu.
- Ngoài hành tinh có máu và dưỡng khí. Gục thì mất một phần đồ thu được.
- Mẫu vật để lâu sẽ hỏng, nên phải chọn: đem nghiên cứu hay đem nấu.

## Thế giới
Một hệ sao với bản đồ cố định. Ba hành tinh đầu:

| Hành tinh | Luật riêng | Mối nguy |
|---|---|---|
| Biển sâu | Bơi, canh dưỡng khí | Áp suất, thú săn mồi |
| Trọng lực yếu | Nhảy xa, dễ trôi | Vực, gió |
| Nửa tối | Cần đèn | Sinh vật sợ hoặc bị hút bởi ánh sáng |

Nguyên liệu lấy từ thực vật, nấm, khoáng và thú không có tri giác. Loài có tri giác là khách, không phải món ăn.

## Cốt truyện (đề xuất)
Sinh vật trên các hành tinh đang biến đổi bất thường. Thực khách mang đến từng mảnh thông tin, còn phòng nghiên cứu ghép chúng lại. Người trông trạm trước bạn đã biến mất khi đang tìm câu trả lời.

## Công nghệ (đề xuất)
- TypeScript và Vite.
- Phaser cho phần 2D, Three.js cho trạm 3D.
- Giao diện (sổ công thức, kho) bằng HTML và CSS.
- Đồ họa low-poly và tài nguyên giấy phép CC0 trong giai đoạn đầu.
- Lưu game trên trình duyệt, chơi đơn.

## Hiện trạng (v0.7)
Khung tính năng đã chơi được từ đầu đến đoạn kết.

| Phần | Đã có |
|---|---|
| Trạm 3D | Cửa khoang, bàn phân tích (vòm mẫu vật, hai bàn máy, ba màn hình), bếp (chảo, nồi, chụp hút, kệ gia vị), máy phát, giường, bảng tin khung gỗ, vườn thủy canh. Tên vật dụng là chữ viền, không có nền |
| Dây chuyền món | Bếp nằm cạnh cửa khoang phục vụ. Món nấu xong chạy băng chuyền xuyên tường sang bàn đóng gói: đặt vào hộp, đậy nắp, dán tem. Người chơi cầm hộp đưa cho khách |
| Uy tín | 1 đến 5 sao theo số món giao đúng. Sao và chuỗi đúng món cộng thêm tiền boa. Mỗi ngày một món được trả gấp rưỡi. Trước khi ngủ có bảng tổng kết ngày |
| Đồ uống | Cứ cách một khách lại có người gọi thêm một trong ba loại nước. Rót ở máy đồ uống, khóa vòi đúng vạch: thêm 6 xu boa, thật chuẩn thêm 4 xu nữa |
| Nhà phê bình | Ngày chia hết cho 5, vị khách đầu tiên chấm quán: đúng món uy tín tăng gấp đôi, sai món hoặc xin khất mất 3 |
| Bỏ món | Ở quầy hoặc ở bếp, bấm hai lần. Mất nguyên liệu và chuỗi đúng món |
| Ca đầu tiên | Ngày 1 có danh sách việc cần làm ở góc màn hình |
| Vườn | 2 đến 4 chậu (mở thêm: 50, 90 xu). Trồng 1 mẫu thường, qua đêm hái 3, không bị hỏng |
| Bản đồ | Trong sổ trạm: vị trí hành tinh, vùng chắn, nguyên liệu đã gặp |
| Khoang phục vụ | Phòng riêng, quầy quay ra vũ trụ. Khách lái tàu đến, đỗ xếp hàng cạnh cửa khoang, bước vào gọi món, nhận món rồi trả tiền và rời đi. Màn hình ở quầy hiện tên món, nguyên liệu và giá. Đồ trang trí đặt ở khoang này |
| Món ăn | 18 món có tên và công thức cố định, mỗi món 2 đến 4 nguyên liệu. Biết sẵn 3 món, các món khác mở trong sách công thức khi đã phân tích đủ nguyên liệu. Chỉ món đúng phiếu mới được trả tiền |
| Giao diện | Bảng kiểu thiết bị của trạm, sách công thức và phiếu gọi món trên giấy. Xu, điện, ngày, khách và kho hiển thị bằng ký hiệu |
| Dẫn đường | Mũi nhọn vàng nổi trên chỗ làm việc tiếp theo, kèm phiếu việc ở góc màn hình |
| Cài đặt | Âm lượng nhạc, âm lượng tiếng động, độ nhạy góc nhìn |
| Vũ trụ | Lái tàu, nhiên liệu, thiên thạch, xác tàu, ba vùng nguy hiểm che ba hành tinh xa |
| Nâng cấp tàu | Khiên thiên thạch (60 xu) để tới Phong Nguyên, Ra-đa tinh vân (160) để tới Dạ Vọng, Vỏ chịu nhiệt (320) để tới Hỏa Diệm. Lắp theo thứ tự |
| Hành tinh | Thủy Lam (bơi), Phong Nguyên (nhảy, gió, vực), Dạ Vọng (đèn, pin), Hỏa Diệm (dung nham, mạch lửa, nhiệt) |
| Kinh tế | 14 nguyên liệu thường và 4 nguyên liệu hiếm, 6 tính chất, 7 giống khách, 3 khách mỗi ngày, 6 loại nâng cấp (thêm bếp từ để vạch canh lửa chạy chậm), đơn giao hằng ngày |
| Nấu ăn | Canh lửa để món cháy, vừa chín hoặc hoàn hảo |
| Gắn bó | Tim và chuyện riêng của từng giống khách, 13 thành tựu |
| Công cụ | Xung đuổi thú |
| Trùm | Mỗi hành tinh một con: báo đỏ, lao tới, đuối sức. Chỉ lúc đuối sức xung mới có tác dụng, trúng 3 lần thì ngủ và để lại nguyên liệu hiếm. Sang ngày mới lại thức |
| Hình ảnh | Nhân vật, sinh vật và trùm có hoạt ảnh, vẽ bằng mã |
| Điện thoại | Cần gạt, nút bấm, kéo để nhìn trong trạm, thu nhỏ khung nhìn trên màn hình thấp |
| Sinh tồn | Máu, dưỡng khí, điện trạm, mẫu hỏng qua đêm, mất một nửa đồ khi gục |
| Cốt truyện | 6 manh mối và một đoạn kết |
| Khác | Lưu game, sổ trạm, hướng dẫn, âm thanh |

## Chưa làm
- Cân bằng độ khó và giá theo nhận xét chơi thử.
- Tranh vẽ tay và âm thanh thật thay cho hình dựng bằng mã và tiếng tổng hợp.
- Thử trên điện thoại thật (mới thử bằng trình duyệt giả lập).
- Nhiều người chơi, góc nhìn thứ ba, chiến đấu phức tạp, xây thêm khoang.
