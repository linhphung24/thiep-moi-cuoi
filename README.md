# Thiệp cưới online — Đức Linh & Phương Nhi

| File | Dùng để |
|---|---|
| `index.html` | Thiệp cưới gửi cho khách |
| `admin.html` | Quản lý khách mời, tạo link riêng cho từng người |
| `js/config.js` | **Thông tin cưới mặc định** (ngày giờ, địa điểm, bố mẹ, tài khoản mừng cưới...). Có thể sửa lại trên admin |
| `js/remote.js` | Tải nội dung và ảnh đã sửa trên admin, ghi đè lên `config.js` |
| `assets/photos/` | Ảnh cưới (`1.jpg` … `5.jpg`) |
| `assets/music.mp3` | Nhạc nền (không bắt buộc) |
| `api/`, `lib/db.js` | Lưu khách mời, xác nhận tham dự và lời chúc vào cơ sở dữ liệu Postgres trên Vercel |
| `google-apps-script/Code.gs` | Lưu nội dung thiệp và ảnh sửa từ trang admin; nơi nhận phản hồi dự phòng khi cơ sở dữ liệu lỗi |

## 1. Điền thông tin

Mở `js/config.js` và sửa những dòng có ghi `// SỬA`: họ tên đầy đủ, bố mẹ hai bên, ngày giờ lễ và tiệc của từng bên, địa chỉ, link Google Maps, tài khoản ngân hàng. Ảnh QR chuyển khoản thì để vào `assets/` rồi ghi đường dẫn vào ô `qr`.

Ảnh cưới: chép vào `assets/photos/` và liệt kê trong `photos`. Ảnh đầu tiên dùng cho trang *Save the date* và làm ảnh xem trước khi gửi link qua Zalo hay Messenger. Ảnh nào thiếu thì thiệp hiện hình minh hoạ thay vào.

Nếu đã làm bước 6 thì không cần sửa code: vào `admin.html`, dùng mục **Nội dung thiệp** và **Ảnh trên thiệp** để sửa (xem mục 7).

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

> Nếu chưa làm bước 5, danh sách khách chỉ lưu **trong trình duyệt** bạn đang dùng (localStorage). Thỉnh thoảng vẫn nên bấm **Sao lưu (JSON)**. Nút **Xuất Excel (CSV)** cho ra một bảng có kèm link của từng khách.

## 5. Cơ sở dữ liệu (khách mời, phản hồi, lời chúc)

Dùng Postgres của Neon, thêm ngay trên Vercel. Có gói miễn phí.

1. Vercel → dự án → **Storage → Create Database → Neon**, chọn gói **Free**, vùng **Singapore**, rồi nối (Connect) vào dự án này. Vercel tự đặt biến `DATABASE_URL`.
2. **Deployments → Redeploy** để biến có hiệu lực. Các bảng được tạo tự động ở lần dùng đầu tiên.
3. Trên máy đang có danh sách khách, mở `admin.html` và chờ dòng *Đã đồng bộ ... khách* hiện dưới bảng.
4. Trên máy khác hay điện thoại, chỉ cần đăng nhập `admin.html` là thấy cùng danh sách.

Thay đổi được gửi lên sau khoảng 1 giây. Máy khác nhận được khi mở lại trang, hoặc sau tối đa 1 phút nếu đang mở. Khi mất mạng, thay đổi vẫn được giữ trên máy và gửi lên sau. Nếu hai máy cùng sửa một ô của một khách, bản gửi sau được giữ. Xoá khách trên một máy sẽ xoá ở mọi máy.

Ẩn một lời chúc khỏi thiệp bằng nút **Ẩn** ở mục *Lời chúc đã nhận*.

**Xem dữ liệu trực tiếp:** mở database trong mục Storage → **Open in Neon → Tables**. Bảng `guests` là khách mời, `rsvps` là xác nhận tham dự, `wishes` là lời chúc. Sửa ở đây thì trang admin cũng cập nhật theo.

**Phản hồi cũ trong Google Sheet:** nếu máy đã nhập `ADMIN_KEY` trong **Cài đặt**, trang admin tự chép phản hồi và lời chúc từ Sheet sang mỗi lần mở (không bị trùng). Khi cơ sở dữ liệu lỗi, phản hồi của khách được gửi tạm vào Sheet và cũng được chép sang theo cách này.

## 6. Google Apps Script (để sửa nội dung và ảnh, không bắt buộc)

1. Tạo một Google Sheet mới, vào **Tiện ích mở rộng → Apps Script**.
2. Xoá code mẫu, dán toàn bộ nội dung file `google-apps-script/Code.gs` vào, rồi đổi `ADMIN_KEY` thành một mã bí mật của bạn.
3. Bấm **Triển khai → Tùy chọn triển khai mới → Ứng dụng web**:
   - *Thực thi với tư cách*: **Tôi**
   - *Người có quyền truy cập*: **Bất kỳ ai**
4. Cấp quyền, rồi sao chép **URL ứng dụng web** (kết thúc bằng `/exec`) dán vào ô `endpoint` trong `js/config.js`.
5. Ở `admin.html → Cài đặt`, nhập mã `ADMIN_KEY`.

Nếu chưa làm bước 5, phản hồi của khách được lưu vào Sheet này. Bấm **↻ Tải phản hồi** để xem trên trang admin, và đánh `x` vào cột **Ẩn** của trang tính `LoiChuc` để ẩn một lời chúc.

## 7. Tự sửa nội dung và ảnh trên trang admin

Mục **Nội dung thiệp** ở `admin.html` cho sửa tên cô dâu chú rể, bố mẹ hai bên, ngày giờ và địa điểm lễ, tiệc của từng bên, link Google Maps, lịch trình, tài khoản mừng cưới và màu trang phục gợi ý. Sửa xong bấm **Lưu nội dung**. Khách mở thiệp sẽ thấy nội dung mới. **Khôi phục mặc định** sẽ quay về nội dung trong `js/config.js`.

Thiệp chờ tải nội dung từ Apps Script tối đa 5 giây (khi đã mở thiệp trước đó thì chỉ 1,5 giây, vì có bản lưu sẵn trên máy). Nếu quá thời gian, thiệp dùng bản lưu lần trước hoặc nội dung trong `js/config.js`.

Ảnh:

Sau khi làm xong bước 6, bạn đổi ảnh album và mã QR mừng cưới ngay trên `admin.html`, mục **Ảnh trên thiệp**:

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

- `admin.html` chỉ có mật khẩu khi chạy trên Vercel và đã đặt `ADMIN_PASSWORD` (mục 3). Ai có mật khẩu này đều xem và sửa được danh sách khách.
- Link của khách chỉ mã hoá tên chứ không phải mật khẩu. Ai có link đều đọc được tên trong đó.
- Hình minh hoạ đều là SVG vẽ bằng code (trong `js/art.js`), không dùng ảnh của mẫu tham khảo.
