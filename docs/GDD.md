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

## Bản chơi thử đầu tiên
- 1 hành tinh (biển sâu), 1 đoạn bay ngắn.
- Trạm gồm bếp, bàn phân tích và quầy.
- 5 nguyên liệu, 3 tính chất, 2 giống khách.
- Đạt khi: người chơi muốn đi thêm chuyến nữa để thử một món mới.

Thứ tự làm:
1. Khung dự án và chuyển cảnh giữa 2D và 3D.
2. Lặn và thu thập.
3. Phân tích và nấu.
4. Phục vụ khách, tiền, lưu game.

## Chưa làm ở bản đầu
Nhiều người chơi, góc nhìn thứ ba, chiến đấu phức tạp, xây thêm khoang.
