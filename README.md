# Thiệp cưới online — Đức Linh & Phương Nhi

| File | Dùng để |
|---|---|
| `index.html` | Thiệp cưới gửi cho khách |
| `admin.html` | Quản lý khách mời, tạo link riêng cho từng người |
| `js/config.js` | **Toàn bộ thông tin cưới** (ngày giờ, địa điểm, bố mẹ, tài khoản mừng cưới...) |
| `assets/photos/` | Ảnh cưới (`1.jpg` … `5.jpg`) |
| `assets/music.mp3` | Nhạc nền (không bắt buộc) |
| `google-apps-script/Code.gs` | Lưu xác nhận tham dự và lời chúc vào Google Sheet (không bắt buộc) |

## 1. Điền thông tin

Mở `js/config.js` và sửa những dòng có ghi `// SỬA`: họ tên đầy đủ, bố mẹ hai bên, ngày giờ lễ và tiệc của từng bên, địa chỉ, link Google Maps, tài khoản ngân hàng. Ảnh QR chuyển khoản thì để vào `assets/` rồi ghi đường dẫn vào ô `qr`.

Ảnh cưới: chép vào `assets/photos/` và liệt kê trong `photos`. Ảnh đầu tiên dùng cho trang *Save the date* và làm ảnh xem trước khi gửi link qua Zalo hay Messenger. Ảnh nào thiếu thì thiệp hiện hình minh hoạ thay vào.

## 2. Xem thử trên máy

Mở thư mục này bằng một web server tĩnh, ví dụ:

```bash
npx serve .
# hoặc: python -m http.server 8000
```

Sau đó vào `http://localhost:8000/index.html` (thiệp) và `http://localhost:8000/admin.html` (quản lý).

## 3. Đưa lên mạng

Đây là trang tĩnh nên có thể đưa lên Netlify, Vercel, Cloudflare Pages hoặc GitHub Pages miễn phí, chỉ cần tải nguyên thư mục lên. Sau đó vào **admin.html → Cài đặt → Địa chỉ thiệp** và dán link thật, ví dụ `https://duclinh-phuongnhi.netlify.app/index.html`.

## 4. Tạo link mời

Ở `admin.html`, mỗi khách mời được gắn tên riêng vào link:

1. Chọn xưng hô, gõ tên và chọn người đi kèm. Tên hiển thị như *Anh Tuấn & người thương* sẽ tự ghép, bạn sửa lại được.
2. Chọn **Nhà trai** hoặc **Nhà gái**. Khách mở thiệp sẽ thấy sẵn lịch và địa điểm của bên đó.
3. Bấm **Thêm & tạo link**, sau đó sao chép link hoặc cả tin nhắn mời để gửi qua Zalo hay Messenger.

Link có dạng `index.html?k=...`. Tên khách hiện ở bìa thiệp, ở trang Lời mời và trang Cảm ơn. Nếu muốn tự gõ link thì dạng `index.html?to=Anh%20Tuấn&side=gai` cũng dùng được.

> Danh sách khách được lưu **trong trình duyệt** bạn đang dùng (localStorage). Thỉnh thoảng hãy bấm **Sao lưu (JSON)**. Muốn làm tiếp trên máy khác thì dùng **Khôi phục**. Nút **Xuất Excel (CSV)** cho ra một bảng có kèm link của từng khách.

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

Mỗi lần sửa `Code.gs`, bạn phải vào **Triển khai → Quản lý triển khai → Sửa → Phiên bản mới** thì thay đổi mới có hiệu lực.

## Lưu ý

- `admin.html` không có mật khẩu. Không ai biết đường dẫn thì không ai vào được, và danh sách khách chỉ nằm trong trình duyệt của bạn chứ không nằm trên mạng. Muốn chắc hơn thì đổi tên file, ví dụ `quan-ly-8f3k.html`.
- Link của khách chỉ mã hoá tên chứ không phải mật khẩu. Ai có link đều đọc được tên trong đó.
- Hình minh hoạ đều là SVG vẽ bằng code (trong `js/art.js`), không dùng ảnh của mẫu tham khảo.
