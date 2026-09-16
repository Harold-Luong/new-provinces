// Node 22+:
// node scripts/generate-ward-map.mjs 80

import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const repository = "thanglequoc/vietnamese-provinces-database";
const revision = "d0f710f5e3f00d0d386fe9c4cfd2ddb66ff48ddb";

const root = "json/geojson";

const rawBase =
    `https://raw.githubusercontent.com/${repository}/${revision}`;

// File này chứa:
// Province.Code
// Province.CodeName
// Province.Wards[].Code
// Province.Wards[].CodeName
const metadataUrl =
    `${rawBase}/json/full_json_generated_data_vn_units.json`;

// Cache trong cùng một process Node.
// Nếu generate 34 tỉnh thì metadata chỉ download 1 lần.
let metadataPromise;

async function downloadJson(url, fetchImpl = fetch) {
    const response = await fetchImpl(url, {
        signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
        throw new Error(`${response.status}: ${url}`);
    }

    return response.json();
}

async function getMetadata(fetchImpl = fetch) {
    if (!metadataPromise) {
        metadataPromise = downloadJson(metadataUrl, fetchImpl)
            .catch(error => {
                // Cho phép retry nếu lần đầu lỗi.
                metadataPromise = undefined;
                throw error;
            });
    }

    return metadataPromise;
}

export async function generateWardMap(
    provinceCode,
    {
        output = new URL("../src/assets/maps/", import.meta.url),
        fetchImpl = fetch,
    } = {},
) {
    if (
        typeof provinceCode !== "string"
        || !/^\d{2}$/.test(provinceCode)
    ) {
        throw new Error(
            "Mã tỉnh phải gồm 2 chữ số, ví dụ: 01, 48, 80.",
        );
    }

    // ----------------------------------------
    // 1. Lấy metadata bằng RAW GitHub
    // Không gọi api.github.com
    // ----------------------------------------

    const provinces = await getMetadata(fetchImpl);

    const province = provinces.find(
        item => item.Code === provinceCode,
    );

    if (!province) {
        throw new Error(
            `Không tìm thấy tỉnh có mã ${provinceCode}.`,
        );
    }

    if (!province.CodeName) {
        throw new Error(
            `Tỉnh ${provinceCode} không có CodeName.`,
        );
    }

    if (!Array.isArray(province.Wards) || !province.Wards.length) {
        throw new Error(
            `Tỉnh ${provinceCode} chưa có danh sách xã/phường.`,
        );
    }

    // ----------------------------------------
    // 2. Tạo URL trực tiếp tới raw GeoJSON
    // ----------------------------------------

    const provinceDirectory =
        `${root}/${province.Code}_${province.CodeName}`;

    const wardsMetadata = province.Wards;

    // ----------------------------------------
    // 3. Download GeoJSON
    // Chạy tối đa 6 request song song
    // ----------------------------------------

    const features = [];

    let index = 0;

    const workers = Array.from(
        {
            length: Math.min(6, wardsMetadata.length),
        },
        async () => {
            while (true) {
                const currentIndex = index++;

                if (currentIndex >= wardsMetadata.length) {
                    break;
                }

                const ward = wardsMetadata[currentIndex];

                const filePath =
                    `${provinceDirectory}/wards/`
                    + `${ward.Code}_${ward.CodeName}.geojson`;

                const url = `${rawBase}/${filePath}`;

                const collection = await downloadJson(
                    url,
                    fetchImpl,
                );

                if (collection.features?.length !== 1) {
                    throw new Error(
                        `Unexpected features: ${ward.Code}_${ward.CodeName}.geojson`,
                    );
                }

                features.push(collection.features[0]);
            }
        },
    );

    await Promise.all(workers);

    features.sort((a, b) =>
        String(a.id).localeCompare(String(b.id)),
    );

    // ----------------------------------------
    // 4. Mercator projection
    // ----------------------------------------

    function project([longitude, latitude]) {
        if (
            !Number.isFinite(longitude)
            || !Number.isFinite(latitude)
            || Math.abs(latitude) >= 90
        ) {
            throw new Error(
                "Invalid boundary coordinates.",
            );
        }

        const radians = Math.PI / 180;

        return [
            longitude * radians,

            -Math.log(
                Math.tan(
                    Math.PI / 4
                    + latitude * radians / 2,
                ),
            ),
        ];
    }

    // ----------------------------------------
    // 5. Project Polygon / MultiPolygon
    // ----------------------------------------

    const projected = features.map(feature => {
        const geometry = feature.geometry;

        if (
            !["Polygon", "MultiPolygon"]
                .includes(geometry?.type)
        ) {
            throw new Error(
                `Expected polygon geometry: ${feature.id}`,
            );
        }

        const polygons =
            geometry.type === "Polygon"
                ? [geometry.coordinates]
                : geometry.coordinates;

        if (
            !polygons.length
            || polygons.some(
                polygon =>
                    !polygon.length
                    || polygon.some(
                        ring => ring.length < 4,
                    ),
            )
        ) {
            throw new Error(
                `Empty or invalid polygon rings: ${feature.id}`,
            );
        }

        return {
            feature,

            rings: polygons.flatMap(
                polygon =>
                    polygon.map(
                        ring => ring.map(project),
                    ),
            ),
        };
    });

    // ----------------------------------------
    // 6. Tính bounding box
    // ----------------------------------------

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const { rings } of projected) {
        for (const ring of rings) {
            for (const [x, y] of ring) {
                minX = Math.min(minX, x);
                minY = Math.min(minY, y);

                maxX = Math.max(maxX, x);
                maxY = Math.max(maxY, y);
            }
        }
    }

    const extent = Math.max(
        maxX - minX,
        maxY - minY,
    );

    if (!Number.isFinite(extent) || extent <= 0) {
        throw new Error(
            "Invalid boundary extent.",
        );
    }

    // ----------------------------------------
    // 7. Convert sang SVG coordinate
    // ----------------------------------------

    const size = 640;
    const padding = 16;

    const scale =
        (size - padding * 2) / extent;

    const offsetX =
        (size - (maxX - minX) * scale) / 2;

    const offsetY =
        (size - (maxY - minY) * scale) / 2;

    const wards = projected.map(
        ({ feature, rings }) => ({
            code: String(feature.id),

            name:
                feature.properties?.fullName,

            path: rings
                .map(ring => {
                    const points = ring
                        .map(([x, y]) => {
                            const svgX =
                                (x - minX) * scale
                                + offsetX;

                            const svgY =
                                (y - minY) * scale
                                + offsetY;

                            return `${+svgX.toFixed(2)},${+svgY.toFixed(2)}`;
                        })
                        .filter(
                            (point, i, all) =>
                                i === 0
                                || point !== all[i - 1],
                        );

                    return `M${points.join("L")}Z`;
                })
                .join(""),
        }),
    );

    // ----------------------------------------
    // 8. Validate
    // ----------------------------------------

    if (
        new Set(
            wards.map(ward => ward.code),
        ).size !== wardsMetadata.length
        || wards.some(
            ward =>
                !/^\d{5}$/.test(ward.code)
                || typeof ward.name !== "string"
                || !ward.name.trim()
                || !ward.path,
        )
    ) {
        throw new Error(
            "Invalid or duplicate ward metadata.",
        );
    }

    // ----------------------------------------
    // 9. Save JSON
    // ----------------------------------------

    const data = {
        provinceCode,

        provinceName: province.FullName,

        provinceCodeName: province.CodeName,

        viewBox: "0 0 640 640",

        wards,
    };

    const basename =
        `${provinceCode}-wards`;

    await mkdir(output, {
        recursive: true,
    });

    await writeFile(
        new URL(
            `${basename}.json`,
            output,
        ),

        JSON.stringify(data) + "\n",
    );

    return data;
}

// ----------------------------------------
// CLI
// ----------------------------------------

if (
    process.argv[1]
    && import.meta.url
    === pathToFileURL(
        resolve(process.argv[1]),
    ).href
) {
    try {
        if (process.argv.length !== 3) {
            throw new Error(
                "Cách dùng: node scripts/generate-ward-map.mjs <mã tỉnh>, ví dụ: 80",
            );
        }

        const data =
            await generateWardMap(
                process.argv[2],
            );

        console.log(
            `Đã tạo src/assets/maps/`
            + `${data.provinceCode}-wards.json `
            + `(${data.wards.length} xã/phường).`,
        );
    } catch (error) {
        console.error(error.message);

        process.exitCode = 1;
    }
}
