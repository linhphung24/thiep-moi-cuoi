# Thiệp cưới online — Đức Linh & Phương Nhi

| File | Dùng để |
|---|---|
| `index.html` | Thiệp cưới gửi cho khách |
| `admin.html` | Quản lý khách mời, tạo link riêng cho từng người |
| `js/config.js` | **Thông tin cưới mặc định** (ngày giờ, địa điểm, bố mẹ, tài khoản mừng cưới...). Có thể sửa lại trên admin |
| `js/remote.js` | Tải nội dung và ảnh đã sửa trên admin, ghi đè lên `config.js` |
| `assets/photos/` | Ảnh cưới (`1.jpg` … `5.jpg`) |
| `assets/music.mp3` | Nhạc nền (không bắt buộc) |
| `google-apps-script/Code.gs` | Lưu danh sách khách mời, xác nhận tham dự, lời chúc và ảnh tải lên từ trang admin (không bắt buộc) |

## 1. Điền thông tin

Mở `js/config.js` và sửa những dòng có ghi `// SỬA`: họ tên đầy đủ, bố mẹ hai bên, ngày giờ lễ và tiệc của từng bên, địa chỉ, link Google Maps, tài khoản ngân hàng. Ảnh QR chuyển khoản thì để vào `assets/` rồi ghi đường dẫn vào ô `qr`.

Ảnh cưới: chép vào `assets/photos/` và liệt kê trong `photos`. Ảnh đầu tiên dùng cho trang *Save the date* và làm ảnh xem trước khi gửi link qua Zalo hay Messenger. Ảnh nào thiếu thì thiệp hiện hình minh hoạ thay vào.

Nếu đã làm bước 5 thì không cần sửa code: vào `admin.html`, dùng mục **Nội dung thiệp** và **Ảnh trên thiệp** để sửa (xem mục 6).

## 2. Xem thử trên máy

Mở thư mục này bằng một web server tĩnh, ví dụ:

```bash
npx serve .
# hoặc: python -m http.server 8000
```

Sau đó vào `http://localhost:8000/index.html` (thiệp) và `http://localhost:8000/admin.html` (quản lý).

## 3. Đưa lên mạng

Đây là trang tĩnh nên có thể đưa lên Netlify, Vercel, Cloudflare Pages hoặc GitHub Pages miễn phí, chỉ cần tải nguyên thư mục lên. Sau đó vào **admin.html → Cài đặt → Địa chỉ thiệp** và dán link thật, ví dụ `https://duclinh-phuongnhi.netlify.app/index.html`.

### Đăng nhập trang quản trị (chỉ trên Vercel)

`middleware.js` chặn `admin.html` và `js/admin.js` cho tới khi đăng nhập ở `login.html`. Cài đặt:

1. Vercel → dự án → **Settings → Environment Variables**, thêm `ADMIN_PASSWORD` với một mật khẩu dài (từ 16 ký tự trở lên), chọn môi trường Production (và Preview nếu dùng).
2. **Deployments → Redeploy** để biến môi trường có hiệu lực.

Mỗi lần đăng nhập có hiệu lực 7 ngày. Đổi `ADMIN_PASSWORD` rồi redeploy thì mọi phiên cũ bị đăng xuất. Khi chạy thử ở máy (`python -m http.server`) thì không có bước đăng nhập.

## 4. Tạo link mời

Ở `admin.html`, mỗi khách mời được gắn tên riêng vào link:

1. Chọn xưng hô, gõ tên và chọn người đi kèm. Tên hiển thị như *Anh Tuấn & người thương* sẽ tự ghép, bạn sửa lại được.
2. Chọn **Nhà trai** hoặc **Nhà gái**. Khách mở thiệp sẽ thấy sẵn lịch và địa điểm của bên đó.
3. Bấm **Thêm & tạo link**, sau đó sao chép link hoặc cả tin nhắn mời để gửi qua Zalo hay Messenger.

Link có dạng `index.html?k=...`. Tên khách hiện ở bìa thiệp, ở trang Lời mời và trang Cảm ơn. Nếu muốn tự gõ link thì dạng `index.html?to=Anh%20Tuấn&side=gai` cũng dùng được.

> Nếu chưa làm bước 5, danh sách khách chỉ lưu **trong trình duyệt** bạn đang dùng (localStorage). Muốn dùng chung trên nhiều máy thì xem mục *Dùng chung danh sách khách trên nhiều máy*. Thỉnh thoảng vẫn nên bấm **Sao lưu (JSON)**. Nút **Xuất Excel (CSV)** cho ra một bảng có kèm link của từng khách.

## 5. Nhận phản hồi bằng Google Sheet (không bắt buộc)

Nếu chưa làm bước này, khách vẫn bấm gửi xác nhận và lời chúc được, nhưng bạn sẽ không nhận được gì.

1. Tạo một Google Sheet mới, vào **Tiện ích mở rộng → Apps Script**.
2. Xoá code mẫu, dán toàn bộ nội dung file `google-apps-script/Code.gs` vào, rồi đổi `ADMIN_KEY` thành một mã bí mật của bạn.
3. Bấm **Triển khai → Tùy chọn triển khai mới → Ứng dụng web**:
   - *Thực thi với tư cách*: **Tôi**
   - *Người có quyền truy cập*: **Bất kỳ ai**
4. Cấp quyền, rồi sao chép **URL ứng dụng web** (kết thúc bằng `/exec`) dán vào ô `endpoint` trong `js/config.js`.
5. Ở `admin.html → Cài đặt`, nhập mã `ADMIN_KEY`, sau đó bấm **↻ Tải phản hồi**. Cột *Phản hồi* sẽ hiện ai sẽ tham dự, đi mấy người và lời nhắn.

Trong sheet `LoiChuc`, đánh `x` vào cột **Ẩn** để ẩn một lời chúc khỏi thiệp.

### Dùng chung danh sách khách trên nhiều máy

Sau khi làm xong bước 5, danh sách khách được lưu vào trang tính `KhachMoi` và tự đồng bộ:

1. Trên máy đang có danh sách, mở `admin.html` và chờ dòng *Đã đồng bộ ... khách* hiện dưới bảng.
2. Trên máy khác, mở `admin.html`, vào **Cài đặt** nhập `ADMIN_KEY` rồi bấm **Lưu**. Danh sách sẽ tự hiện ra.

Thay đổi được gửi lên sau khoảng 1 giây. Máy khác nhận được khi mở lại trang, hoặc sau tối đa 1 phút nếu đang mở. Khi mất mạng, thay đổi vẫn được giữ trên máy và gửi lên sau. Nếu hai máy cùng sửa một ô của một khách, bản gửi sau được giữ. Xoá khách trên một máy sẽ xoá ở mọi máy.

Hãy sửa khách trên trang admin, đừng sửa trong trang tính `KhachMoi`: dữ liệu thật nằm ở cột cuối, các cột còn lại chỉ để xem.

Nếu bạn đã cài Apps Script từ trước: dán bản `Code.gs` mới (**nhớ điền lại `ADMIN_KEY` của bạn**), rồi **Triển khai → Quản lý triển khai → Sửa → Phiên bản mới**. Đừng tạo triển khai mới, vì như vậy URL sẽ đổi.

## 6. Tự sửa nội dung và ảnh trên trang admin

Mục **Nội dung thiệp** ở `admin.html` cho sửa tên cô dâu chú rể, bố mẹ hai bên, ngày giờ và địa điểm lễ, tiệc của từng bên, link Google Maps, lịch trình, tài khoản mừng cưới và màu trang phục gợi ý. Sửa xong bấm **Lưu nội dung**. Khách mở thiệp sẽ thấy nội dung mới. **Khôi phục mặc định** sẽ quay về nội dung trong `js/config.js`.

Thiệp chờ tải nội dung từ Apps Script tối đa 5 giây (khi đã mở thiệp trước đó thì chỉ 1,5 giây, vì có bản lưu sẵn trên máy). Nếu quá thời gian, thiệp dùng bản lưu lần trước hoặc nội dung trong `js/config.js`.

Ảnh:

Sau khi làm xong bước 5, bạn đổi ảnh album và mã QR mừng cưới ngay trên `admin.html`, mục **Ảnh trên thiệp**:

- **＋ Thêm ảnh album**: chọn một hoặc nhiều ảnh từ máy hay điện thoại. Ảnh được tự thu nhỏ rồi lưu vào Google Drive, trong thư mục *Thiệp cưới – Ảnh*. Khi đã có ít nhất 1 ảnh tải lên, thiệp chỉ dùng các ảnh này thay cho danh sách `photos` trong `js/config.js`.
- **Đổi**: thay một ảnh. **‹ ›**: đổi thứ tự (ảnh số 1 hiện ở trang *Save the date*). **✕**: xoá ảnh.
- **QR · Nhà trai / Nhà gái**: tải ảnh mã QR chuyển khoản. Bấm **↺** để quay về ảnh `qr` trong `js/config.js`.

Lần đầu dùng phần nội dung và ảnh, bạn phải cập nhật script và cấp thêm quyền Google Drive:

1. Dán bản `Code.gs` mới vào Apps Script. Đảm bảo `ADMIN_KEY` đã được đổi khỏi mã mặc định, vì nếu chưa đổi thì script sẽ từ chối mọi thay đổi từ admin.
2. Ở thanh trên cùng chọn hàm **setup**, bấm **▶ Chạy** rồi cấp quyền.
3. **Triển khai → Quản lý triển khai → Sửa → Phiên bản mới**.
4. Ở `admin.html → Cài đặt`, nhập đúng `ADMIN_KEY`.

> Phần xem trước khi gửi link qua Zalo hay Messenger (tiêu đề, mô tả và ảnh `og:image` trong `index.html`) không đổi theo admin, vì Zalo và Messenger không chạy JavaScript. Muốn đổi thì sửa thẻ `<meta>` trong `index.html` và thay file `assets/photos/1.jpg`.

Mỗi lần sửa `Code.gs`, bạn phải vào **Triển khai → Quản lý triển khai → Sửa → Phiên bản mới** thì thay đổi mới có hiệu lực.

## Lưu ý

- `admin.html` chỉ có mật khẩu khi chạy trên Vercel và đã đặt `ADMIN_PASSWORD` (mục 3). Danh sách khách lưu trong trình duyệt và trong Google Sheet của bạn; ai có `ADMIN_KEY` đều đọc và sửa được danh sách này, nên đừng chia sẻ mã rộng rãi.
- Link của khách chỉ mã hoá tên chứ không phải mật khẩu. Ai có link đều đọc được tên trong đó.
- Hình minh hoạ đều là SVG vẽ bằng code (trong `js/art.js`), không dùng ảnh của mẫu tham khảo.
