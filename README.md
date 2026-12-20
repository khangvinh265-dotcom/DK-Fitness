# DK Fitness

Ứng dụng web luyện tập **Calisthenics & Gym** toàn diện, chạy 100% trên trình duyệt:

- **86 bài tập Calisthenics & Gym** (có bộ lọc riêng cho **Người mới**), checklist 4 điểm khóa form, lỗi sai & cách sửa, nhịp thở và biến thể dễ/khó.
- **Mô hình 3D giải phẫu tương tác (`assets/js/mannequin3d-pro.js`)**: dựng khối mượt với ánh sáng Studio PBR, dụng cụ thật (tạ đòn, tạ đơn, xà đơn, xà kép, ghế, cáp), 3 chất liệu (`Sứ Titan`, `Đồng KKP`, `Carbon`), mở theo yêu cầu khi cần.
- **Camera AI soi form (`assets/js/ai-coach.js`)**: xử lý 100% cục bộ bằng MediaPipe Pose (không tải video lên mạng), khung căn góc đứng cho người mới, bắt lỗi nhún cầu vai (Shoulder Shrug), chụp ảnh khoảnh khắc sai tư thế và tính rep công bằng khi đẩy/kéo nặng chậm.
- **Trợ lý PT AI (`assets/js/chatbot.js`)**: Hybrid RAG đọc trực tiếp 86 bài tập + chỉ số BMI/TDEE cá nhân + tab **Dạy Bot** tự nạp kiến thức (hỗ trợ xuất/nhập JSON & tùy chọn Gemini API).
- **Lịch tập 4 tuần**, **Dinh dưỡng (BMI/TDEE + 32 thực phẩm)**, **Động lực (32 thẻ lật + thở 64s)**, **Bấm giờ & tích điểm (tượng đồng 6 cấp)** và **Mô phỏng 10 ngày**.

## Thư viện bài tập
- Cả 24 biến thể Calisthenics mới đều có chuyển động 3D và Camera AI. 22 bài đếm lần, Hollow Hold và Tuck L-Sit tính thời gian giữ. Với Archer Push-up và Cossack Squat, mỗi lần trở về giữa tính một lần. Negative Pull-up tính khi kết thúc pha hạ.
- Chọn bài rồi mở **Xem mô hình 3D mẫu** hoặc **Quét camera chỉnh form**. Chọn **Chạy mô phỏng thử** để xem cách phân tích mà không bật webcam. Camera thật cần quyền truy cập, localhost hoặc HTTPS và kết nối mạng để tải MediaPipe. Three.js r149 được đóng gói cùng ứng dụng.
- Đặt máy cố định theo góc gợi ý, giữ tư thế đầu đến hết đếm ngược. Các chỉ số dựa trên hình chiếu 2D và có thể nhiễu, nhất là khi khớp bị che hoặc biên độ nhỏ. Camera không đo trực tiếp chuyển động xương bả vai, lực dây hỗ trợ hoặc tiếp xúc lưng với thảm.
- Chạy `node --test` để kiểm tra thư viện, mô phỏng 24 bài mới và tình huống mất dấu khớp. Các kiểm thử này chưa xác nhận độ chính xác trên người tập thật.
- Chọn hiển thị tên bài bằng **Tiếng Việt** hoặc **English**. Tìm kiếm vẫn nhận cả hai ngôn ngữ, từ khóa không dấu và tên gọi khác như “Australian Pull-up”.
- Bộ lọc tách ngực trên/giữa/dưới và xô/cơ thang theo vùng ưu tiên; cơ phụ được ghi trong chi tiết nhưng không dùng để đưa bài vào kết quả lọc. Đây là các nhãn nhấn mạnh tương đối, không phải bài nào cũng cô lập được một vùng.

## Cấu trúc thư mục

- `index.html` là trang chính.
- `assets/` chứa giao diện (`css`), mã ứng dụng và dữ liệu (`js`), ảnh (`images`) và Three.js (`vendor`).
- `tests/` chứa kiểm thử tự động.
- `releases/` chứa các bản ZIP khi đóng gói.

Khi triển khai web, giữ `index.html` và thư mục `assets/` cạnh nhau.

## Chạy cục bộ

```powershell
python -m http.server 8765
```

Sau đó mở `http://localhost:8765/` trên trình duyệt (mặc định vào mục **Tổng quan**).

## Nhóm thực hiện
- Phạm Trần Quốc Khánh
- Trương Ngọc Vĩnh Khang
