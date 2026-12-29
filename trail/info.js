// Everything on the page that is words, not maths. Page numbers are those of the Runner Guide (80 pages); food at the stations also from the race page. Both read 26 Dec 2026.
var TRAIL_INFO=(function(){
  function t(d,h,m){return Date.UTC(2027,0,d,h-7,m||0)/1000;}
  return {
  // miss: what happens when the item is missing at a check (guide p. 59 to 61)
  gear:[
    {miss:'out',title:'Thiếu là bị loại',items:[
      ['phone','Điện thoại luôn bật','Không để máy bay, không để im lặng, không tắt.'],
      ['gps','Đồng hồ GPS có sẵn GPX của giải','Sạc đầy, đủ pin cho cả cuộc đua.'],
      ['water','Bình nước từ 1 L','Bình kín, đóng mở được. Không dùng túi nilon.'],
      ['blanket','Chăn giữ nhiệt','Tối thiểu 1,40 × 2 m.'],
      ['whistle','Còi',''],
      ['lamp','Đèn đội đầu và pin dự phòng cho đèn','Nên từ 200 lumen. Đèn điện thoại không tính. Đêm 9/1 gần như không có trăng.'],
      ['aid','Túi sơ cứu','Có băng cá nhân và khăn sát trùng.'],
      ['jacket','Áo mưa có mũ liền','Chống thấm, thoáng khí, đường may dán kín. Nên từ 10.000 Schmerber.'],
      ['pack','Balo hoặc đai chạy','Mang suốt cuộc đua, chip gắn dọc phía sau.'],
      ['bandage','Băng thun tự dính','Tối thiểu 100 × 6 cm.']]},
    {miss:'30',title:'Thiếu bị cộng 30 phút',items:[
      ['id','CCCD hoặc hộ chiếu','Bản giấy cũng được.'],
      ['power','Sạc dự phòng cho điện thoại',''],
      ['light','Đèn nháy LED hoặc áo phản quang',''],
      ['bowl','Tô và muỗng nĩa cá nhân','Trạm có món nóng nhưng không phát tô, muỗng.'],
      ['food','Đồ ăn dự trữ','Nên khoảng 800 kcal, ví dụ 2 gel và 2 thanh năng lượng 65 g.']]},
    {miss:'15',title:'Thiếu bị cộng 15 phút',items:[
      ['cup','Ly cá nhân từ 150 ml','Bình có nắp không tính là ly.'],
      ['cap','Nón, bandana hoặc khăn ống','']]}],
  weather:[['tights','Quần dài, hoặc quần bó và tất che kín chân',''],['warm','Áo giữ ấm dài tay',''],['wind','Áo gió',''],['glasses','Kính mát',''],['neck','Nón che gáy',''],['sun','Kem chống nắng','Nên từ SPF 50.'],['shoes','Giày trail kín, đế chắc',''],['cash','Ít tiền mặt','']],
  extra:[['blister','Miếng dán phồng chân',''],['chafe','Kem chống cọ xát',''],['tape','Băng dán cơ','']],
  todo:[
    {title:'Trước khi lên Đà Lạt',items:[
      ['gpx','Nạp GPX của giải vào đồng hồ','Mã QR ở trang 58 của sổ tay giải. Trang này đã có sẵn bản ngày 10/12.'],
      ['try','Chạy thử một buổi dài với đủ balo','Mang đúng giày, tất, đèn và đồ ăn sẽ dùng hôm thi.'],
      ['eat','Thử hết gel, viên muối, nước điện giải','Món nào chưa thử thì đừng dùng hôm thi.'],
      ['live','Cài LiveTrail và nhận hồ sơ của mình','Giải khuyên dùng để nhận tin trong lúc chạy.'],
      ['mail','Tìm lại mã QR trong mail đăng ký','Cần khi nhận BIB.']]},
    {title:'Thứ Năm hoặc thứ Sáu, 7 và 8/1',items:[
      ['bib','Nhận BIB và race kit','Không phát vào sáng thi. Mang CCCD bản gốc hoặc VNeID, và mã đăng ký.'],
      ['chip','Thử chip ngay sau khi nhận, gắn dọc sau balo','Đừng gập hay bẻ chip.'],
      ['wave','Xem số wave in trên BIB, chọn lại trong Cài đặt','Wave 1 chạy 05:00, wave 2 chạy 05:10.'],
      ['brief','Nghe phổ biến đường chạy','Hỏi lại cut-off ở Gan Reo và Elephant Hill.'],
      ['air','Thử mở trang này khi tắt mạng','Tối 8/1, bật máy bay, mở trang, rồi nhớ tắt máy bay.'],
      ['charge','Sạc đồng hồ, điện thoại, đèn, sạc dự phòng','']]},
    {title:'Sáng thứ Bảy, 9/1',items:[
      ['bag','Gửi túi đồ về đích','Quần áo khô, áo ấm, dép. Ghi số BIB, chống nước, không bỏ tiền hay đồ quý.'],
      ['pen','Vào khu xuất phát','Mở từ 04:10.']]}],
  // start, end, title, words, place
  schedule:[
    {day:'Thứ Năm 7/1',items:[[t(7,10),t(7,18),'Nhận BIB và race kit','Quảng trường Lâm Viên. Web ghi mở từ 08:00, sổ tay ghi 10:00.',1]]},
    {day:'Thứ Sáu 8/1',items:[[t(8,8),t(8,20),'Nhận BIB và race kit','Quảng trường Lâm Viên. Đây là ngày cuối.'],[t(8,14),t(8,15),'Phổ biến đường chạy','Quảng trường Lâm Viên. Có phần hỏi đáp.'],[t(8,16),t(8,17),'Khai mạc','Quảng trường Lâm Viên.']]},
    {day:'Thứ Bảy 9/1',items:[[t(9,3,30),t(9,5),'Gửi túi đồ về đích','Quảng trường Lâm Viên.'],[t(9,4,10),t(9,5),'Mở khu xuất phát',''],[t(9,5),t(9,5,10),'Xuất phát','Wave 1 lúc 05:00, wave 2 lúc 05:10.'],[t(9,23,40),0,'Đóng đường chạy','Đích ở Đường hầm điêu khắc.']]},
    {day:'Chủ Nhật 10/1',items:[[t(10,0),t(10,8,30),'Lấy túi đồ ở đích','Quầy đóng lúc 08:30.'],[t(10,9),t(10,11),'Lấy túi còn sót lại','Quảng trường Lâm Viên.'],[t(10,8),t(10,10),'Bế mạc và trao giải','Quảng trường Lâm Viên.']]}],
  // d drinks and electrolytes, h hot drinks, f fruit and snacks, s side dishes, m hot meal and soup, b bag, c gear check (guide p. 31 and 57)
  // stop: what happens when one stops here (guide p. 33). tip: for the leg that ends here.
  stations:[
    {has:'dhfs',stop:'Xe đón sau giờ cut-off, về Clay Tunnel.',tip:'Trời còn tối, đường qua phố rồi vào rừng thông. Bắt đầu ăn từ khoảng phút 30, đừng đợi đói.'},
    {has:'dhfsm',stop:'Xe chờ tới 2 giờ, về Clay Tunnel.',tip:'Nắng bắt đầu lên. Ăn đều tay để tới trạm vẫn thấy ngon miệng.'},
    {has:'dhfm',stop:'Xe chờ tới 3 giờ, về Lâm Viên.',tip:'Trạm này có món nóng, còn Gan Reo thì không. Ăn no vừa ở đây.'},
    {has:'dhfsc',stop:'Xe chờ tới 1 giờ, về Lâm Viên.',tip:'Đổ dốc dài đúng lúc nóng nhất, giữ đùi. Có kiểm tra đồ bắt buộc ở Gan Reo, để đồ dễ lấy.'},
    {has:'dhfm',stop:'Xe chờ tới 3 giờ, về Lâm Viên.',tip:'Ngắn nhưng dốc. Ăn món nóng và châm đầy mọi bình ở Elephant Hill, vì chặng sau dài nhất.'},
    {has:'dhfm',stop:'Xe chờ tới 2 giờ, về Clay Tunnel.',tip:'Chặng dài nhất và leo nhiều nhất, không có trạm nào ở giữa. Ăn từng ít một ngay cả khi đang leo.'},
    {has:'dhf',stop:'Xe chờ tới 2 giờ, về Clay Tunnel.',tip:'Trời tối và lạnh dần. Mặc thêm áo trước khi rời trạm, đeo đèn sẵn. Đồ mặn thường dễ nuốt hơn lúc này.'},
    {has:'dhfmb',stop:'',tip:'Chặng cuối. Mang vừa đủ cho nhẹ.'}],
  services:{d:'nước, điện giải pha sẵn',h:'trà, cà phê, nước nóng',f:'trái cây, bánh, kẹo',s:'món ăn kèm',m:'món nóng và súp',c:'kiểm tra đồ bắt buộc',b:'lấy túi đồ'},
  notes:[
    {id:'mark',title:'Vạch dẫn đường',lines:['Dây cam có dải phản quang, cách nhau 10 đến 50 m, và bảng trắng mũi tên đỏ.','Ở ngã rẽ: đi theo mũi tên và hai dây cam liên tiếp. Dấu X đỏ là sai đường.','Không còn thấy dấu nào thì quay lại dấu gần nhất.','GPS lệch với dấu trên đường thì theo dấu trên đường.'],src:'Sổ tay giải, trang 38'},
    {id:'stop',title:'Khi muốn dừng lại',lines:['Dừng ở trạm gần nhất và báo nhân viên, hoặc gọi số khẩn cấp in trên BIB.','Giữ BIB để lên xe, ăn uống và nhận hỗ trợ y tế.','Xe đón chờ ở mỗi trạm khác nhau, xem trong từng trạm ở phần Các trạm.'],src:'Sổ tay giải, trang 32 và 33'},
    {id:'safe',title:'An toàn và thời tiết',lines:['Ngày có thể trên 30°C, đêm có thể xuống 5°C, kèm gió, mưa và sương.','Không uống ibuprofen, diclofenac, naproxen hay thuốc cùng nhóm khi chạy.','Nghe sấm: rời đỉnh và sống núi ngay, tránh cây đứng một mình.','Phải ngồi chờ: mặc hết đồ khô, quấn kín chăn giữ nhiệt.','Dừng giúp người bị nạn thì ghi lại số phút, ban tổ chức sẽ trừ cho.'],src:'Sổ tay giải, trang 35 và 40 đến 43'},
    {id:'rule',title:'Dễ bị phạt',lines:['Kiểm tra đồ bất chợt ở trạm. Thiếu món nào phải kiếm đủ mới được đi tiếp.','Xả rác là bị loại.','Để điện thoại im lặng, tắt máy hoặc chế độ máy bay có thể bị phạt giờ hoặc loại.','Ban tổ chức có thể đổi cut-off trong ngày, và dừng người khó kịp về đích.'],src:'Sổ tay giải, trang 5, 7, 36 và 41'},
    {id:'bus',title:'Xe từ đích về Lâm Viên',lines:['Tối thứ Bảy: 18:00, 19:30, 20:30, rồi mỗi giờ một chuyến từ 21:00 đến 23:00.','Đêm và sáng Chủ Nhật: mỗi giờ một chuyến từ 00:00 đến 08:00.'],src:'Sổ tay giải, trang 14'}],
  fuel:[
    ['Ăn','30 đến 50 g carb mỗi giờ, chia nhỏ 20 đến 30 phút một lần.','ISSN'],
    ['Uống','450 đến 750 ml mỗi giờ là khung để tính lượng mang theo. Uống khi khát, đừng uống dồn: uống quá nhiều làm loãng natri trong máu.','ISSN, WMS'],
    ['Muối','500 đến 700 mg natri trong mỗi lít nước, tính cả viên muối và đồ mặn.','ISSN'],
    ['Đạm','5 đến 10 g mỗi giờ. Món nóng ở trạm lo phần này.','ISSN'],
    ['Đầy bụng, buồn nôn','Đi chậm lại, bớt ăn một lúc rồi ăn lại từng ít.','ISSN'],
    ['Caffeine','Để dành nửa sau, 1 đến 2 mg cho mỗi kg một lần, và chỉ khi đã quen.','ISSN'],
    ['Trước ngày chạy','Hai ngày trước ăn nhiều tinh bột hơn thường ngày. Sáng thi ăn món quen, dễ tiêu.','ISSN']]
  };
})();
if(typeof module!=='undefined')module.exports=TRAIL_INFO;
