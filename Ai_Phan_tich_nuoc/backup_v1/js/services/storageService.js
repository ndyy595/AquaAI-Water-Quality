/**
 * STORAGESERVICE.JS - Quản lý Lưu Trữ LocalStorage & Dữ Liệu Lịch Sử Kiểm Tra
 * Tự động tạo dữ liệu mẫu ban đầu để giao diện phong phú và chân thực
 */

class StorageService {
    constructor() {
        this.STORAGE_KEY = 'aqua_ai_history_records_v1';
    }

    /**
     * Tải danh sách lịch sử từ LocalStorage hoặc khởi tạo dữ liệu mẫu
     */
    loadHistory() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    return parsed;
                }
            }
        } catch (e) {
            console.warn('Lỗi đọc LocalStorage:', e);
        }

        // Tạo dữ liệu hạt giống ban đầu (Seed data)
        const seedHistory = [
            {
                id: 'PRED-842109',
                timestamp: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
                formattedTime: new Date(Date.now() - 1000 * 60 * 35).toLocaleString('vi-VN'),
                locationName: 'Nhà máy Nước Thủ Đức (Bể lọc số 3)',
                inputs: { ph: 7.3, hardness: 165, solids: 10500, chloramines: 5.4, sulfate: 275, conductivity: 345, organic_carbon: 8.2, trihalomethanes: 44, turbidity: 1.3 },
                wqi: 93,
                wqiCategory: 'Rất tốt (Sạch lý tưởng)',
                isPotable: true,
                confidence: 96.8,
                verdictTitle: 'AN TOÀN ĐỂ SỬ DỤNG'
            },
            {
                id: 'PRED-751240',
                timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
                formattedTime: new Date(Date.now() - 1000 * 60 * 120).toLocaleString('vi-VN'),
                locationName: 'Trạm Sông Sài Gòn (Thượng nguồn Cát Lái)',
                inputs: { ph: 6.2, hardness: 235, solids: 26400, chloramines: 8.4, sulfate: 390, conductivity: 540, organic_carbon: 18.5, trihalomethanes: 86, turbidity: 6.1 },
                wqi: 52,
                wqiCategory: 'Trung bình (Cần theo dõi)',
                isPotable: false,
                confidence: 89.2,
                verdictTitle: 'NGUY CƠ Ô NHIỄM - KHÔNG NÊN UỐNG'
            },
            {
                id: 'PRED-632911',
                timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
                formattedTime: new Date(Date.now() - 1000 * 60 * 240).toLocaleString('vi-VN'),
                locationName: 'Nước giếng khoan Hộ dân Huyện Củ Chi',
                inputs: { ph: 5.7, hardness: 290, solids: 21800, chloramines: 4.0, sulfate: 360, conductivity: 510, organic_carbon: 13.5, trihalomethanes: 58, turbidity: 4.2 },
                wqi: 61,
                wqiCategory: 'Trung bình (Cần theo dõi)',
                isPotable: false,
                confidence: 84.5,
                verdictTitle: 'NGUY CƠ Ô NHIỄM - KHÔNG NÊN UỐNG'
            },
            {
                id: 'PRED-521908',
                timestamp: new Date(Date.now() - 1000 * 60 * 480).toISOString(),
                formattedTime: new Date(Date.now() - 1000 * 60 * 480).toLocaleString('vi-VN'),
                locationName: 'Hồ Dầu Tiếng - Kênh Đông',
                inputs: { ph: 7.1, hardness: 145, solids: 11800, chloramines: 4.9, sulfate: 245, conductivity: 310, organic_carbon: 9.8, trihalomethanes: 51, turbidity: 2.1 },
                wqi: 88,
                wqiCategory: 'Rất tốt (Sạch lý tưởng)',
                isPotable: true,
                confidence: 94.2,
                verdictTitle: 'AN TOÀN ĐỂ SỬ DỤNG'
            },
            {
                id: 'PRED-410882',
                timestamp: new Date(Date.now() - 1000 * 60 * 720).toISOString(),
                formattedTime: new Date(Date.now() - 1000 * 60 * 720).toLocaleString('vi-VN'),
                locationName: 'Trạm xả thải Khu Công Nghiệp Sóng Thần',
                inputs: { ph: 4.6, hardness: 335, solids: 39500, chloramines: 11.8, sulfate: 470, conductivity: 740, organic_carbon: 25.4, trihalomethanes: 115, turbidity: 8.8 },
                wqi: 24,
                wqiCategory: 'Rất ô nhiễm (Nguy hại)',
                isPotable: false,
                confidence: 98.7,
                verdictTitle: 'NGUY CƠ Ô NHIỄM - KHÔNG NÊN UỐNG'
            }
        ];

        this.saveHistory(seedHistory);
        return seedHistory;
    }

    /**
     * Lưu danh sách lịch sử vào LocalStorage
     */
    saveHistory(records) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(records));
        } catch (e) {
            console.error('Không thể lưu LocalStorage:', e);
        }
    }

    /**
     * Thêm một bản ghi mới vào đầu danh sách
     */
    addRecord(record) {
        const history = this.loadHistory();
        const updated = [record, ...history.slice(0, 99)]; // Giữ tối đa 100 bản ghi
        this.saveHistory(updated);
        return updated;
    }

    /**
     * Xóa sạch lịch sử
     */
    clearHistory() {
        try {
            localStorage.removeItem(this.STORAGE_KEY);
        } catch (e) {
            console.error(e);
        }
    }
}

// Khởi tạo Singleton
window.storageService = new StorageService();
