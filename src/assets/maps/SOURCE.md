# Nguồn dữ liệu bản đồ xã/phường

- Dữ liệu: [Vietnamese Provinces Database – GeoJSON](https://github.com/thanglequoc/vietnamese-provinces-database/tree/d0f710f5e3f00d0d386fe9c4cfd2ddb66ff48ddb/json/geojson).
- Phiên bản nguồn: `d0f710f5e3f00d0d386fe9c4cfd2ddb66ff48ddb`.
- Ranh giới từng tỉnh nằm trong thư mục `<mã tỉnh>_<provinceCodeName>/wards` của nguồn.
- Giấy phép repository nguồn: [MIT](https://github.com/thanglequoc/vietnamese-provinces-database/blob/d0f710f5e3f00d0d386fe9c4cfd2ddb66ff48ddb/LICENSE).

Script `scripts/generate-ward-map.mjs` chuyển GeoJSON sang SVG path bằng phép chiếu
Mercator, fit vào viewBox 640 × 640. Các vòng polygon và lỗ được giữ lại;
tọa độ được làm tròn tới 0.01 đơn vị SVG.

JSON phục vụ giao diện chỉ chứa metadata hành chính và hình dạng bản đồ.
Thông tin phiên bản và đường dẫn nguồn được ghi ở tài liệu này, không đưa vào JSON.
