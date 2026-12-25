# AquaAI - Hệ Thống Phân Tích & Dự Đoán Chất Lượng Nước Bằng Trí Tuệ Nhân Tạo

Giao diện Frontend hiện đại, chuyên nghiệp dành cho hệ thống **Giám Sát, Phân Tích & Dự Đoán Chất Lượng Nước** dựa trên tiêu chuẩn **QCVN 01-1:2018/BYT** và **WHO**.

---

## 🌟 Tính Năng Nổi Bật

1. **Dashboard Điều Hành Trung Tâm (Executive Overview)**:
   - Thẻ KPI thời gian thực: Điểm WQI trung bình, Tỷ lệ an toàn nguồn nước, Trạng thái trạm trực tuyến, Cảnh báo tức thời.
   - Biểu đồ xu hướng WQI & Độ đục thời gian thực (Real-time Streaming Chart).
   - Thang đánh giá quy chuẩn WQI 5 cấp độ (Rất tốt, Tốt, Trung bình, Kém, Ô nhiễm nguy hại).
   - Danh sách trạm quan trắc trọng điểm và lịch sử kiểm tra gần nhất.

2. **Dự Đoán Chất Lượng Nước AI Đơn Mẫu (Single Sample Inference)**:
   - Form nhập liệu thông minh 9 thông số hóa lý: `pH`, `Độ cứng (Hardness)`, `Chất rắn hòa tan (TDS)`, `Chloramines`, `Sulfate`, `Độ dẫn điện (Conductivity)`, `Carbon hữu cơ (TOC)`, `Trihalomethanes (THMs)`, `Độ đục (Turbidity)`.
   - Thanh trượt tương tác đồng bộ 2 chiều với ô nhập số, tự động đổi màu cảnh báo vi phạm.
   - Thang đo ước tính WQI trực tiếp tức thì (Live Gauge Meter).
   - 5 Bộ kịch bản mẫu nạp nhanh 1-click (Nước máy sinh hoạt, Nước ngầm nhiễm phèn, Nước thải công nghiệp, Nước suối tự nhiên, Nước hồ sau mưa).

3. **Cửa Sổ Kết Quả Phân Tích Chi Tiết (AI Verdict Modal)**:
   - Đánh giá khả năng uống được: **AN TOÀN ĐỂ SỬ DỤNG** hoặc **NGUY CƠ Ô NHIỄM - KHÔNG ĐẠT**.
   - Biểu đồ **Radar Chart 9 trục** đối soát trực quan mẫu nước với vùng phong bì tiêu chuẩn QCVN.
   - Phân tích đóng góp từng đặc trưng (SHAP Feature Breakdown).
   - Đề xuất giải pháp kỹ thuật cụ thể (Lọc RO, trao đổi ion làm mềm nước, hạt nâng pH Corosex, cột than hoạt tính khử THMs, keo tụ PAC).
   - Hiệu ứng pháo hoa khi mẫu nước đạt chuẩn an toàn cao.
   - Hỗ trợ In phiếu kết quả và Tải file JSON.

4. **Dự Đoán Hàng Loạt Qua Tệp CSV (Batch Processing Mode)**:
   - Kéo & thả tệp tin `.csv` chứa nhiều mẫu nước.
   - Nút nạp nhanh 10 mẫu dữ liệu thực tế có sẵn để kiểm thử không cần chuẩn bị file.
   - Thanh tiến trình phân tích tự động (Progress Pipeline).
   - Bảng kết quả tổng hợp có bộ lọc: Tất Cả, An Toàn, Ô Nhiễm.
   - Xuất dữ liệu kết quả ra file CSV chuẩn.

5. **Giám Sát 5 Trạm Quan Trắc IoT Thực Địa (Live Telemetry)**:
   - Giả lập luồng dữ liệu cảm biến nhảy liên tục mỗi 3.5 giây.
   - Thẻ trạm: Sông Sài Gòn, Nhà máy Nước Thủ Đức, Hồ Tây Hà Nội, Sông Đồng Nai, Sông Hương.
   - Nút chuyển nhanh dữ liệu cảm biến sang phân tích AI chuyên sâu.

6. **Phân Tích Đa Chiều & Xu Hướng (Analytics)**:
   - Biểu đồ Doughnut phân bố chất lượng nước toàn mạng lưới.
   - Biểu đồ Bar Chart độ nhạy cảm và tầm quan trọng của các đặc trưng (Feature Importance).
   - Biểu đồ diễn biến WQI 6 tháng gần nhất giữa các lưu vực.

7. **Nhật Ký Lịch Sử & Kiểm Toán (History & Audit Log)**:
   - Tìm kiếm nhanh theo mã kiểm tra hoặc địa điểm lấy mẫu.
   - Bộ lọc trạng thái An toàn / Nguy hại.
   - Xem lại phiếu phân tích chi tiết bất kỳ lúc nào.
   - Xuất toàn bộ lịch sử ra file CSV và in báo cáo.

8. **Trung Tâm Cảnh Báo (Alerts Center)**:
   - Chuông thông báo hiển thị số lượng sự cố chưa đọc.
   - Phân loại cảnh báo theo mức độ: Nguy hiểm (Đỏ), Cảnh báo (Vàng), Thông tin (Xanh).

---

## 📁 Cấu Trúc Thư Mục & Tách File Rõ Ràng

Dự án tuân thủ nghiêm ngặt nguyên tắc **Separation of Concerns (Mỗi file một nhiệm vụ duy nhất)**:

```
Ai_Phan_tich_nuoc/
├── index.html                      # Khung trang chính SPA, nạp CDN và chứa các section
├── server.py                       # Máy chủ HTTP Python cục bộ (chống CORS, tự mở trình duyệt)
├── start.bat                       # File chạy nhanh 1-click cho Windows
├── README.md                       # Tài liệu hướng dẫn sử dụng và kiến trúc
├── assets/
│   └── sample_water_data.csv       # File dữ liệu CSV mẫu để test chức năng hàng loạt
├── css/
│   ├── main.css                    # Biến màu sắc Deep Ocean, Typography, Scrollbar, Reset
│   ├── layout.css                  # Hệ thống Grid, Sidebar, Header, Responsive breakpoints
│   ├── components.css              # Glassmorphism cards, Buttons, Sliders, Badges, Modals
│   └── animations.css              # Keyframes sóng nước, radar xoay, hiệu ứng phát sáng
└── js/
    ├── config.js                   # Tiêu chuẩn QCVN/WHO, 9 thông số, presets, danh sách trạm
    ├── state.js                    # Quản lý State toàn cục & EventBus phát/nhận sự kiện
    ├── app.js                      # Controller chính, điều phối router và khởi tạo hệ thống
    ├── services/
    │   ├── aiEngine.js             # Thuật toán tính WQI, ML Potability classification & Khuyến nghị
    │   ├── sensorService.js        # Giả lập luồng dữ liệu cảm biến IoT thời gian thực
    │   ├── storageService.js       # Quản lý lưu trữ LocalStorage & nạp dữ liệu mẫu ban đầu
    │   └── reportService.js        # Xuất file CSV, JSON và in báo cáo
    └── components/
        ├── navbar.js               # Thanh điều hướng trên, đồng hồ, nút bật/tắt IoT stream
        ├── sidebar.js              # Menu điều hướng các tab chức năng chính
        ├── dashboardView.js        # Màn hình Dashboard tổng quan & KPI
        ├── predictionView.js       # Màn hình Form nhập liệu & dự đoán AI đơn mẫu
        ├── resultModal.js          # Cửa sổ kết quả dự đoán chi tiết (Radar Chart, SHAP)
        ├── batchView.js            # Màn hình phân tích hàng loạt tệp CSV
        ├── stationsView.js         # Màn hình giám sát các trạm quan trắc IoT trực tuyến
        ├── analyticsView.js        # Màn hình biểu đồ phân tích chuyên sâu
        ├── historyView.js          # Màn hình nhật ký lịch sử & bộ lọc tìm kiếm
        └── alertsModal.js          # Cửa sổ trung tâm danh sách cảnh báo sự cố
```

---

## 🚀 Hướng Dẫn Khởi Chạy

### Cách 1: Chạy Bằng File Tự Động (Khuyên Dùng Trên Windows)
- Nhấp đúp chuột vào tệp **`start.bat`**.
- Trình duyệt web của bạn sẽ tự động mở trang web tại địa chỉ: `http://localhost:8080`.

### Cách 2: Chạy Qua Lệnh Python
Mở Terminal/PowerShell tại thư mục dự án và chạy:
```powershell
python server.py
```

### Cách 3: Mở Trực Tiếp Trình Duyệt
- Mở trực tiếp file `index.html` bằng Google Chrome, Microsoft Edge hoặc Opera.

---

## 🛠️ Công Nghệ Sử Dụng

- **Ngôn ngữ**: HTML5 Semantic, Modern CSS3, Modular JavaScript (ES6+).
- **Frameworks & Thư viện**:
  - **Tailwind CSS v3**: Thiết kế giao diện Glassmorphism Dark Theme phong cách cao cấp.
  - **Chart.js**: Vẽ biểu đồ Radar, Line Chart biến thiên, Doughnut phân bổ, Bar Chart tầm quan trọng đặc trưng.
  - **Lucide Icons**: Bộ icon hiện đại, đồng bộ.
  - **Canvas Confetti**: Hiệu ứng chúc mừng trực quan.
- **Tiêu chuẩn môi trường tích hợp**:
  - Quy chuẩn Kỹ thuật Quốc gia về Chất lượng Nước sạch sinh hoạt: **QCVN 01-1:2018/BYT**.
  - Hướng dẫn chất lượng nước uống của Tổ chức Y tế Thế giới (**WHO**).
