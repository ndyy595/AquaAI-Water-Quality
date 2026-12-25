/**
 * CONFIG.JS - Cấu hình hệ thống, Tiêu chuẩn chất lượng nước QCVN & WHO, Presets & Trạm quan trắc
 * Hệ Thống Phân Tích & Dự Đoán Chất Lượng Nước AI
 */

window.WATER_CONFIG = {
    appName: "AquaAI - Phân Tích & Dự Đoán Chất Lượng Nước",
    version: "2.4.0",
    standards: "QCVN 01-1:2018/BYT & WHO Guidelines",

    // 9 Chỉ số cốt lõi trong mô hình Machine Learning dự đoán tính an toàn (Water Potability)
    parameters: [
        {
            id: "ph",
            name: "Độ pH",
            unit: "pH",
            min: 0,
            max: 14,
            step: 0.1,
            defaultVal: 7.2,
            safeMin: 6.5,
            safeMax: 8.5,
            weight: 0.15, // Trọng số trong công thức WQI
            desc: "Thang đo tính axit hoặc kiềm. Nước uống lý tưởng có pH trung tính 6.5 - 8.5.",
            dangerLow: "pH < 6.5: Nước có tính axit, ăn mòn đường ống, hòa tan kim loại nặng.",
            dangerHigh: "pH > 8.5: Nước có tính kiềm cao, gây vị đắng, đóng cặn canxi."
        },
        {
            id: "hardness",
            name: "Độ cứng (Hardness)",
            unit: "mg/L",
            min: 50,
            max: 350,
            step: 1,
            defaultVal: 180,
            safeMin: 100,
            safeMax: 250,
            weight: 0.10,
            desc: "Nồng độ ion Canxi (Ca2+) và Magie (Mg2+) kết tủa. Gây cặn bám nếu quá cao.",
            dangerLow: "Độ cứng quá thấp (< 100 mg/L) thiếu khoáng chất vi lượng thiết yếu.",
            dangerHigh: "Độ cứng > 250 mg/L gây tắc nghẽn ống dẫn, nguy cơ sỏi thận."
        },
        {
            id: "solids",
            name: "Tổng chất rắn hòa tan (TDS)",
            unit: "ppm",
            min: 1000,
            max: 50000,
            step: 100,
            defaultVal: 14500,
            safeMin: 1000,
            safeMax: 20000,
            weight: 0.12,
            desc: "Tổng lượng khoáng chất, muối, kim loại hòa tan trong một thể tích nước.",
            dangerLow: "Nước khử khoáng hoàn toàn không có lợi khi uống lâu dài.",
            dangerHigh: "TDS > 20,000 ppm biểu hiện nước ô nhiễm nặng, nhiễm mặn hoặc khoáng lạ."
        },
        {
            id: "chloramines",
            name: "Chloramines",
            unit: "ppm",
            min: 1,
            max: 14,
            step: 0.1,
            defaultVal: 6.5,
            safeMin: 2.0,
            safeMax: 8.0,
            weight: 0.12,
            desc: "Chất khử trùng nước sinh hoạt từ Clo và Amoniac. Vượt ngưỡng gây kích ứng.",
            dangerLow: "Chloramines < 2 ppm không đủ khả năng diệt khuẩn vi sinh trong đường ống.",
            dangerHigh: "Chloramines > 8 ppm gây mùi clo nồng nặc, kích ứng niêm mạc mắt và da."
        },
        {
            id: "sulfate",
            name: "Sulfate (SO4²⁻)",
            unit: "mg/L",
            min: 100,
            max: 500,
            step: 1,
            defaultVal: 310,
            safeMin: 150,
            safeMax: 350,
            weight: 0.10,
            desc: "Hợp chất vô cơ tự nhiên hoặc từ chất thải công nghiệp.",
            dangerLow: "Hàm lượng tự nhiên bình thường.",
            dangerHigh: "Sulfate > 350 mg/L tạo vị chát đắng và có tác dụng nhuận tràng tiêu chảy."
        },
        {
            id: "conductivity",
            name: "Độ dẫn điện",
            unit: "μS/cm",
            min: 100,
            max: 800,
            step: 5,
            defaultVal: 420,
            safeMin: 200,
            safeMax: 500,
            weight: 0.08,
            desc: "Đo khả năng dẫn dòng điện của nước, tỷ lệ thuận với nồng độ ion hòa tan.",
            dangerLow: "Độ dẫn điện thấp đặc trưng cho nước cất hoặc nước mưa tinh khiết.",
            dangerHigh: "Độ dẫn điện > 500 μS/cm báo hiệu ô nhiễm muối khoáng hoặc nước thải rò rỉ."
        },
        {
            id: "organic_carbon",
            name: "Carbon hữu cơ (TOC)",
            unit: "mg/L",
            min: 2,
            max: 30,
            step: 0.1,
            defaultVal: 12.0,
            safeMin: 2,
            safeMax: 15,
            weight: 0.13,
            desc: "Tổng lượng carbon hữu cơ trong nước, nguồn dinh dưỡng cho vi khuẩn phát triển.",
            dangerLow: "Rất tốt, ít nguy cơ vi sinh vật phát triển.",
            dangerHigh: "TOC > 15 mg/L chứng tỏ nước nhiễm rác thải hữu cơ, phân bón hoặc bùn lầy."
        },
        {
            id: "trihalomethanes",
            name: "Trihalomethanes (THMs)",
            unit: "μg/L",
            min: 10,
            max: 130,
            step: 1,
            defaultVal: 60,
            safeMin: 10,
            safeMax: 80,
            weight: 0.10,
            desc: "Sản phẩm phụ nguy hiểm hình thành khi clo phản ứng với chất hữu cơ tự nhiên.",
            dangerLow: "Mức an toàn tuyệt đối.",
            dangerHigh: "THMs > 80 μg/L có nguy cơ sinh ung thư và độc tố gan mật lâu dài."
        },
        {
            id: "turbidity",
            name: "Độ đục (Turbidity)",
            unit: "NTU",
            min: 0.5,
            max: 10,
            step: 0.1,
            defaultVal: 2.5,
            safeMin: 0.5,
            safeMax: 3.5,
            weight: 0.10,
            desc: "Độ mất độ trong suốt do các hạt lơ lửng, bùn đất và vi sinh vật.",
            dangerLow: "Nước trong suốt đạt tiêu chuẩn thẩm mỹ cao.",
            dangerHigh: "Độ đục > 3.5 NTU che chắn cho vi khuẩn sống sót qua các bước khử trùng."
        }
    ],

    // Bộ kịch bản mẫu nạp nhanh (Quick Presets)
    presets: [
        {
            id: "tap_water",
            name: "Nước máy sinh hoạt (Đạt chuẩn)",
            badge: "An toàn",
            color: "emerald",
            values: {
                ph: 7.3,
                hardness: 165,
                solids: 11500,
                chloramines: 5.8,
                sulfate: 280,
                conductivity: 360,
                organic_carbon: 8.5,
                trihalomethanes: 45,
                turbidity: 1.4
            }
        },
        {
            id: "ground_water_iron",
            name: "Nước ngầm nhiễm phèn & Canxi",
            badge: "Cảnh báo",
            color: "amber",
            values: {
                ph: 5.6,
                hardness: 310,
                solids: 24500,
                chloramines: 4.2,
                sulfate: 410,
                conductivity: 590,
                organic_carbon: 14.8,
                trihalomethanes: 62,
                turbidity: 4.8
            }
        },
        {
            id: "industrial_polluted",
            name: "Nước thải công nghiệp ô nhiễm",
            badge: "Nguy hại",
            color: "rose",
            values: {
                ph: 4.8,
                hardness: 340,
                solids: 42000,
                chloramines: 11.5,
                sulfate: 480,
                conductivity: 750,
                organic_carbon: 26.5,
                trihalomethanes: 118,
                turbidity: 8.9
            }
        },
        {
            id: "natural_spring",
            name: "Nước suối nguồn tự nhiên",
            badge: "Rất tốt",
            color: "emerald",
            values: {
                ph: 7.6,
                hardness: 130,
                solids: 8400,
                chloramines: 2.1,
                sulfate: 195,
                conductivity: 240,
                organic_carbon: 4.5,
                trihalomethanes: 18,
                turbidity: 0.8
            }
        },
        {
            id: "urban_lake_rain",
            name: "Nước hồ đô thị sau mưa lớn",
            badge: "Ô nhiễm nhẹ",
            color: "amber",
            values: {
                ph: 6.2,
                hardness: 220,
                solids: 28500,
                chloramines: 7.9,
                sulfate: 365,
                conductivity: 510,
                organic_carbon: 18.2,
                trihalomethanes: 78,
                turbidity: 5.7
            }
        }
    ],

    // Danh sách 5 Trạm quan trắc IoT trực tuyến
    stations: [
        {
            id: "STN-01",
            name: "Trạm Sông Sài Gòn (Cầu Bình Lợi)",
            province: "TP. Hồ Chí Minh",
            status: "online",
            wqi: 68,
            readings: { ph: 6.9, turbidity: 3.8, tds: 15400, do: 4.5, temp: 28.5 },
            updated: "Vừa cập nhật"
        },
        {
            id: "STN-02",
            name: "Trạm Nhà Máy Nước Thủ Đức",
            province: "TP. Thủ Đức",
            status: "online",
            wqi: 94,
            readings: { ph: 7.4, turbidity: 1.2, tds: 9200, do: 6.8, temp: 27.2 },
            updated: "1 phút trước"
        },
        {
            id: "STN-03",
            name: "Trạm Hồ Tây (Đường Thanh Niên)",
            province: "Hà Nội",
            status: "warning",
            wqi: 58,
            readings: { ph: 7.9, turbidity: 4.6, tds: 19800, do: 3.8, temp: 24.1 },
            updated: "3 phút trước"
        },
        {
            id: "STN-04",
            name: "Trạm Sông Đồng Nai (KCN Biên Hòa)",
            province: "Đồng Nai",
            status: "online",
            wqi: 72,
            readings: { ph: 6.7, turbidity: 2.9, tds: 14100, do: 5.2, temp: 29.0 },
            updated: "Vừa cập nhật"
        },
        {
            id: "STN-05",
            name: "Trạm Sông Hương (Cầu Dã Viên)",
            province: "Thừa Thiên Huế",
            status: "online",
            wqi: 91,
            readings: { ph: 7.1, turbidity: 1.5, tds: 8600, do: 6.5, temp: 25.8 },
            updated: "2 phút trước"
        }
    ]
};
window.API_CONFIG = {
    BACKEND_URL: "http://127.0.0.1:8000",
    PREDICT_ENDPOINT: "/api/predict",
    MODEL_INFO_ENDPOINT: "/api/model-info"
};