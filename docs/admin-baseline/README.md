# EduMind Admin · Mốc đối chiếu Phase 0

Nguồn `fa31d9ffa34200531073191a018f759e113e4be1` · 18/12/2026 · Kế hoạch `2026-12-18-edumind-web-admin-ui-redesign.md` (§2.5, §4, §6, DRAFT / NEEDS-REVIEW).

Dùng [ảnh gốc](before/), [nhật ký](before/requests.json) và [cách chạy lại](#replay) để phân biệt lỗi có sẵn với thay đổi sau khi sửa JSX. Tất cả ảnh chụp từ bản production chạy cục bộ bằng Edge 159.0.4402.55, Playwright 1.62.1. **Chưa xác minh backend, phân quyền máy chủ, media, đồng bộ AI hay UAT.** Chưa duyệt thiết kế.

## 0.1 · Đối chiếu URL và ảnh

Các hàng mặc định dùng 1440 × 900, sidebar mở theo breakpoint của ứng dụng. Ảnh là vùng nhìn đầu tiên. Node tham chiếu chép theo §6 của kế hoạch, chọn biến thể gần nhất cho mỗi URL. Redirect dùng node của trang đích. Trang kỹ thuật không có frame nghiệp vụ. Cột cuối là tiêu chí so sánh cho đợt sau. Ảnh chỉ chứng minh trạng thái đã mở.

Mỗi URL tương ứng một `page.tsx` dưới `src/app/(dashboard)`, trừ `/`, `/login` và `/ui-demo` nằm trực tiếp dưới `src/app`. Dùng `?videoId=v1` cho pipeline và transcript. Các ID khác nằm trong cột đầu vào. Mặc định dùng phản hồi API giả lập trong trình duyệt. A-10–13 dùng thêm mock có sẵn cho câu hỏi và bài tập. Login, guard và redirect dùng chính ứng dụng với phiên giả hoặc trình duyệt trống.


### 26 route nghiệp vụ

| URL | Màn · node Figma | Đầu vào và trạng thái | Trước | Điểm tốt | Cần rà khi đổi UI | Hành vi phải giữ và tiêu chí đạt |
|---|---|---|---|---|---|---|
| `/login` | A-01 · [8:2737](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-2737) | Khách, xóa email điền sẵn | [ảnh](before/01.png) | Form gọn | Tránh lặp logo khi thu nhỏ | Giữ redirect và lỗi theo phản hồi. Một lần gửi cho mỗi lần xác nhận |
| `/dashboard` | A-02 · [8:3638](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-3638) | 4 KPI, 2 ngày, 1 video | [ảnh](before/02.png) | Có liên kết từ KPI | Chừa chỗ cho nhãn dài | KPI và pipeline tải độc lập, giữ liên kết và đơn vị |
| `/courses` | A-03 · [8:5867](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-5867) | 24 khóa, trang 1 | [ảnh](before/03.png) | Có số liệu theo trạng thái | CTA hẹp và thanh chọn nổi | Giữ ID, query và điều kiện xóa. Tên dài không che thao tác |
| `/courses/new` | A-04 · [8:17017](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-17017) | Tạo mới, chưa nhập | [ảnh](before/04-new.png) | Thông tin và đề cương tách tab | Giảm khoảng trống form | Giữ validation và trình tự tạo. Chuyển tab không mất dữ liệu |
| `/courses/[id]/edit` | A-04 · [8:17477](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-17477) | crs-01, 1 chương | [ảnh](before/04-edit.png) | Có dữ liệu ban đầu | Thanh lưu dễ che cuối form | Giữ ID và thứ tự chương, bài. Không mất nháp khi đổi tab |
| `/courses/[id]` | A-05 · [8:20437](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-20437) | crs-01, tổng quan | [ảnh](before/05.png) | Có tab nội dung | Ưu tiên checklist xuất bản | Giữ điều kiện xuất bản. Xem chi tiết không ghi dữ liệu |
| `/categories` | A-06 · [8:22598](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-22598) | cat-1, có khóa | [ảnh](before/06.png) | Có số khóa | Đưa lý do chặn xóa gần thao tác | Giữ slug, sort và điều kiện xóa. Không dựng ngày còn thiếu |
| `/videos` | A-07 · [8:4493](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-4493) | v1, đã xử lý | [ảnh](before/07.png) | Phân biệt trạng thái | Cột tên dài cần co giãn | Bảo toàn query, trạng thái và đích chứa đúng videoId |
| `/videos/upload` | A-08.1 · [8:7817](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-7817) | Chưa chọn tệp | [ảnh](before/08-upload.png) | Có vùng chọn tệp | Tránh cảm giác modal trên trang trống | Giữ validate, resume và progress. Không khởi tạo upload khi thiếu dữ liệu |
| `/videos/pipeline` | A-08.2 · [8:11101](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-11101) | v1, processing → completed | [ảnh](before/08-pipeline-poll.png) | Có lịch sử | Làm rõ bước đang chạy | Giữ polling và thao tác theo trạng thái. Dừng sau completed |
| `/videos/transcript` | A-09 · [8:19658](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-19658) | v1, v2, hai đoạn, thiếu preview | [ảnh](before/09.png) | Vẫn duyệt được lời thoại | Giảm cuộn ngang khi sửa | Giữ nháp, mốc, xung đột. Sửa chữ phải xác nhận trước PUT |
| `/questions` | A-10 · [8:28606](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-28606) | Mock 40 câu | [ảnh](before/10.png) | Có lọc | Cân chiều rộng cột nội dung | Giữ ID, lọc và chặn xóa câu đang dùng |
| `/questions/new` | A-11 · [8:32416](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-32416) | Mock, một đáp án | [ảnh](before/11-new.png) | Chọn loại rõ | Tối ưu khoảng trống giữa các nhóm | Giữ key đáp án. Preview không gửi lệnh lưu |
| `/questions/[id]/edit` | A-11 · [8:33170](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-33170) | Mock qst-01 | [ảnh](before/11-edit.png) | Có nội dung cũ | Cảnh báo khi đổi loại cần dễ thấy | Giữ xác nhận đổi loại và dữ liệu nếu hủy |
| `/exercises` | A-12 · [8:39180](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-39180) | Mock 18 bài | [ảnh](before/12.png) | Có loại bài | Rút gọn vùng lọc | Giữ truy vấn và ID điều hướng. Không đổi nghĩa giá trị 0 |
| `/exercises/new` | A-13 · [8:40694](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-40694) | Mock, sau bài học | [ảnh](before/13-new.png) | Tách cấu hình và danh sách | Hạn chế cuộn khi chọn câu | Giữ phụ thuộc khóa và bài. Không thêm câu trùng |
| `/exercises/[id]/edit` | A-13 · [8:41179](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-41179) | Mock exr-02 | [ảnh](before/13-edit.png) | Thấy câu đã chọn | Làm rõ trường không sửa được | Giữ thứ tự ID, loại và giới hạn. Không phát sinh xóa |
| `/instructors` | A-14 · [8:24609](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-24609) | i1 đang cộng tác | [ảnh](before/14.png) | Có số khóa | Chú ý trạng thái dài | Giữ ID, điều kiện xóa và xác nhận. Hủy không gửi lệnh |
| `/instructors/new` | A-15 · [8:30126](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-30126) | Form trống | [ảnh](before/15-new.png) | Có chọn ảnh | Cân các nhóm thông tin | Giữ kiểm tra tệp và FormData. Không lưu khi sai |
| `/instructors/[id]/edit` | A-15 · [8:30478](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-30478) | i1, thiếu ảnh | [ảnh](before/15-edit.png) | Nạp được hồ sơ | Tránh nhảy bố cục lúc tải | Giữ ID, pending và khóa ghi khi mock. Đúng hồ sơ sau tải |
| `/students` | A-16 · [8:34882](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-34882) | s1 đã xác thực | [ảnh](before/16.png) | Có trạng thái | Tránh che hành động khóa | Giữ guard role và status. Không suy diễn quyền từ giá trị thiếu |
| `/students/[id]` | A-17 · [8:41733](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-41733) | s1, tab tài khoản | [ảnh](before/17.png) | Có bốn KPI | Giữ tab dễ thấy khi thu nhỏ | Giữ nguồn từng tab và ID. Xem không cập nhật hồ sơ |
| `/revenue` | A-18 · [8:43946](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-43946) | 1 giao dịch, có ngày bằng 0 | [ảnh](before/18.png) | Tách bảng và biểu đồ | Phân biệt lỗi từng vùng | Giữ kỳ, tiền, phân trang và cách map thiếu. Không gửi khoảng ngày ngược |
| `/reports/learning` | A-19 · [8:46007](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-46007) | 1 khóa, một phần dữ liệu | [ảnh](before/19.png) | Các nhóm số liệu riêng | Làm rõ phạm vi lọc | Giữ nguồn live và mock riêng. Không thêm request lọc khóa |
| `/reports/ai` | A-20 · [8:47366](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-47366) | 1 câu hỏi phổ biến | [ảnh](before/20.png) | Có chi tiết nguồn | Tránh tràn nội dung dài | Giữ ngày, nguồn, timestamp và render dạng text |
| `/settings` | A-21 · [8:49585](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-49585) | Hai tab, mở AI | [ảnh](before/21.png) | Có hướng dẫn đơn vị | Footer dễ chiếm chỗ ở màn hẹp | Giữ tab, focus, 403 và dirty-only. Chỉ gửi khóa thực sự đổi |

### 3 redirect

| URL | Màn · node Figma | Đầu vào và trạng thái | Trước | Điểm tốt | Cần rà khi đổi UI | Hành vi phải giữ và tiêu chí đạt |
|---|---|---|---|---|---|---|
| `/` | Đích A-02 · [8:3638](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-3638) | Phiên giả → /dashboard | [ảnh](before/root.png) · [khách](before/root-guest.png) | Đích rõ | Kiểm tra khi hết phiên | Giữ redirect gốc. Khách đến login kèm đường dẫn gốc |
| `/courses/categories` | Đích A-06 · [8:22598](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-22598) | Phiên giả → /categories | [ảnh](before/alias.png) · [khách](before/alias-guest.png) | Liên kết cũ còn dùng được | Tránh nhân đôi giao diện | Giữ alias. Chỉ tải một trang danh mục |
| `/reports` | Đích A-19 · [8:46007](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-46007) | Phiên giả → /reports/learning | [ảnh](before/reports.png) · [khách](before/reports-guest.png) | Có đích mặc định | Không che tab AI | Giữ redirect. Đường dẫn /reports/ai vẫn mở trực tiếp |

### 2 trang kỹ thuật

| URL | Màn · node Figma | Đầu vào và trạng thái | Trước | Điểm tốt | Cần rà khi đổi UI | Hành vi phải giữ và tiêu chí đạt |
|---|---|---|---|---|---|---|
| `/ui-demo` | Không có node riêng | Khách, production | [ảnh](before/demo.png) | Có guard production | Dễ nhầm ngoại lệ với quyền truy cập | Giữ ngoại lệ middleware và notFound. Không vào menu |
| `/dev/data-table` | Không có node riêng | Phiên giả, production | [ảnh](before/table.png) · [khách](before/table-guest.png) | Có guard production | Dễ nhầm với demo công khai | Giữ guard và notFound. Khách đi login, không thêm menu |

## 0.2 · Dữ liệu và đối chiếu hình ảnh

Mỗi ca dùng một ngữ cảnh trình duyệt mới, cố định 10:00 ngày 18/12/2026 tại Asia/Ho_Chi_Minh, vi-VN, DPR 1, giao diện sáng, Inter và JetBrains Mono của bản build. Không đổi sidebar bằng tay. Ở chiều rộng từ 1280 px sidebar rộng 256 px, dưới đó là 64 px. Giữ nguyên chiều cao 900 px.

| Ca | Ảnh và node §6 | Cách đọc kết quả |
|---|---|---|
| A-03 dài | [24 khóa](before/03.png) · [chọn một](before/03-selected.png) `8:6322` | 8 khóa mỗi trạng thái, 10 dòng/trang, tên đầu dài. Kiểm tra cột tên, ID và thanh thao tác nổi. |
| A-03 trống và lỗi | [0 khóa](before/03-empty.png) `8:7124` · [500](before/03-error.png) `8:7453` | Phân biệt rỗng với lỗi. Khi GET khóa học đều trả 500, danh sách và bốn truy vấn đếm mỗi loại thử hai lần, danh mục thành công một lần. |
| A-18 thiếu dữ liệu | [đủ](before/18.png) · [thiếu](before/18-partial.png) `8:43946` | Giữ giao dịch và KPI. Ngày 17 có giá trị 0, ngày 18 bỏ trường `value` thay cho 120000. Mapper hiện trả 0 khi thiếu. Không có frame riêng cho thiếu điểm dữ liệu. |
| A-09, A-21 | [sửa lời](before/09-edit.png) `8:19867` · [đổi thời hạn](before/21-edit.png) `8:48554` · [403](before/21-denied.png) `8:49236` | Hai đoạn, không có nguồn phát. Cài đặt mở AI trước, đổi sang thanh toán. Khi GET trả 403 cả hai lần, không thấy form. |

**Đối chiếu hẹp** · A-03 trang 11 có [1920](before/03-1920.png) `8:50779`, [1280](before/03-1280.png) `8:51001`, [1024](before/03-1024.png) `8:51223`, [768](before/03-768.png) `8:51434` và [390](before/03-390.png) `8:51660`. Ở 390, breadcrumb đè lên nút danh mục và chữ trên CTA xuống nhiều dòng. Sau khi đổi UI, cần đọc được từng nhãn và bấm riêng từng nút. [A-09 ở 768](before/09-768.png) có hai đoạn nằm dưới thông tin bài, cần giữ khả năng chọn đoạn và sửa. [A-21 ở 390](before/21-390.png) bị cắt mép phải của tab và nút lưu, cần nhìn trọn thao tác khi thu hẹp.

## 0.3 · Nhật ký hành vi

[requests.json](before/requests.json) lưu URL cuối và các sự kiện theo thứ tự. Mỗi dòng sự kiện gồm bước, loại hoặc method, đường dẫn kèm query, HTTP status và payload nếu có. Đường dẫn API bỏ tiền tố `/api`. Không đếm tệp tĩnh hoặc prefetch của Next. Không ghi header, cookie hay lời thoại. Các GET đồng thời có thể đổi thứ tự. Mọi lệnh ghi dưới đây kết thúc trong bộ giả lập cục bộ.

| Luồng và thao tác | Request và chuyển hướng | Trong lúc chờ, kết quả và điều bị chặn |
|---|---|---|
| A-03 mở | 6 GET. Một `/courses?page=1&page_size=10&sort_by=newest`, một `/categories`, bốn `/courses?page_size=1&sort_by=newest` với `status` lần lượt vắng mặt, `published`, `draft`, `hidden` | Hiện 10 dòng. Không tự ghi. |
| Tìm bằng một lần nhập `1` | `router.replace` đến `/courses?search=1`, 1 GET `/courses?page=1&page_size=10&search=1&sort_by=newest` | Chọn crs-01 có 3 học viên → mở xóa hàng loạt → hủy. Không có nút xóa vĩnh viễn, không DELETE, không PUT. |
| Xác nhận ẩn một lần | 1 PUT multipart `/admin/courses/crs-01`, chỉ trường `status=hidden`. Sau 200, lặp GET danh sách đang lọc và 4 GET đếm. Tổng 12 GET, 1 PUT | Chờ phản hồi bằng cách giữ PUT. Nút xác nhận vẫn bật. Sau thành công đóng dialog, bỏ chọn, giữ URL tìm kiếm. |
| A-09 mở | 1 GET `/admin/pipeline/v1/status` rồi 1 GET `/admin/lessons/les-01/transcript`. URL `/videos/transcript?videoId=v1` | Không gọi HTTP lấy lịch sử ở cấu hình này. Lưu bị khóa khi chưa sửa. |
| Sửa chữ đoạn đầu | Chờ xác nhận đồng bộ rồi 1 PUT `/admin/transcripts/t1`. Body chỉ có `segments[]` gồm `start,end,text` cho 0–10 và 10–20 giây, giữ đúng thứ tự | Trước xác nhận 0 PUT. Đang lưu thì nút bị khóa. Sau 200 tải lại đúng hai GET trên, hiện chữ mới và thoát sửa. Tổng 4 GET, 1 PUT, URL giữ nguyên. |
| A-21 mở, đổi tab và thử 0 phút | 1 GET `/admin/settings`, URL `/settings` | Không đổi thì nút lưu bị khóa. Đổi tab không gọi API, 0 phút bị chặn trước PUT. |
| Đổi 15 thành 20 phút | 1 PUT `/admin/settings` với `{"settings":{"order_ttl_seconds":1200}}`, rồi 1 GET cùng đường dẫn | Chỉ gửi khóa đổi, ô chỉ đọc và nút bị khóa khi chờ. Sau 200 hiện 20 phút. Tổng 2 GET, 1 PUT, không chuyển trang. |

**Polling** · Sau khi mở xong, quan sát 11 giây mỗi ca A-03, A-09 và A-21, không phát sinh thêm request. Hai GET lặp của A-09 đến từ việc làm mới sau lưu. Timer 250 ms trong player chỉ cập nhật vị trí khi phát và được dọn khi ngừng hoặc unmount. Fixture không phát video thật.

Đối chứng A-08.2 dùng cùng `v1`. Trong hai khoảng 11 giây, GET `/admin/pipeline/v1/status` lúc mở trả `processing`, lần kế sau khoảng 10 giây trả `completed`, không có lần thứ ba. Theo `usePipelineStatus` và `isPipelineActive`, chỉ `uploading`, `uploaded`, `processing` mới lặp 10.000 ms, không lặp khi tab chạy nền. Thiếu ID không bật query. Các nhánh ngoài processing → completed ở đây là đối chiếu mã.

**Điều hướng** · Có phiên, ba URL chuyển tới đích ghi trong bảng, lần tải tài liệu đầu trả 200. Không có phiên, ba URL và `/dev/data-table` nhận 307 rồi 200 tại `/login?redirect=<đường dẫn đã mã hóa>`. Khách mở được `/ui-demo` qua middleware. Cả hai trang kỹ thuật đều hiển thị 404 trong production dù HTTP tài liệu là 200.

**Lỗi đã có ở A-03** · [Trước](before/03-batch-error.png) và [sau khi lỗi](before/03-batch-error-pending.png). Chọn crs-01 và crs-02 rồi xác nhận ẩn một lần. Hai PUT trả 200 và 500. Promise bị từ chối mà không được bắt, dialog vẫn mở, chưa có GET tải lại. Riêng khi đang gửi, nút xác nhận vẫn bật vì handler gọi thẳng service nhưng đọc trạng thái của mutation khác. Không thử bấm lặp. Đây là rủi ro cần xử lý riêng. Nếu lỗi được sửa có chủ đích, cần cập nhật ca mô tả lỗi sau khi duyệt.

## 0.4 · Vùng giữ nguyên trong file trộn logic với JSX

Đường dẫn tính từ `src`, số dòng theo mốc nguồn ở đầu tài liệu. Khi đổi giao diện, giữ cả các handler lồng trong JSX.

| File | Phần không di chuyển hoặc thay đổi hành vi | Test đối chiếu |
|---|---|---|
| `app/(dashboard)/courses/page.tsx` | 38–175 đồng bộ URL, query, ID và tổng học viên trên trang. 179–206 checkbox và ref. 460–610 lọc, sort, phân trang, chọn. 615–965 guard, loại nút, thứ tự ghi, invalidate, đóng dialog. | `courses/__tests__/bulk-ui.test.tsx` kiểm tra chọn qua trang, hủy, ẩn, xuất bản, xóa và 409 từng khóa. Lỗi hàng loạt được tái hiện riêng trên trình duyệt. |
| `app/(dashboard)/videos/transcript/page.tsx` và `components/transcript/SegmentEditor.tsx` | Player, ref, seek, timer và lọc. Trang 676–815 giữ videoId, key nháp, warning rời trang, so sánh nội dung và xung đột. 817–919, 1030–1061 giữ guard và dialog. Editor 32–163, 181–250, 319–331 giữ phím, blur và mốc thời gian. | `videos/transcript/__tests__/editor-ui.test.tsx` kiểm tra hủy nháp, khóa phiên bản, mốc sai, đổi thời gian, xác nhận đổi lời, giữ nháp và tải lại khi xung đột. |
| `app/(dashboard)/settings/page.tsx` và `components/settings/SettingsForm.tsx` | Nhánh tải/lỗi/403 ở trang. Form 106–281 đổi đơn vị, Controller, id, label, ref. 283–457 tab, focus, validation, dirty, guard, lỗi và reset. | `components/settings/__tests__/SettingsForm.test.tsx` kiểm tra quy đổi, gửi lặp, focus lỗi khác tab và PUT 403. Ca GET 403 nằm trong bộ ảnh. |

Áp dụng §2.5 cho cả các route còn lại. Giữ nguyên middleware, services, hooks, types, lib, menu, môi trường, cơ chế phiên, schema, mocks và dependency. Không đổi key, name, type, form, disabled, ID, ref, label hay thứ tự gửi khi bố trí lại JSX. Trước mỗi đợt tiếp theo, bổ sung test cho handler sắp tác động. Các tiêu chí trong bảng chưa thay thế kiểm thử tích hợp hay nghiệm thu 11 luồng.

<a id="replay"></a>
## Chạy lại

Từ `edumind-admin`, dùng Node 22, Edge và Playwright ngoài dự án có `playwright/test` trên `NODE_PATH`. Hai tệp `capture.cjs` và `fixtures.cjs` đi cùng cụm test. Dùng cổng 3418 còn trống. Chạy trong PowerShell riêng để các biến chỉ áp dụng cho bản build đối chiếu. Không sửa tệp môi trường.

```powershell
$env:NEXT_PUBLIC_API_BASE_URL = '/api'
$env:NEXT_PUBLIC_USE_MOCK = 'false'
$env:NEXT_PUBLIC_USE_MOCK_TRANSCRIPT = 'false'
$env:NEXT_PUBLIC_USE_MOCK_REPORTS = 'false'
$env:NEXT_PUBLIC_USE_MOCK_QUESTION = 'true'
$env:NEXT_PUBLIC_USE_MOCK_EXERCISE = 'true'
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
$out = Join-Path $env:TEMP ('edumind-admin-' + [guid]::NewGuid())
node docs/admin-baseline/capture.cjs $out --flows
```

Bỏ `--flows` để chạy cả bộ với thư mục mới. Script tự bật và tắt Next trên loopback, chặn tài nguyên ngoài, trả phản hồi cục bộ và so log bốn ca với mốc. Dùng thư mục trống chưa tồn tại để tránh ghi đè ảnh trước. Đối chiếu khác biệt hình ảnh trong `$out` với `before`, giữ nguyên mốc đến khi được duyệt.

Kết quả trên mã gốc ở hai lần chạy cùng dữ liệu, URL cuối và log request của ba luồng cùng ca polling trùng nhau. Cả 7 ảnh tương ứng trùng SHA-256. Khoảng cách hai GET pipeline đo được 10.015 và 10.013 ms. Sai khác thời gian nhỏ phụ thuộc máy chạy.

Sau khi đóng cửa sổ PowerShell dành cho fixture, chạy lại `npm.cmd test -- --runInBand` và `npm.cmd run build` trong môi trường thông thường để kiểm chứng bản bàn giao.
