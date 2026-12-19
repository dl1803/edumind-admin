# Web Admin · Nghiệm thu Phase 8

**19/12/2026 · Chờ duyệt giao diện và kiểm thử tích hợp.** Đã rà 26 route, đối chiếu 11 luồng và 5 nhóm ngoài phạm vi. Kết quả bên dưới áp dụng cho frontend trên dữ liệu kiểm thử. Không thực hiện thao tác ghi lên backend vận hành.

Mốc đầu Phase 8 là `6452804`. Bản sửa giao diện là `94e2061` trên `feature/admin-redesign-ui`. Đối chiếu [baseline và hướng dẫn chạy lại](README.md), [request gốc](before/requests.json) và [quy chuẩn Web Admin](web-admin-design-system.md). Kế hoạch tại workspace là `docs/superpowers/plans/2026-12-18-edumind-web-admin-ui-redesign.md`, mục 5.2, 5.4, 5.5 và 6.

## Phạm vi và cách kiểm tra

- Microsoft Edge 159.0.4402.55, Playwright ngoài dự án, Windows, tiếng Việt, Asia/Ho_Chi_Minh. Next.js 14.1.0 production chạy cục bộ. Bản chụp tách riêng dùng [fixture Phase 0](fixtures.cjs) và mock câu hỏi, bài tập như hướng dẫn baseline. Playwright chặn API và lưu phương thức, đường dẫn, trạng thái. Phiên kiểm thử dùng giá trị tạm. Không sửa cấu hình môi trường dự án.
- Ảnh chính dùng ngày cố định 18/12/2026. Ca đăng nhập dùng thời gian máy để cookie thử nghiệm không hết hạn ngay. Các ca mở rộng dùng phản hồi theo kịch bản, gồm lỗi, dữ liệu thiếu và phiên bản khác nhau. Nhánh gọi API được kiểm tra qua phản hồi chặn tại trình duyệt.
- Đã xem 26 node chính của Figma và cặp ảnh 1440 × 900. So bố cục và thành phần, không đặt ngưỡng giống từng pixel hay tự duyệt các biến thể khác. Không tìm thấy công cụ `impeccable` trong môi trường. Đã rà trực tiếp, đối chiếu hướng dẫn UX của `design-reference-database`, đo DOM và thử bàn phím. Chưa có kết quả từ `impeccable`, trình đọc màn hình hoặc kiểm toán WCAG đầy đủ.
- Gói ảnh bàn giao rời `EduMind-Phase8.zip` chứa `review/index.html`. Chọn route và độ rộng, nhấn ảnh để mở nguyên kích thước. Tên ảnh theo cột mã ảnh, ví dụ `04-edit-before.png`, `04-edit-1440.png`, `04-edit-menu.png`, `04-edit-zoom390.png`. Nhật ký kèm theo gồm `after-matrix.json`, `zoom-zoom.json`, `zoom390-zoom.json` và `replay-requests.json`. Không thay ảnh trước trong Git.

## Điều kiện hiển thị và bàn phím

| Kiểm tra | Kết quả quan sát |
|---|---|
| 26 × 6 | 156/156 lượt tải trang, không tràn ngang ở tài liệu, body hoặc main. Kiểm tra 390 × 844, 768 × 900, 1024 × 900, 1280 × 900, 1440 × 900 và 1920 × 900. Không ghi nhận lỗi JavaScript chưa bắt trong lượt mở trang này. |
| Sidebar | 25/25 trang quản trị có độ rộng mặc định 240 px ở 1280 trở lên, 64 px ở 1024, đóng ở 768 và 390. Đăng nhập không có menu. |
| 390 px | 25/25 mở bằng Enter, focus nút đóng, Shift+Tab tới mục cuối, Tab quay lại, di chuyển bằng phím mũi tên. Nền inert và khóa cuộn. Escape trả focus, Space mở và đóng lại. |
| Màn thấp và zoom | 26/26 ở 390 × 480. Zoom trình duyệt 200% với 1440 × 900 và 780 × 960 cho vùng CSS 720 × 450 và 390 × 480. Cả 52 lượt không tràn ngang. Kiểm tra lại mở menu và Escape trên 25 trang ở 390 px CSS. |
| Cuộn và thao tác | Ở 390 px, cuộn cuối bảng khóa học, giảng viên và học viên được 604 px, danh mục 284 px. Mép phải ô cuối và khung đều ở x = 373. Thanh lưu Cài đặt nằm trong viewport ở cả hai tab và sáu độ rộng. |
| Nội dung | Tên khóa và chương dài, tên tệp dài, tiếng Việt, 0, null, lỗi và ngày không hợp lệ được thử theo từng màn. Breadcrumb cha rút gọn ở A-11 tạo/sửa và A-13 sửa tại 390 px. H1 vẫn hiện. Chưa kiểm hết tổ hợp email, số tiền cực dài, bản dịch lỗi và dữ liệu thực. |

### Hai hồi quy đã sửa

1. A-03 và trang demo cho phép Tab rời hộp thoại. `DialogSurface` trong `Modal.tsx` nhận focus khi cần, tôn trọng autoFocus, xử lý hai đầu của vòng Tab và trả focus khi đóng. `AddChapterModal` dùng chung lớp này, có test thành phần riêng. Trên A-04 hiện tại, nút thêm chương thêm trực tiếp vào đề cương. Đã kiểm tra A-03 bằng Enter, Tab, Shift+Tab, Escape và trang demo với 8 vị trí focus trong dialog, sau đó trả đúng nút mở.
2. A-20 khi thu cửa sổ xuống 390 px có tooltip ẩn khiến main rộng 409 px. Giới hạn phần tràn trong khung biểu đồ. Đã đo lại 390/390 px và kiểm tra tooltip hiện ở ba vị trí trong vùng vẽ ở 390 lẫn 1440 px.

## Đối chiếu 11 luồng

**Edge** là thao tác trên trình duyệt có chặn API. **Jest** là kiểm thử thành phần, hook, schema hoặc service. Cột cuối nêu các ca chưa được xác minh đầu cuối, bao gồm các hành vi cần dịch vụ thật.

| Luồng | Đã kiểm tra | Chưa xác minh đầu cuối |
|---|---|---|
| 01 · Phiên | Edge chuyển khách từ `/courses?search=1` sang login với query đã mã hóa. Bấm đúp chỉ có một POST login, về đúng URL, mở tài khoản bằng Enter và đăng xuất bằng Space, một POST logout. Jest kiểm tra lỗi đăng nhập, refresh 401 đồng thời và hết phiên. | Phiên thật, mất mạng trong lúc đăng nhập, chính sách cookie và quyền trên máy chủ. |
| 02 · Khóa học | Edge chọn crs-01, lọc, xác nhận ẩn. Thêm hai chương, Space → ArrowDown → Space đổi 1,2 thành 2,1, qua lại hai tab vẫn đúng thứ tự. Jest kiểm tra nháp, thiếu video, đọc lại sau reorder, hủy và chọn nhiều qua lọc, checklist. | Lưu nhiều bước, chỉnh sửa đồng thời, xuất bản và tác động thật. Còn rủi ro ẩn hàng loạt bên dưới. |
| 03 · Danh mục | Edge tạo, sửa cat-2, tìm lại đúng một hàng. Danh mục 24 khóa chỉ có Hủy và Đã hiểu, không DELETE. Jest kiểm tra slug và thứ tự dự phòng khi thiếu ngày. | Xung đột tên hoặc quyền xóa khi dữ liệu liên kết thay đổi đồng thời. |
| 04 · Video | Edge từ chối .docx, thử tên .mp4 dài, kiểm tra 4 bước và video v1. Poll từ processing tới completed. Jest kiểm tra chunk, ETag, retry, resume, hủy, thiếu ID và dừng polling. | Tải tệp thật lên kho, nối lại phiên không khớp, dừng tác vụ thật và toàn chuỗi chuyển mã tới transcript. |
| 05 · Phụ đề | Edge v1 → les-01 → t1 phiên bản 2. Tách/gộp 2 → 3 → 2 đoạn chưa ghi. Sửa lời và xác nhận đồng bộ mới gửi một PUT, sau đó đọc lại. Jest kiểm tra thời gian sai, giữ nháp, xung đột, khôi phục. | Không có nguồn phát trong fixture. Chưa đo seek, đồng bộ vị trí khi resize, lập chỉ mục và khôi phục phiên bản trên máy chủ. |
| 06 · Câu hỏi | Edge lọc khóa/bài, xử lý 409 không ép xóa. Preview bốn loại không ghi và Escape trả focus. Cập nhật từng loại bằng một PUT, đáp án lần lượt A, [A,C], TRUE, null. Ba câu đầu giữ les-02, tự luận không liên kết. Jest kiểm tra đổi loại và validation. | Tạo mới và đọc lại đủ bốn loại, rời trang có nháp, xung đột sử dụng trên hệ thống thật. |
| 07 · Bài tập | Edge chặn câu sai loại và trùng, đổi loại không mở dialog mới. Kéo bằng phím, ba POST thử nghiệm đều giữ [q3,q1] và giới hạn 0. Giữa video 04:35 → 275 giây, sau bài giữ les-02, cuối khóa bỏ liên kết bài. Không DELETE. | Khi tắt mock, `exercise.service.ts` từ chối GET danh sách và chi tiết vì chưa có hợp đồng. Chưa xác minh sửa và đọc lại thật, tính điểm và giới hạn lượt. |
| 08 · Giảng viên | Edge i1 còn khóa nên xóa bị khóa. Hủy tạm dừng không ghi. Xác nhận tạm dừng và kích hoạt lại gửi hai PUT đúng i1 với `is_active` false rồi true. Jest kiểm tra tạo/sửa, ảnh, pending, lỗi và chế độ mẫu. | Multipart ảnh thật, quyền và tác động tạm dừng đến các khóa học. |
| 09 · Học viên | Edge hồ sơ s1, bốn tab, ba GET lịch sử riêng. Hủy trả focus, xác nhận khóa rồi mở gửi đúng một PUT mỗi thao tác, không cập nhật hồ sơ. Jest kiểm tra guard, 404 và lỗi từng panel. | Phiên học viên sau khi khóa, lỗi đồng thời, quyền tài khoản thật. |
| 10 · Tài chính và phân tích | Edge kiểm tra khoảng ngày, trang 2, 0, rỗng, lỗi từng nguồn, co giãn chart, đổi kỳ, mở/đóng câu hỏi bằng Enter/Space và hiển thị HTML dạng chữ. Xem chi tiết bên dưới. | Đối soát doanh thu, múi giờ, ngày thanh toán, số liệu học tập và timestamp nguồn với dữ liệu thật. |
| 11 · Cấu hình | Edge và Jest kiểm tra 17 trường, chỉ gửi trường đổi, bấm đúp, hoàn tác, tab thiếu, focus lỗi, GET/SAVE 403. | Quyền theo vai trò, hiệu lực sau lưu, đồng bộ nhiều phiên, kiểm chứng giá trị đọc lại từ backend thật. |

### Request và dữ liệu

- Phát lại `capture.cjs --flows` trên bản production tách riêng. Bốn mục A-03, A-08 polling, A-09, A-21 khớp toàn bộ URL và mảng sự kiện đã chuẩn hóa trong baseline, gồm thứ tự, method, query, status và payload đã che nội dung. Hai GET trạng thái v1 cách nhau 10.012 ms (khoảng 10 giây), sau khi hoàn tất quan sát thêm 11 giây không có lần ba.
- **Doanh thu.** Từ 20/11–19/12/2026 sang 13–19/12/2026, mỗi khoảng hợp lệ có đúng một GET cho từng nguồn `/admin/revenue/summary`, `chart`, `transactions` với cùng `date_from` và `date_to`. Đổi kỳ trở về `page=1&page_size=10`. Qua trang 2 chỉ gọi giao dịch. Ngày không tồn tại, đảo thứ tự, thiếu ngày và khôi phục bản nhập cũ không gọi thêm. Bốn thẻ giữ tổng doanh thu, doanh thu tháng này, số giao dịch thành công và thất bại. Tạo đơn dùng `createdAt`, chỉ hiện thanh toán khi có `paidAt`. Thử lỗi và tải lại riêng từng vùng.
- **Báo cáo.** Khi thu rồi mở sidebar, chiều rộng biểu đồ lần lượt là 1094 → 1270 → 1094 px ở A-18, 715 → 833 → 715 ở A-19 và 709 → 826 → 709 ở A-20. A-19 nhánh live không hiển thị bộ lọc khóa của bản xem trước. Chưa chạy lại riêng nhánh PreviewReport trong Phase 8. A-20 thay 30 → 7 → 90 ngày chỉ đổi truy vấn thống kê. Bảng top gọi một lần, không có query kỳ. Hàng mở rộng đổi `aria-expanded`, không diễn giải chuỗi HTML thành thẻ.
- **Cài đặt.** Sửa một trường, bấm đúp khi đang lưu chỉ gửi một `PUT /admin/settings` với `{"settings":{"ai_qa_daily_limit":60}}`, sau đó GET. Ca độc lập 15 → 20 phút và hoàn tác trả về 15, không gửi PUT. Trong replay có lưu, 20 phút gửi duy nhất `order_ttl_seconds: 1200`. GET 403 không dựng form, SAVE 403 giữ draft. Phản hồi thiếu nhóm chỉ dựng một tab với trường khả dụng.
- **Rủi ro có sẵn.** Trong replay A-03, nút xác nhận ẩn còn bật khi PUT đang chờ. [Baseline](README.md) đã ghi trường hợp một phần 200/500 không tải lại. Không thử gửi lặp và không thay handler trong đợt UI. Cần xử lý pending và thất bại một phần trước khi xác nhận khả năng chống gửi trùng của luồng này.

## Đối chiếu route

Mỗi dòng có ảnh trước và sau ở 1440 × 900 cùng các lượt đo nêu trên. Với pipeline, đối chiếu riêng thời điểm đang xử lý và hoàn tất qua nhật ký polling. Đường dẫn có ID dùng dữ liệu fixture.

| A-01 | `/login` | [8:2737](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-2737) | [01](before/01.png) | Minh họa và form riêng. Màn hẹp ưu tiên form, không có sidebar. |
| A-02 | `/dashboard` | [8:3638](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-3638) | [02](before/02.png) | Bốn KPI và một widget video bốn bước, không nhân đôi danh sách. |
| A-03 | `/courses` | [8:5867](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-5867) | [03](before/03.png) | Dải lọc, lựa chọn sát đầu bảng. Cuộn trong bảng. |
| A-04 | `/courses/new` | [8:17017](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-17017) | [04-new](before/04-new.png) | Hai tab chia đều, thanh lưu theo chiều rộng sidebar. |
| A-04 | `/courses/[id]/edit` | [8:17477](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-17477) | [04-edit](before/04-edit.png) | Đề cương toàn chiều ngang. Giữ liên kết đến trang danh mục. |
| A-05 | `/courses/[id]` | [8:20437](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-20437) | [05](before/05.png) | Tên dài xuống dòng. Checklist chỉ đọc, không thêm xuất bản. |
| A-06 | `/categories` | [8:22598](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-22598) | [06](before/06.png) | Bảng riêng. Ẩn hành động xác nhận khi danh mục còn khóa. |
| A-07 | `/videos` | [8:4493](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-4493) | [07](before/07.png) | Căn cột trạng thái và thao tác. Không bổ sung lọc khóa giả. |
| A-08 | `/videos/upload` | [8:7817](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-7817) | [08-upload](before/08-upload.png) | Chọn bài và tệp trên trang riêng. Giữ giới hạn hiện tại. |
| A-08 | `/videos/pipeline` | [8:11101](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-11101) | [08-pipeline](before/08-pipeline-poll.png) | Bốn bước và lịch sử. Ảnh sau chụp trạng thái hoàn tất. |
| A-09 | `/videos/transcript` | [8:19658](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-19658) | [09](before/09.png) | Hai vùng. Fixture không có nguồn phát, giữ trình sửa. |
| A-10 | `/questions` | [8:28606](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-28606) | [10](before/10.png) | Badge loại và độ khó chỉ dùng chữ. |
| A-11 | `/questions/new` | [8:32416](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-32416) | [11-new](before/11-new.png) | Soạn thảo bên trái, thuộc tính bên phải. Breadcrumb rút gọn ở 390. |
| A-11 | `/questions/[id]/edit` | [8:33170](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-33170) | [11-edit](before/11-edit.png) | Giữ đáp án và liên kết. Breadcrumb rút gọn ở 390. |
| A-12 | `/exercises` | [8:39180](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-39180) | [12](before/12.png) | Giữ giá trị 0 và trường hợp không gắn bài giảng. |
| A-13 | `/exercises/new` | [8:40694](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-40694) | [13-new](before/13-new.png) | Hai bước trên một trang, không thêm xác nhận đổi loại. |
| A-13 | `/exercises/[id]/edit` | [8:41179](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-41179) | [13-edit](before/13-edit.png) | Giữ danh sách câu đã chọn. Breadcrumb rút gọn ở 390. |
| A-14 | `/instructors` | [8:24609](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-24609) | [14](before/14.png) | Giữ bốn thẻ và điều kiện xóa. Cuộn trong bảng. |
| A-15 | `/instructors/new` | [8:30126](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-30126) | [15-new](before/15-new.png) | Thông tin và ảnh chia hai cột khi đủ chỗ. |
| A-15 | `/instructors/[id]/edit` | [8:30478](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-30478) | [15-edit](before/15-edit.png) | Trạng thái lưu phụ thuộc thay đổi. Giữ thông tin khóa liên kết. |
| A-16 | `/students` | [8:34882](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-34882) | [16](before/16.png) | Cuộn trong bảng. Trạng thái tài khoản quyết định nút thao tác. |
| A-17 | `/students/[id]` | [8:41733](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-41733) | [17](before/17.png) | Bốn KPI và bốn tab. Truy vấn lịch sử theo từng tab. |
| A-18 | `/revenue` | [8:43946](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-43946) | [18](before/18.png) | Bốn chỉ số, lịch cũ, phân biệt tạo đơn với thanh toán. |
| A-19 | `/reports/learning` | [8:46007](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-46007) | [19](before/19.png) | Nhánh live nhận phản hồi giả lập, không giả lập bộ lọc khóa ngay trên UI. |
| A-20 | `/reports/ai` | [8:47366](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-47366) | [20](before/20.png) | Top câu hỏi độc lập với kỳ. Tooltip nằm trong biểu đồ. |
| A-21 | `/settings` | [8:49585](https://www.figma.com/design/nDIJ6UQuFqTGt0dkqeFbRf/Untitled?node-id=8-49585) | [21](before/21.png) | Tab Trợ giảng AI mở trước. Hai tab chia đều khi đủ nhóm. |

### Điều hướng và trang kỹ thuật

- Có phiên, `/` → `/dashboard`, `/courses/categories` → `/categories`, `/reports` → `/reports/learning`. Khách về login với `redirect` chứa đường dẫn gốc đã mã hóa.
- Production giữ màn 404 của `/ui-demo` và `/dev/data-table` dù tài liệu trả HTTP 200. Trang đầu cho khách qua middleware, trang thứ hai yêu cầu phiên. Trong development, thử mở modal, toast thành công, bảng Client Mode 10 hàng và Server Mode 6 hàng. Chưa chứng minh tương đương giữa hai biến thể cho mọi hành vi.

## Quyết định giữ AdminStyleContext

`useAdminTokens()` vẫn phụ thuộc đường dẫn học viên và cài đặt. Không xóa CSS hay đổi mặc định. Cần đối chiếu cùng dữ liệu ở cả hai nhánh trước khi gỡ.

| Thành phần | Phụ thuộc còn lại | Điều kiện gỡ |
|---|---|---|
| Modal | Nhánh chuẩn giới hạn 400 px, nhánh cũ theo sm/md/lg. Khác cỡ chữ, bóng và chuyển động. | Duyệt dialog dài, autofocus, vòng Tab, Escape, nút hủy và trạng thái chờ ở hai nhánh. |
| Toast | 360/320 px, thời gian tạm dừng khi hover, giới hạn ba và đảo thứ tự phụ thuộc nhánh chuẩn. | Kiểm tra chuỗi ít nhất bốn thông báo, đổi route, đóng thủ công và hẹn giờ. |
| DataTable | Điều kiện `useAdminTokens() || integrated` ảnh hưởng tìm kiếm, nhãn, tiêu đề, chiều cao hàng và phân trang. | So cả bảng tích hợp và độc lập, hai chế độ dữ liệu, bộ lọc, chọn nhiều và trang cuối. |
| Trang kỹ thuật | Hai route không bật token theo đường dẫn. Production chỉ hiển thị 404. | Chạy lại trong development với hai nhánh có cùng trạng thái, giữ guard production. |

## Năm nhóm tách khỏi thay đổi giao diện

| Mục 5.5 | Đã giữ và việc cần quyết định riêng |
|---|---|
| Phiên | Giữ liên kết quên mật khẩu, các nhánh 403 và đích redirect hiện hành. Cần thẩm định hợp đồng reset và an toàn redirect riêng. |
| Thao tác bổ sung | Không thêm tạo nhanh danh mục hoặc bước xác nhận mới khi xóa bài, đổi loại bài tập hay kích hoạt giảng viên. Thay luồng cần yêu cầu và test riêng. |
| Nguồn mới | Không dựng bộ lọc khóa trên video hoặc báo cáo live, bảng video thứ hai, AI tóm tắt hay giới hạn tải động. Chờ hợp đồng và quyền. |
| Ý nghĩa số liệu | Không suy ngược giá trị thiếu từ số 0 của mapper, tự tính xu hướng hoặc đổi đơn vị. Chốt mapping với backend trước khi thay đổi. |
| Quyền và tác động | Giữ guard xuất bản, học viên, tạm dừng cộng tác, GET và SAVE 403. Chưa cam kết tác động ngoài phản hồi hiện có. |

## Kiểm tra và bàn giao

- `npm.cmd test -- --runInBand` đạt 50/50 suite, 418/418 test. `npm.cmd run build` hoàn tất lint, kiểm tra kiểu và tạo 29/29 trang. Số trang Next sinh ra không phải số route nghiệp vụ.
- Tài liệu gốc `docs_FE/05_Design_System.md` nằm ngoài Git của Web Admin. Đã cập nhật riêng quy cách Web và lưu bản trích trong repo. Đối chiếu đảo ngược đúng 17 đoạn Web tái tạo nguyên byte bản đầu. SHA-256 của 44.317 byte còn lại ở cả hai bản là `9f0dad763b98346a646bff7ea1fcdc7d93914dfd6d56cba252e82ce4ab888812`. Không sửa phần Mobile.
- Nếu cần quay lại, phục hồi riêng phần trình bày của thành phần liên quan, kiểm tra A-03 và trang demo cho dialog hoặc A-20 và một biểu đồ dùng chung cho resize. Giữ nguyên dịch vụ, quyền và cấu hình triển khai. Dừng chờ duyệt giao diện và xác nhận tích hợp.
