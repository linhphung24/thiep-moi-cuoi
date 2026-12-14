/* =========================================================
   CẤU HÌNH THIỆP CƯỚI — sửa các thông tin ở đây.
   Những chỗ ghi "SỬA" là dữ liệu mẫu, hãy thay bằng thông tin thật.
   ========================================================= */
window.WEDDING = {
  groom: { name: "Đức Linh", fullName: "Đức Linh" },       // SỬA: họ tên đầy đủ chú rể
  bride: { name: "Phương Nhi", fullName: "Phương Nhi" },   // SỬA: họ tên đầy đủ cô dâu

  // Thứ tự tên trên thiệp: "groom-first" (Đức Linh trước) hoặc "bride-first"
  nameOrder: "groom-first",

  families: {
    trai: { label: "Nhà trai", father: "Ông Nguyễn Văn A", mother: "Bà Trần Thị B", place: "Hà Nội" },   // SỬA
    gai:  { label: "Nhà gái",  father: "Ông Lê Văn C",     mother: "Bà Phạm Thị D", place: "Hà Nội" },   // SỬA
  },

  // Mỗi bên có lễ thành hôn, tiệc cưới, lịch trình riêng.
  // datetime theo định dạng "YYYY-MM-DDTHH:mm" (giờ Việt Nam).
  events: {
    trai: {
      ceremony: {
        title: "Lễ thành hôn",
        datetime: "2027-01-03T11:00",                       // SỬA
        lunar: "Nhằm ngày 26 tháng 11 năm Bính Ngọ",         // SỬA
        place: "Tư gia nhà trai",
        address: "Trung tâm văn hóa Ngũ Hiệp",           // SỬA
        map: "https://maps.google.com/?q=Hà+Nội",            // SỬA: link Google Maps
      },
      party: {
        datetime: "2027-01-17T11:00",                       // SỬA
        lunar: "Nhằm ngày 10 tháng 12 năm Bính Ngọ",
        venue: "Trung tâm tiệc cưới ...",                   // SỬA
        address: "Số 12 phố ..., Hà Nội",                    // SỬA
        map: "https://maps.google.com/?q=Hà+Nội",
      },
      schedule: [
        { time: "09:00", text: "Đón khách" },
        { time: "09:30", text: "Lễ rước dâu" },
        { time: "10:00", text: "Lễ gia tiên" },
        { time: "10:30", text: "Chụp ảnh lưu niệm" },
        { time: "11:00", text: "Tiệc thân mật" },
      ],
    },
    gai: {
      ceremony: {
        title: "Lễ vu quy",
        datetime: "2027-01-16T09:00",                       // SỬA
        lunar: "Nhằm ngày 09 tháng 12 năm Bính Ngọ",
        place: "Tư gia nhà gái",
        address: "Số 2 phố DEF, Quận UVW, Hà Nội",           // SỬA
        map: "https://maps.google.com/?q=Hà+Nội",
      },
      party: {
        datetime: "2027-01-16T11:00",                       // SỬA
        lunar: "Nhằm ngày 09 tháng 12 năm Bính Ngọ",
        venue: "Nhà hàng ...",                              // SỬA
        address: "Số 34 phố ..., Hà Nội",                    // SỬA
        map: "https://maps.google.com/?q=Hà+Nội",
      },
      schedule: [
        { time: "09:00", text: "Đón khách" },
        { time: "09:30", text: "Lễ ăn hỏi" },
        { time: "10:00", text: "Lễ gia tiên" },
        { time: "10:30", text: "Chụp ảnh lưu niệm" },
        { time: "11:00", text: "Tiệc thân mật" },
      ],
    },
  },

  // Ảnh cưới: đặt file vào thư mục assets/photos/ rồi liệt kê ở đây.
  // Ảnh đầu tiên dùng cho trang "Save the date". Nếu thiếu ảnh, thiệp hiện khung minh hoạ.
  photos: [
    "assets/photos/1.jpg",
    "assets/photos/2.jpg",
    "assets/photos/3.jpg",
    "assets/photos/4.jpg",
    "assets/photos/5.jpg",
  ],

  // Gợi ý màu trang phục
  dressColors: ["#f1e9da", "#d9b07a", "#c9807f", "#9aae8c", "#7d6253"],

  // Quà mừng: thông tin chuyển khoản (qr là đường dẫn ảnh QR, có thể để trống)
  gifts: {
    trai: { bank: "Vietcombank", account: "0123456789", owner: "NGUYEN DUC LINH", qr: "" },   // SỬA
    gai:  { bank: "Techcombank", account: "9876543210", owner: "NGUYEN PHUONG NHI", qr: "" },  // SỬA
  },

  // Nhạc nền (đặt file mp3 vào assets/music.mp3). Để "" nếu không dùng.
  music: "assets/music.mp3",

  // Link Google Apps Script để nhận Xác nhận tham dự & Lời chúc (xem README.md).
  // Để "" thì thiệp vẫn chạy, chỉ là phản hồi không được lưu lại.
  endpoint: "https://script.google.com/macros/s/AKfycbwRHruvDNRUhk_8fyXCf2a0Z71T1PbrYrw_2gzDlEy7XiHrbg8LflqyUBzNDxDJJmtFNQ/exec",
};
