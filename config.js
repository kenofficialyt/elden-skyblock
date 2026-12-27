// Chỗ DUY NHẤT cần sửa khi có địa chỉ server, link mạng xã hội hoặc trailer.
// Để trống "" thì trang tự hiện "Sắp công bố" hoặc ẩn mục đó.
window.ELDEN = {
  // Địa chỉ người chơi nhập vào Minecraft, ví dụ "play.tenmien.vn"
  diaChi: "",

  // Cổng cho người chơi Bedrock (điện thoại)
  congBedrock: "19132",

  // Link trailer YouTube, ví dụ "https://youtu.be/xxxxxxxxxxx"
  trailer: "https://www.youtube.com/watch?v=6kXk03qN12Q",

  // Link cộng đồng. Mục nào trống sẽ không hiện.
  lienKet: {
    Discord: "https://discord.gg/QAZDuSDM4r",
    Facebook: "",
    TikTok: "",
    YouTube: ""
  },

  // Lịch cố định, giờ Việt Nam. Đổi lịch trong server thì sửa cả ở đây.
  lich: {
    suKienMoiGio: 2,          // cứ 2 giờ một lần, tính từ 00:00
    suKienPhut: 10,           // kéo dài 10 phút
    boss: ["12:30", "16:30", "20:30", "22:30"],
    bossPhut: 10,
    congHub: ["11:30", "18:30", "21:30"],
    congHubPhut: 15,          // lâu nhất, thường xong sớm hơn
    doanHang: ["11:00", "15:00", "19:00", "21:00"],
    doanHangPhut: 15,
    thuongNhanTu: "2026-12-26T20:00:00+07:00",
    thuongNhanMoiNgay: 3,
    thuongNhanPhut: 60
  }
};
