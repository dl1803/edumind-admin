# Web Admin · Quy chuẩn giao diện

Trích phần Web Admin của `docs_FE/05_Design_System.md` tại workspace EduMind. Số mục giữ theo tài liệu gốc để đối chiếu. Xem [nghiệm thu Phase 8](phase-8.md) để biết phạm vi đã kiểm tra và các biến thể còn sử dụng.

**Font Web Admin** — `src/app/layout.tsx` nạp Inter và JetBrains Mono bằng `next/font/google` với `latin` và `vietnamese`. Dùng `--font-inter` và `--font-jetbrains-mono`, tránh tải lại bằng CSS.

### 2.3 Type Scale — Web Admin

Các kích thước dưới đây tính bằng px theo thứ tự cỡ chữ / chiều cao dòng. Dùng Inter cho giao diện, JetBrains Mono cho dữ liệu kỹ thuật. Các tên mô tả vai trò chữ, không bắt buộc có utility CSS cùng tên.

| Vai trò | Cỡ / dòng | Độ đậm | Áp dụng |
|---|---|---|---|
| Display | 32 / 40 | 700 | Khối minh họa đăng nhập |
| Page Title | 26 / 34 | 700 | Một h1 cho mỗi trang, dùng `PageHeader` trong khung quản trị |
| Section Heading | 20 / 28 | 600 | Nhóm chính, số trên dải lọc |
| Subsection Heading | 18 / 26 | 600 | Nhóm con, tiêu đề hộp thoại |
| Card Heading | 16 / 24 | 600 | Biểu đồ, nhóm trường |
| Body Large | 16 / 24 | 400 | Nội dung đọc dài |
| Body Default | 14 / 22 | 400 | Mô tả, giá trị nhập |
| Body Medium | 14 / 22 | 500 | Tên đối tượng |
| Table Header | 13 / 20 | 600 | Tiêu đề bảng tích hợp |
| Table Cell | 14 / 22 | 400 | Dữ liệu bảng |
| Input Label | 13 / 20 | 500 | Nhãn trường |
| Button Label | 14 / 20 | 500 | Nút |
| Navigation Label | 14 / 20 | 500 | Menu, tab |
| Caption | 12 / 18 | 400 | Ngày, trợ giúp |
| Status Label | 12 / 18 | 500 | Badge |
| KPI Number | 32 / 40 | 700 | Số chính, dùng `tabular-nums` |
| Mono | 13 / 20 | 400 | Mã, tên tệp kỹ thuật, mốc thời gian |

### 3.2 Grid — Web Admin

| Chiều rộng CSS | Sidebar mặc định | Lề nội dung mỗi bên | Mốc kiểm tra |
|---|---|---|---|
| Từ 1280 px | Mở 240 px | 32 px | 1280, 1440, 1920 |
| 769–1279 px | Thu còn 64 px | 24 px | 1024 |
| Đến 768 px | Overlay 240 px, đóng sẵn, không chiếm cột | 16 px | 768, 390 |

- Nền `#FAF7FD`, mặt thẻ trắng, viền `neutral-200`. Nhịp cách 4 px, khoảng cách nhóm 16–24 px. Nút chính dùng `primary-700` (#7C3AED), hover 800, nhấn 900. Giữ chỉ báo focus rõ trên nền sáng.
- TopBar bám trên, cao tối thiểu 60 px, chứa breadcrumb và tài khoản. Tiêu đề, mô tả và hành động trang nằm trong nội dung. Các thanh lưu cố định lấy độ lệch từ `--sidebar-width`. Chừa khoảng cuối trang để vùng nhập và focus không khuất sau thanh lưu.
- Không giới hạn mọi form ở 800 px. A-04 dùng hai tab chia đều và đề cương trọn chiều ngang. A-11 và A-15 đặt nội dung chính bên trái, thông tin bổ trợ bên phải. Xếp dọc khi hẹp. A-13 giữ hai bước trên cùng trang.
- A-19/A-20 và A-21 chia mỗi cặp tab 50/50 toàn chiều ngang. A-09 tách vùng phát và trình sửa phụ đề, cho phép cuộn riêng. Biểu đồ phải tính lại chiều rộng khi sidebar đổi trạng thái.
- Kiểm tra ở 390 × 480 và mức thu phóng 200%. Nội dung dài được xuống dòng. Chỉ vùng bảng hoặc trình sửa có thể cuộn ngang cục bộ.

#### KPI Card (Web Admin)

Dashboard và Doanh thu có bốn chỉ số riêng theo nguồn dữ liệu. Dùng lưới 4 cột khi đủ chỗ, giảm còn 2 hoặc 1 cột trên màn hẹp. Căn thẳng nhãn, số và chú thích. Thẻ Dashboard bo 12 px, đệm 16 px (20 px ở 2xl), nền chuyển nhẹ về trắng và biểu tượng trong ô 40 px. Phân biệt trạng thái bằng cả chữ và màu.

Giữ nguyên đơn vị, dấu và giá trị 0. Không suy diễn xu hướng khi thiếu dữ liệu. Thông tin video phản ánh tiến trình hiện tại, độc lập với kỳ thống kê. Bốn thẻ A-03 là nút lọc có trạng thái chọn.

#### Sidebar (Web Admin)

Giữ logo EduMind, bốn nhóm và mười đích điều hướng. Đăng xuất nằm trong menu tài khoản. Nút thu/mở nằm ở mép phải phía dưới.

| Thành phần | Quy cách |
|---|---|
| Mục menu | Cao 40 px, bo 8 px, biểu tượng 20 px, khoảng cách 12 px |
| Hiện hành | Nền `primary-100`, chữ `primary-800`, biểu tượng đặc, `aria-current` |
| Mặc định / hover | Chữ `neutral-800`, hover nền `primary-50` và chữ `primary-800` |
| Thu gọn | Giữ tên truy cập, hiện nhãn khi focus hoặc rê chuột |
| Overlay | Mở bằng Enter hoặc Space, chuyển focus vào menu, khóa cuộn nền. Tab và Shift+Tab đi vòng trong menu. Escape đóng và trả focus về nút mở. |

### 4.8 Data Table (Web Admin)

| Biến thể | Quy cách |
|---|---|
| Tích hợp bộ lọc | Khung trắng bo 12 px, viền `neutral-200`. Tiêu đề nền `neutral-50`, chữ 13/20, đậm 600, giữ cách viết tự nhiên. Hàng chọn dùng `primary-50`. |
| Chuẩn ngoài khung tích hợp | Bo 16 px, tiêu đề 12/18 đậm 700 trên `primary-50/20`. |
| Dòng dữ liệu chuẩn | 14/22, cao từ 56 px, tăng chiều cao khi tên dài. Căn tiêu đề theo dữ liệu và dành chỗ cố định cho thao tác. Badge loại và độ khó A-10 dùng chữ. |
| Màn hẹp | Chuyển sang thẻ khi trang hỗ trợ. Nếu giữ bảng, cuộn trong khung đến được cột cuối, không tăng chiều ngang trang. |

Tách tải, rỗng và lỗi. Phân trang, bộ lọc, sắp xếp và chọn nhiều phụ thuộc từng trang. Giữ `CategoryTable` riêng. Không áp kiểu tích hợp cho mọi bảng, kể cả trang kỹ thuật.

#### Web Admin (Toast — góc phải trên)

| Thuộc tính | Nhánh chuẩn | Nhánh tương thích |
|---|---|---|
| Chiều rộng và lề | 360 px, cách mép 24 px | 320 px, cách mép 16 px |
| Nội dung | 12/18, viền trái 4 px theo trạng thái | 14 px, viền hiện có |
| Hàng đợi | Tối đa 3, mới nhất ở trên, tạm dừng khi rê chuột | Thứ tự của kho thông báo, không tự giới hạn 3 |

Giới hạn chiều rộng theo viewport, cho phép xuống dòng, dùng `aria-live="polite"` và nút đóng. `AdminStyleContext` bật nhánh chuẩn ở danh sách và chi tiết học viên cùng Cài đặt. Các bảng tích hợp có thể dùng kiểu chuẩn độc lập. Hộp thoại chuẩn rộng tối đa 400 px, nhánh tương thích giữ ba cỡ sm/md/lg. Khi mở, giữ focus trong hộp thoại và trả về nút gọi khi đóng nếu nút còn trên trang.

### Ghi chú cho các bảng dùng chung

- TopBar chứa điều hướng và tài khoản. Tìm kiếm đặt tại nhóm bộ lọc của trang. Không thêm chip Hỏi AI vào TopBar.
- Trong thanh bên, dùng biểu tượng 20 × 20 px trên nền trắng, mục chọn dùng chữ `primary-800`. Nền nội dung là `#FAF7FD`.
- Tiến trình video có bốn bước theo thứ tự tải lên, xử lý video, tạo phụ đề và đồng bộ AI. Chỉ trình bày trạng thái có căn cứ từ nguồn dữ liệu.
- Hộp thoại chuyên biệt có thể rộng hơn 400 px. Kiểm tra focus, Escape, khóa cuộn nền và khả năng truy cập nút đóng ở mức thu phóng 200%.
