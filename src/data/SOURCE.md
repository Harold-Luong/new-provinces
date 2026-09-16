# Nguồn danh mục hành chính

Hai file `provinces.json` và `wards.json` là snapshot được tạo bằng
`npm run generate:locations`, không tải dữ liệu từ server khi ứng dụng chạy.

- Mã và tên tỉnh: thuộc tính `id="VNxx"` và `name` trong
  [`vietnam-provinces.svg`](../assets/vietnam-provinces.svg). Giữ tên đang dùng
  trên bản đồ để danh sách và đường dẫn nhất quán.
- Mã, tên và quan hệ tỉnh–xã: các file `../assets/maps/<mã tỉnh>-wards.json`.
  Nguồn gốc và revision được ghi tại [maps/SOURCE.md](../assets/maps/SOURCE.md).
- Snapshot hiện gồm 34 tỉnh/thành phố và 3.321 xã/phường. Đây là dữ liệu của repo,
  không tự đồng bộ các thay đổi từ nguồn bên ngoài.

Sau khi sửa hoặc tạo lại bản đồ, chạy lại lệnh tạo danh mục và `npm test`.
Chỉ metadata được sao chép; SVG path không được đưa vào danh mục để các trang
danh sách không phải tải dữ liệu ranh giới lớn.
