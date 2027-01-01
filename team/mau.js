/* Made-up data for team/?mau and the tests: every name, task and amount here is
   invented. Shows the page without signing in, and doubles as a sample of the
   morning digest's shape (see "Morning digest" in data.js). */
"use strict";
var MAU = (function () {
  const digest = day => {
    const d = n => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
    const kenh = "https://claude.ai/messages";
    return {
      headline: "Hai việc gấp đều cần quyết hôm nay, chiều trống để học.",
      // as many as a busy day really has, so the board is tried at its full size
      pending: [
        { title: "Duyệt ảnh màn hình mới của app mẫu", channel: "development", waits_on: "me", with: "Tân", urgency: "now", due: d(-1), link: "https://ltk84.github.io/team/?mau", channel_link: kenh },
        { title: "Trả lời Ngân: hôm nay còn khoản tiền mặt nào không?", channel: "finance", waits_on: "me", with: "Ngân", urgency: "now", due: day, kind: "question", channel_link: kenh },
        { title: "Chọn màu cho bìa sổ mẫu", channel: "schedule", waits_on: "me", with: "Nhật", urgency: "now", due: day, note: "Còn hai màu, phí in 320.000đ.", channel_link: kenh },
        { title: "Mua hộp bút mới", channel: "Everything", waits_on: "me", with: "Thư", urgency: "now", due: d(1), channel_link: kenh },
        { title: "Tưới mấy chậu cây ở ban công", channel: "schedule", waits_on: "me", with: "Nhật", urgency: "now", due: d(1), channel_link: kenh },
        { title: "Đóng lại gáy sách", channel: "schedule", waits_on: "tiệm sách", with: "Nhật", urgency: "now", due: d(1), note: "Họ hẹn gọi lại khi xong.", channel_link: kenh },
        { title: "Ba khoản chi chưa rõ category", channel: "finance", waits_on: "me", with: "Ngân", urgency: "soon", due: d(2), note: "Tổng 145k, từ thứ Ba.", channel_link: kenh },
        { title: "Đọc bản nháp tài liệu mẫu", channel: "work", waits_on: "me", with: "Nhật", urgency: "soon", channel_link: kenh },
        { title: "Câu trả lời về bảng mẫu", channel: "work", waits_on: "An", with: "Nhật", urgency: "soon", due: d(3), channel_link: kenh },
        { title: "Thử công thức bánh mới", channel: "Everything", waits_on: "me", with: "Thư", urgency: "soon", channel_link: kenh },
        { title: "Xếp lại ảnh mẫu theo năm", channel: "development", waits_on: "me", with: "Tân", urgency: "soon", channel_link: kenh },
        { title: "Chọn khung tranh cho phòng khách", channel: "Everything", waits_on: "me", with: "Thư", urgency: "soon", channel_link: kenh },
        { title: "Trả lời Ngân: tiền hoa tuần này ghi vào mục nào?", channel: "finance", waits_on: "me", with: "Ngân", urgency: "soon", kind: "question", channel_link: kenh },
        { title: "Trả lời Thư: bó hoa gửi vào buổi nào?", channel: "Everything", waits_on: "me", with: "Thư", urgency: "soon", kind: "question", channel_link: kenh },
        { title: "Trả lời Ngân: quỹ nhóm mẫu chia mấy người?", channel: "finance", waits_on: "me", with: "Ngân", urgency: "soon", kind: "question", channel_link: kenh },
        { title: "Trả lời Nhật: dời buổi vẽ sang Chủ nhật được không?", channel: "schedule", waits_on: "me", with: "Nhật", urgency: "soon", kind: "question", channel_link: kenh },
        { title: "Đặt bàn cho tiệc mẫu", channel: "schedule", waits_on: "me", with: "Nhật", urgency: "later", channel_link: kenh },
        { title: "Thay pin đồng hồ treo tường", channel: "finance", waits_on: "me", with: "Ngân", urgency: "later", channel_link: kenh },
        { title: "Chọn cây cho góc bếp", channel: "Everything", waits_on: "me", with: "Thư", urgency: "later", channel_link: kenh },
        { title: "Trả lời Thư: có cần in thêm thiệp mời không?", channel: "Everything", waits_on: "me", with: "Thư", urgency: "later", due: d(8), kind: "question", channel_link: kenh },
        { title: "Trả lời Tân: app ghi chú đặt tên gì?", channel: "development", waits_on: "me", with: "Tân", urgency: "later", kind: "question", channel_link: kenh },
        { title: "Trả lời Khang: có muốn đổi sang xà đơn không?", channel: "Everything", waits_on: "me", with: "Khang", urgency: "later", kind: "question", channel_link: kenh },
        { title: "Giữ hay bỏ chồng tạp chí cũ?", channel: "Everything", waits_on: "me", urgency: "later", kind: "question", channel_link: kenh }
      ],
      night: [
        { who: "Tân", items: [{ title: "Sửa lỗi cuộn ngang ở app mẫu" }, { title: "Đưa bản thử lên để bạn xem", link: "https://ltk84.github.io/team/?mau" }] },
        { who: "Thư", items: [{ title: "Gom ghi chú từ ba kênh về một chỗ" }, { title: "Tra giờ mở cửa của tiệm mẫu" }, { title: "Soạn nháp mail hỏi lịch, chưa gửi" }, { title: "Dọn danh sách việc trùng" }, { title: "Lưu link tài liệu buổi học" }] },
        { who: "Ngân", items: [{ title: "Ghi 4 khoản, tổng 412.000đ" }] },
        { who: "Khang", items: [] }
      ],
      plan: [
        { who: "Thư", title: "Gửi tin sáng", start: "07:00" },
        { who: "me", title: "Chạy nhẹ 5 km", start: "06:30", end: "07:15", area: "Personal" },
        { who: "me", title: "Họp nhóm mẫu", start: "09:30", end: "10:30", area: "Work", task_id: "m1" },
        { who: "me", title: "Viết tài liệu thiết kế", start: "10:30", end: "12:00", area: "Work", main: true, task_id: "m2" },
        { who: "me", title: "Gọi lại cho An", start: "11:00", end: "11:30", area: "Work" },
        { who: "me", title: "Học chương 4", start: "14:00", end: "16:30", area: "School", main: true, task_id: "m3" },
        { who: "me", title: "Nấu ăn, mua đồ 200k", start: "18:30", end: "19:30", area: "Personal" },
        { who: "Khang", title: "Nhắc buổi tập", start: "19:30" },
        { who: "me", title: "Ôn thẻ", start: "21:00", end: "22:00", area: "School" },
        { who: "Ngân", title: "Hỏi khoản chi trong ngày", start: "21:00" },
        { who: "me", title: "Trả sách thư viện", area: "Personal" }
      ],
      unread: []
    };
  };
  return { digest: digest };
})();
if (typeof module !== "undefined") module.exports = MAU;

if (typeof TEAM !== "undefined" && typeof window !== "undefined") (function () {
  const today = TEAM.vnDay(Date.now()), day = n => TEAM.addDays(today, n), later = x => Promise.resolve(x);
  const row = (n, c) => Object.assign({ day: day(n), at: day(n) + "T04:03:00+07:00" }, TEAM.checkDaily(c));
  const before = MAU.digest(day(-1));
  before.headline = ""; before.pending = before.pending.slice(6, 15); before.unread = ["work"];
  const t = (i, n, ar, s, e, c, h) => ({ i: i, n: n, ar: ar, s: s, e: e, c: !!c, h: !!h });
  TEAM.signedIn = () => true;
  TEAM.signOut = () => later();
  // ?mau=cu and ?mau=trong show an old digest and none at all
  TEAM.readDaily = () => later(/mau=trong/.test(location.search) ? [] : /mau=cu/.test(location.search) ? [row(-1, before)] : [row(0, MAU.digest(today)), row(-1, before)]);
  TEAM.readTime = () => later({
    today: [t("m1", "Họp nhóm mẫu", "Work", "09:30", "10:30", true), t("m2", "Viết tài liệu thiết kế", "Work", "10:45", "12:15"), t("m3", "Học chương 4", "School", "14:00", "16:30"), t("m4", "Uống nước", "Personal", "08:00", "08:05", true, true), t("m5", "Gửi lại biên bản họp", "Work", "16:45", "17:15")],
    late: 1, added: [{ h: "08:15", n: "Mua đồ 200k" }], aws: 120,
    wt: [0, -2, -4, -6, -8].map((n, i) => ({ d: day(n), w: 61.5 + i * 0.3 })), se: [-1, -3, -6].map(n => ({ d: day(n) }))
  });
  TEAM.readLedger = () => later({
    sp: [{ n: "Personal", s: 2350000 }, { n: "Nhóm mẫu", s: 90000 }], over: 1, last: today,
    env: [{ n: "Ăn uống", sp: "Personal", s: 1100000, a: 1000000 }, { n: "Đi lại", sp: "Personal", s: 300000, a: 500000 }, { n: "Đồ chung", sp: "Nhóm mẫu", s: 90000, a: 0 }],
    days: Array.from({ length: 14 }, (x, i) => ({ d: day(i - 13), s: [100, 40, 0, 120, 60, 90, 30, 150, 70, 20, 110, 50, 80, 60][i] * 1000 })),
    debt: [{ n: "Người mẫu A", o: 150000 }, { n: "Người mẫu B", o: 60000 }], log: [{ h: "08:20", n: "Quán mẫu", a: -45000 }]
  });
})();
