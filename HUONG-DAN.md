# Hướng dẫn: link mời riêng + nhận phản hồi qua Google Sheet

## Các file

| File | Dùng để |
|---|---|
| `index.html` | Thiệp cưới gửi cho khách |
| `admin.html` | Trang quản lý **của bạn**: tạo link mời theo tên, xem ai tham dự, đọc lời chúc |
| `google-apps-script.gs` | Code dán vào Google Sheet để nhận dữ liệu |

---

## Bước 1: Tạo Google Sheet + Apps Script (khoảng 5 phút)

1. Vào https://sheets.new để tạo một Google Sheet mới, đặt tên ví dụ "Thiệp cưới – Khách mời".
2. Mở menu **Tiện ích mở rộng → Apps Script**.
3. Xoá hết code mẫu, dán **toàn bộ** nội dung file `google-apps-script.gs` vào.
4. Ở dòng đầu, đổi `ADMIN_KEY = 'doi-mat-khau-nay'` thành mật khẩu riêng của bạn.
5. Bấm 💾 **Lưu**.
6. Bấm **Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment)**:
   - Bấm ⚙ cạnh "Chọn loại" → chọn **Ứng dụng web (Web app)**
   - **Thực thi với tư cách (Execute as):** *Tôi (Me)*
   - **Người có quyền truy cập (Who has access):** *Bất kỳ ai (Anyone)*
   - Bấm **Triển khai**, rồi **Cấp quyền truy cập** bằng tài khoản Google của bạn.
     Nếu hiện "Google chưa xác minh ứng dụng này" thì bấm **Nâng cao → Đi tới … (không an toàn)**. Đây là script của chính bạn nên không sao.
7. Copy **URL ứng dụng web**, có dạng `https://script.google.com/macros/s/AKfy.../exec`.

> Nếu sau này sửa code script: **Triển khai → Quản lý triển khai → ✏️ → Phiên bản: Phiên bản mới → Triển khai**. Làm vậy thì URL giữ nguyên.

## Bước 2: Gắn vào thiệp

Mở `index.html`, tìm dòng `api: "",` ở đầu file rồi dán URL vào:

```js
api: "https://script.google.com/macros/s/AKfy.../exec",
```

## Bước 3: Đưa thiệp lên mạng

Muốn gửi cho khách thì thiệp phải có link online. Có 2 cách miễn phí:
- **Netlify Drop**: vào https://app.netlify.com/drop rồi kéo cả thư mục vào là có link ngay.
- **GitHub Pages**: đẩy thư mục lên một repo GitHub, sau đó vào Settings → Pages để bật.

## Bước 4: Tạo link mời cho từng khách

1. Mở `admin.html`. Có thể mở trên mạng (`https://.../admin.html`) hoặc mở file ngay trên máy.
2. Vào tab **Cài đặt** và điền:
   - **Link Web App**: URL lấy ở bước 1
   - **Mật khẩu admin**: giống `ADMIN_KEY`
   - **Địa chỉ thiệp**: link online của `index.html`, ví dụ `https://ten-ban.netlify.app/`
3. Sang tab **Khách mời & tạo link**: nhập tên (mỗi dòng một người), chọn **Nhà trai / Nhà gái**, rồi bấm **Tạo link mời**.
4. Bấm **Sao chép lời mời** rồi dán vào Zalo/Messenger. Trên điện thoại có thêm nút **Chia sẻ**.

Khi khách mở link:
- Bìa, lời mời và vé máy bay hiện đúng tên khách, ví dụ **"Kính mời Anh Nam"**.
- Thiệp mở sẵn lịch tiệc của bên đã chọn.
- Khi khách bấm **Có / Không** tham dự (và chọn số người), Sheet tự ghi vào trang tính **"Xác nhận"**. Nếu khách đổi ý thì dòng cũ được cập nhật, không tạo thêm dòng.
- Lời chúc được ghi vào trang tính **"Lời chúc"** và hiện cho mọi khách cùng xem.

## Xem danh sách

- **Trong `admin.html` → tab Phản hồi**: xem tổng số khách, số người sẽ đến, ai không đến, ai chưa trả lời. Có lọc, tìm kiếm và nút **Tải file Excel (CSV)**.
- **Trong Google Sheet**: mọi dữ liệu nằm ở 3 trang tính *Khách mời*, *Xác nhận* và *Lời chúc*.

## Lưu ý

- Nếu chưa điền `api` thì thiệp vẫn chạy bình thường, nhưng phản hồi chỉ lưu trên máy của khách và bạn **không** nhận được.
- Ai mở thiệp bằng link chung (không có tên) thì phải tự nhập tên trước khi xác nhận. Phản hồi đó vẫn hiện trong tab Phản hồi, ghi chú "từ link chung".
- Mật khẩu admin chỉ dùng để xem danh sách và tạo/xoá khách. Đừng gửi link `admin.html` kèm mật khẩu cho người khác.
