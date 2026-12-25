/**
 * REPORTSERVICE.JS - Dịch Vụ Xuất Báo Cáo, Tải File CSV/JSON & In Phiếu Kết Quả
 * Hỗ trợ xuất dữ liệu phân tích và chia sẻ báo cáo chuẩn kỹ thuật
 */

class ReportService {
    /**
     * Xuất danh sách các mẫu nước ra định dạng file CSV
     */
    exportToCSV(records, filename = 'Bao_cao_chat_luong_nuoc_AquaAI.csv') {
        if (!records || records.length === 0) {
            alert('Không có dữ liệu để xuất!');
            return;
        }

        const headers = [
            'Mã Kiểm Tra (ID)',
            'Thời Gian',
            'Địa Điểm / Tên Mẫu',
            'Độ pH',
            'Độ Cứng (mg/L)',
            'TDS (ppm)',
            'Chloramines (ppm)',
            'Sulfate (mg/L)',
            'Độ Dẫn Điện (μS/cm)',
            'TOC (mg/L)',
            'THMs (μg/L)',
            'Độ Đục (NTU)',
            'Chỉ Số WQI',
            'Đánh Giá WQI',
            'Kết Luận AI',
            'Độ Tin Cậy (%)'
        ];

        const rows = records.map(r => [
            `"${r.id || ''}"`,
            `"${r.formattedTime || r.timestamp || ''}"`,
            `"${r.locationName || 'Mẫu kiểm tra trực tiếp'}"`,
            r.inputs?.ph ?? '',
            r.inputs?.hardness ?? '',
            r.inputs?.solids ?? '',
            r.inputs?.chloramines ?? '',
            r.inputs?.sulfate ?? '',
            r.inputs?.conductivity ?? '',
            r.inputs?.organic_carbon ?? '',
            r.inputs?.trihalomethanes ?? '',
            r.inputs?.turbidity ?? '',
            r.wqi ?? '',
            `"${r.wqiCategory || ''}"`,
            `"${r.isPotable ? 'An Toàn' : 'Nguy Hại'}"`,
            r.confidence ?? ''
        ]);

        const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    /**
     * Tải kết quả kiểm tra đơn lẻ dưới dạng file JSON cấu trúc
     */
    exportToJSON(predictionData) {
        const jsonString = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(predictionData, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", jsonString);
        downloadAnchor.setAttribute("download", `Ket_qua_du_doan_${predictionData.id}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    }

    /**
     * Kích hoạt hộp thoại in phiếu phân tích
     */
    printReport() {
        window.print();
    }
}

// Khởi tạo Singleton
window.reportService = new ReportService();
