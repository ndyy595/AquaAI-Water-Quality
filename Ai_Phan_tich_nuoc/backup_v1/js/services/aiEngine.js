/**
 * AIENGINE.JS - Mô phỏng Engine Trí Tuệ Nhân Tạo & Dự Đoán Chất Lượng Nước
 * Tính toán WQI, Phân loại Potability (An toàn/Nguy hại), SHAP Feature Importance & Khuyến nghị xử lý
 */

class WaterAIEngine {
    constructor() {
        this.config = window.WATER_CONFIG;
    }

    /**
     * Dự đoán toàn diện một mẫu nước
     * @param {Object} sample Các thông số {ph, hardness, solids, chloramines, sulfate, conductivity, organic_carbon, trihalomethanes, turbidity}
     * @returns {Object} Kết quả dự đoán chi tiết
     */
    predict(sample) {
        // 1. Tính toán WQI (Water Quality Index 0 - 100)
        const wqiResult = this.calculateWQI(sample);

        // 2. Chạy mô hình phân loại Potability (An toàn để uống hay Nguy hại)
        const potabilityResult = this.evaluatePotability(sample, wqiResult.score);

        // 3. Phân tích đóng góp từng đặc trưng (Feature Contributions)
        const featureAnalysis = this.analyzeFeatureContributions(sample);

        // 4. Sinh khuyến nghị giải pháp xử lý theo các chỉ số vi phạm
        const recommendations = this.generateRecommendations(sample, featureAnalysis.violations);

        return {
            id: 'PRED-' + Math.floor(100000 + Math.random() * 900000),
            timestamp: new Date().toISOString(),
            formattedTime: new Date().toLocaleString('vi-VN'),
            inputs: { ...sample },
            wqi: wqiResult.score,
            wqiCategory: wqiResult.category,
            wqiColor: wqiResult.color,
            isPotable: potabilityResult.isPotable,
            confidence: potabilityResult.confidence,
            verdictTitle: potabilityResult.isPotable ? "AN TOÀN ĐỂ SỬ DỤNG" : "NGUY CƠ Ô NHIỄM - KHÔNG NÊN UỐNG",
            verdictSubtitle: potabilityResult.isPotable 
                ? "Các thông số đều nằm trong ngưỡng an toàn theo tiêu chuẩn QCVN 01-1:2018/BYT." 
                : "Phát hiện một số chỉ số sinh hóa vượt ngưỡng cho phép, cần xử lý trước khi dùng.",
            featureAnalysis: featureAnalysis,
            recommendations: recommendations
        };
    }

    /**
     * Tính toán chỉ số WQI theo phương pháp chuẩn hóa đại số trọng số
     */
    calculateWQI(sample) {
        let totalWeightedScore = 0;
        let totalWeight = 0;

        for (const param of this.config.parameters) {
            const val = sample[param.id] !== undefined ? sample[param.id] : param.defaultVal;
            const weight = param.weight;
            totalWeight += weight;

            // Tính điểm con sub-index qi (0 - 100)
            let qi = 100;
            if (val < param.safeMin) {
                const diff = param.safeMin - val;
                const range = param.safeMin - param.min || 1;
                qi = Math.max(0, 100 - (diff / range) * 100);
            } else if (val > param.safeMax) {
                const diff = val - param.safeMax;
                const range = param.max - param.safeMax || 1;
                qi = Math.max(0, 100 - (diff / range) * 100);
            }

            totalWeightedScore += qi * weight;
        }

        const score = Math.round(totalWeightedScore / totalWeight);

        let category = "Rất tốt";
        let color = "#10b981"; // emerald

        if (score >= 85) {
            category = "Rất tốt (Sạch lý tưởng)";
            color = "#10b981";
        } else if (score >= 70) {
            category = "Tốt (Đạt tiêu chuẩn)";
            color = "#06b6d4";
        } else if (score >= 50) {
            category = "Trung bình (Cần theo dõi)";
            color = "#f59e0b";
        } else if (score >= 35) {
            category = "Kém (Ô nhiễm nhẹ)";
            color = "#f97316";
        } else {
            category = "Rất ô nhiễm (Nguy hại)";
            color = "#f43f5e";
        }

        return { score, category, color };
    }

    /**
     * Đánh giá tính uống được (Potability) dựa trên Ensemble ML Logic
     */
    evaluatePotability(sample, wqiScore) {
        let penalty = 0;
        let criticalViolations = 0;

        for (const param of this.config.parameters) {
            const val = sample[param.id];
            if (val !== undefined) {
                if (val < param.safeMin) {
                    const ratio = (param.safeMin - val) / (param.safeMin - param.min || 1);
                    penalty += ratio * 20;
                    if (ratio > 0.4) criticalViolations++;
                } else if (val > param.safeMax) {
                    const ratio = (val - param.safeMax) / (param.max - param.safeMax || 1);
                    penalty += ratio * 25;
                    if (ratio > 0.4) criticalViolations++;
                }
            }
        }

        // Tỷ lệ an toàn (0.0 -> 1.0)
        let safetyProbability = Math.max(0.05, Math.min(0.98, (wqiScore / 100) - (penalty / 100) * 0.4));
        if (criticalViolations >= 2) {
            safetyProbability = Math.min(safetyProbability, 0.28);
        }

        const isPotable = safetyProbability >= 0.55;
        const confidence = isPotable 
            ? Math.round(safetyProbability * 100 * 10) / 10 
            : Math.round((1 - safetyProbability) * 100 * 10) / 10;

        return { isPotable, confidence, probability: safetyProbability };
    }

    /**
     * Phân tích chi tiết từng chỉ số và phát hiện vi phạm
     */
    analyzeFeatureContributions(sample) {
        const items = [];
        const violations = [];

        for (const param of this.config.parameters) {
            const val = sample[param.id] !== undefined ? sample[param.id] : param.defaultVal;
            let status = 'safe'; // 'safe' | 'warning' | 'danger'
            let impact = 0; // -100 to +100
            let reason = 'Đạt tiêu chuẩn an toàn';

            if (val < param.safeMin) {
                status = val < (param.safeMin * 0.8) ? 'danger' : 'warning';
                impact = -1 * Math.round(((param.safeMin - val) / (param.safeMin - param.min || 1)) * 100);
                reason = param.dangerLow;
                violations.push({ param, val, status, reason, direction: 'low' });
            } else if (val > param.safeMax) {
                status = val > (param.safeMax * 1.25) ? 'danger' : 'warning';
                impact = -1 * Math.round(((val - param.safeMax) / (param.max - param.safeMax || 1)) * 100);
                reason = param.dangerHigh;
                violations.push({ param, val, status, reason, direction: 'high' });
            } else {
                impact = 10; // Đóng góp tích cực
            }

            items.push({
                id: param.id,
                name: param.name,
                unit: param.unit,
                value: val,
                safeMin: param.safeMin,
                safeMax: param.safeMax,
                status: status,
                impact: impact,
                reason: reason
            });
        }

        return { items, violations };
    }

    /**
     * Đề xuất giải pháp lọc và công nghệ xử lý nước thông minh
     */
    generateRecommendations(sample, violations) {
        const recs = [];

        if (violations.length === 0) {
            recs.push({
                type: 'optimal',
                title: 'Nguồn nước hoàn hảo',
                desc: 'Chất lượng nước đạt chuẩn tối ưu. Khuyến nghị duy trì kiểm tra định kỳ 3 tháng/lần và bảo dưỡng màng lọc thông thường.'
            });
            return recs;
        }

        // Kiểm tra từng nhóm chỉ số vi phạm
        const violIds = violations.map(v => v.param.id);

        if (violIds.includes('ph')) {
            const phVal = sample.ph;
            if (phVal < 6.5) {
                recs.push({
                    type: 'danger',
                    title: 'Điều chỉnh nâng pH (Khử tính Axit)',
                    desc: 'Lắp đặt cột lọc trung hòa chứa hạt Corosex hoặc sỏi canxit, hoặc châm dung dịch NaHCO3/NaOH định lượng.'
                });
            } else {
                recs.push({
                    type: 'warning',
                    title: 'Điều chỉnh hạ pH (Giảm kiềm)',
                    desc: 'Sục khí CO2 nhẹ hoặc bổ sung axit hữu cơ chuyên dụng trong xử lý nước cấp.'
                });
            }
        }

        if (violIds.includes('turbidity')) {
            recs.push({
                type: 'danger',
                title: 'Xử lý độ đục & Chất lơ lửng',
                desc: 'Bổ sung hóa chất keo tụ PAC (Poly Aluminium Chloride), lắng bùn kết hợp cột lọc cát thạch anh đa tầng và lõi lọc sợi PP 1 micron.'
            });
        }

        if (violIds.includes('hardness')) {
            recs.push({
                type: 'warning',
                title: 'Làm mềm nước (Khử Canxi & Magie)',
                desc: 'Sử dụng cột trao đổi ion hạt Cation (Resin) hoàn nguyên định kỳ bằng muối tinh khiết NaCl 99.5%.'
            });
        }

        if (violIds.includes('solids') || violIds.includes('conductivity') || violIds.includes('sulfate')) {
            recs.push({
                type: 'danger',
                title: 'Lắp hệ thống thẩm thấu ngược RO màng bán thấm',
                desc: 'Hàm lượng khoáng/muối hòa tan quá cao. Bắt buộc sử dụng công nghệ màng lọc RO (Reverse Osmosis) áp lực cao để khử triệt để ion kim loại và muối.'
            });
        }

        if (violIds.includes('organic_carbon') || violIds.includes('trihalomethanes') || violIds.includes('chloramines')) {
            recs.push({
                type: 'danger',
                title: 'Khử chất hữu cơ & Dư lượng hóa chất phụ THMs',
                desc: 'Trang bị cột lọc than hoạt tính gáo dừa hoạt hóa cao (Iodine > 1000) kết hợp đèn chiếu tia cực tím UV diệt khuẩn và sục khí Ozone.'
            });
        }

        return recs;
    }
}

// Gắn Instance vào Window
window.waterAIEngine = new WaterAIEngine();
