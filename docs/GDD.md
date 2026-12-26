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

## Điểm riêng: nấu ăn là thí nghiệm
Không có sẵn công thức. Mỗi nguyên liệu có vài tính chất (ví dụ: phát sáng, ăn mòn, giữ nhiệt) và chỉ lộ ra khi nghiên cứu. Mỗi giống khách hợp và kỵ các tính chất khác nhau. Người chơi tự ghép, thử, rồi ghi vào sổ công thức. Nấu sai có hậu quả vui, như khách đổi màu hoặc bay lơ lửng.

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

## Hiện trạng (v0.4)
Khung tính năng đã chơi được từ đầu đến đoạn kết.

| Phần | Đã có |
|---|---|
| Trạm 3D | Cửa khoang, bàn phân tích, bếp, quầy, máy phát, giường, bảng tin, đồ trang trí. Sàn và tường có vân, cửa sổ nhìn ra vũ trụ, khách quay theo người chơi |
| Dẫn đường | Mũi nhọn vàng nổi trên chỗ làm việc tiếp theo |
| Cài đặt | Âm lượng nhạc, âm lượng tiếng động, độ nhạy góc nhìn |
| Vũ trụ | Lái tàu, nhiên liệu, thiên thạch, xác tàu |
| Hành tinh | Thủy Lam (bơi), Phong Nguyên (nhảy, gió, vực), Dạ Vọng (đèn, pin), Hỏa Diệm (dung nham, mạch lửa, nhiệt) |
| Kinh tế | 14 nguyên liệu thường và 4 nguyên liệu hiếm, 6 tính chất, 5 giống khách, 3 khách mỗi ngày, 5 loại nâng cấp, đơn giao hằng ngày |
| Nấu ăn | Canh lửa để món cháy, vừa chín hoặc hoàn hảo |
| Gắn bó | Tim và chuyện riêng của từng giống khách, 10 thành tựu |
| Công cụ | Xung đuổi thú |
| Trùm | Mỗi hành tinh một con: báo đỏ, lao tới, đuối sức. Chỉ lúc đuối sức xung mới có tác dụng, trúng 3 lần thì ngủ và để lại nguyên liệu hiếm. Sang ngày mới lại thức |
| Hình ảnh | Nhân vật, sinh vật và trùm có hoạt ảnh, vẽ bằng mã |
| Điện thoại | Cần gạt, nút bấm, kéo để nhìn trong trạm, thu nhỏ khung nhìn trên màn hình thấp |
| Sinh tồn | Máu, dưỡng khí, điện trạm, mẫu hỏng qua đêm, mất một nửa đồ khi gục |
| Cốt truyện | 6 manh mối và một đoạn kết |
| Khác | Lưu game, sổ trạm, hướng dẫn, âm thanh |

Mở hành tinh theo số khách đã phục vụ: Phong Nguyên ở 3, Dạ Vọng ở 7, Hỏa Diệm ở 12.

## Chưa làm
- Cân bằng độ khó và giá theo nhận xét chơi thử.
- Tranh vẽ tay và âm thanh thật thay cho hình dựng bằng mã và tiếng tổng hợp.
- Thử trên điện thoại thật (mới thử bằng trình duyệt giả lập).
- Nhiều người chơi, góc nhìn thứ ba, chiến đấu phức tạp, xây thêm khoang.
