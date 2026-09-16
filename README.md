# Dọc Việt Nam

Bản đồ và danh mục tỉnh/thành, xã/phường. Giao diện dùng nền giấy sáng, màu xanh rêu,
hỗ trợ desktop và điện thoại; tìm kiếm ngay khi nhập, có thể dùng tên không dấu.

## Chạy ứng dụng

```bash
npm install
npm run dev
```

Kiểm tra tự động: `npm test`. Build bản phát hành: `npm run build`.

## Danh mục tỉnh/thành phố và xã/phường cục bộ

FE dùng dữ liệu được đóng gói cùng ứng dụng:

- `src/data/provinces.json`: 34 tỉnh/thành phố, gồm `code`, `name`.
- `src/data/wards.json`: 3.321 xã/phường, nhóm theo mã tỉnh; mỗi mục gồm
  `code`, `name`, `provinceCode`. Các mã là chuỗi để giữ số 0 đầu.
- `src/services/locationCatalog.js`: tra danh mục và tìm tỉnh theo slug.

Đây là snapshot từ dữ liệu bản đồ đang có trong repo. Tên tỉnh lấy từ SVG Việt Nam,
tên và mã xã/phường lấy từ các JSON bản đồ; xem `src/data/SOURCE.md`.
FE không gọi API danh sách tỉnh/xã, không đọc hoặc ghi cache `provinces` trong
localStorage. URL mở trực tiếp cũng tra danh mục cục bộ. Danh sách xã/phường không
cần tải file ranh giới bản đồ; chỉ trang chi tiết tỉnh mới tải file đó.
Ứng dụng không dùng API backend. Các trang Place, bộ lọc/phân trang địa điểm và
HTTP client đã được gỡ bỏ. File ranh giới được tải từ tài nguyên tĩnh của chính FE.

Sau khi cập nhật dữ liệu bản đồ, tạo lại danh mục rồi kiểm tra và build:

```bash
npm run generate:locations
npm test
npm run build
```

Lệnh tạo danh mục chỉ đọc file trong repo, không cần mạng và không tự chạy khi
`dev`/`build`. Commit hai file JSON được tạo để bản triển khai dùng cùng snapshot.

## Tạo bản đồ xã/phường cho một tỉnh

Dùng Node 22+ và kết nối mạng, truyền mã tỉnh gồm 2 chữ số (giữ số 0 đầu):

```bash
node scripts/generate-ward-map.mjs 80  # Tây Ninh
node scripts/generate-ward-map.mjs 48  # Đà Nẵng
node scripts/generate-ward-map.mjs 01  # Hà Nội
```

Mỗi lần chạy tạo hoặc cập nhật `src/assets/maps/<mã tỉnh>-wards.json`.
Script tự tìm thư mục tỉnh và số xã/phường trong phiên bản dữ liệu nguồn cố định
(`revision` trong script); muốn lấy phiên bản nguồn khác, đổi `revision` rồi tạo lại.
Thông tin nguồn và giấy phép được ghi trong `src/assets/maps/SOURCE.md`.

Trang chi tiết tự nhận file bản đồ theo mã tỉnh. Chỉ tải JSON ranh giới khi mở tỉnh có dữ liệu;
file được lưu trong bộ nhớ của phiên trang và có thể thử lại nếu tải lỗi.
Nếu chưa có file ranh giới hoặc tải bản đồ lỗi, danh mục xã/phường vẫn hiển thị.
Lỗi tải bản đồ có nút thử lại.
Sau khi cập nhật bản đồ, chạy `npm run generate:locations` để đồng bộ danh mục;
sau đó tải lại trang dev hoặc build/deploy lại bản triển khai.
Script không tự chạy trong `npm run dev` hoặc `npm run build`.

## Màu xã/phường đã đi

Chọn một xã/phường trên bản đồ (hoặc trong danh sách trên trang chi tiết), rồi bấm
**Đánh dấu đã đi**. Để xóa dấu, chọn lại nơi đó và bấm **Bỏ đánh dấu**.
Sau khi phóng to bằng nút **+**, giữ chuột trái hoặc chạm và kéo để di chuyển
bản đồ. Thao tác kéo không chọn hoặc đánh dấu xã/phường. Bấm **Toàn tỉnh** để
trở về 100% và vị trí ban đầu; khi ở 100%, vuốt trên điện thoại vẫn cuộn trang.
Có thể chọn vùng bằng phím Enter/Space. Di chuột sang vùng khác chỉ xem thông tin,
không đổi xã/phường đang chọn để đánh dấu.

Màu bản đồ, số xã/phường đã đi, chú thích và dấu trong danh sách cập nhật ngay.
Mỗi mã xã có một màu RGB cố định; dấu “Đã đi” giúp nhận biết cả khi không phân biệt màu.
Dấu được lưu trong localStorage (`visited-wards:v1`), giữ nguyên khi tải lại trang;
các dấu đã lưu từ phiên bản trước vẫn được đọc bình thường. Không gọi API.

Dữ liệu chỉ lưu trên trình duyệt hiện tại, chưa đồng bộ giữa các thiết bị. Nếu trình
duyệt không cho lưu, giao diện thông báo rằng thay đổi chỉ được giữ trong phiên này.
Màu xám nghĩa là chưa đánh dấu, không khẳng định xã đó chưa từng được ghé.

## Các màn hình

- `/`: trang khám phá với bản đồ và danh sách tìm nhanh tỉnh/thành.
- `/map`: bản đồ Việt Nam dạng SVG, chọn tỉnh để xem bản đồ và danh sách xã/phường.
- `/provinces`: danh sách tỉnh/thành phố, tìm kiếm có hoặc không dấu.
- `/provinces/:provinceNameSlug`: trang chi tiết với bản đồ, tìm kiếm xã/phường và đánh dấu đã đi.
- `/provinces/:provinceNameSlug/wards`: danh sách xã/phường của tỉnh.

Ví dụ: `/provinces/da-nang`. Chọn tỉnh từ bản đồ hoặc danh sách để mở trang chi tiết,
không dùng modal. Trang có liên kết trở về bản đồ Việt Nam và danh sách tỉnh/thành;
nút Back của trình duyệt hoạt động bình thường. URL cũ `/map?province=48` tự chuyển
sang trang chi tiết Đà Nẵng. Trang danh sách `/provinces/da-nang/wards` vẫn được giữ.
URL mở trực tiếp tra tỉnh theo danh mục cục bộ, không bắt buộc có `history.state`.
Các URL Place cũ tự chuyển về danh sách xã/phường của tỉnh tương ứng.

Khi triển khai dùng history mode, cấu hình máy chủ trả `index.html` cho các route giao diện.
Không cần cấu hình hoặc triển khai backend API. Script tạo bản đồ từ nguồn GitHub
chỉ cần mạng khi chủ động chạy để cập nhật dữ liệu; ứng dụng không chạy script này.
