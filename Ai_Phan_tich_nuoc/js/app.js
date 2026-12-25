/**
 * APP.JS - Master Application Controller & Router
 * Khởi tạo ứng dụng, kết nối Store, điều phối chuyển đổi màn hình và chu kỳ cảm biến
 */

class AquaAIApp {
    constructor() {
        this.store = window.appStore;
        this.viewComponents = {
            dashboard: window.dashboardViewComponent,
            prediction: window.predictionViewComponent,
            batch: window.batchViewComponent,
            stations: window.stationsViewComponent,
            analytics: window.analyticsViewComponent,
            history: window.historyViewComponent
        };
        this.viewTitles = {
            dashboard: 'Bảng Điều Khiển Tổng Quan',
            prediction: 'Dự Đoán Chất Lượng Nước Đơn Mẫu',
            batch: 'Dự Đoán Hàng Loạt Qua Tệp CSV',
            stations: 'Giám Sát Mạng Lưới Trạm Quan Trắc IoT',
            analytics: 'Phân Tích Đa Chiều & Xu Hướng Chất Lượng Nước',
            history: 'Nhật Ký & Báo Cáo Chất Lượng Nước'
        };
    }

    init() {
        console.log('🚀 AquaAI Platform initializing...');

        // 1. Tải lịch sử phân tích từ StorageService
        const initialHistory = window.storageService.loadHistory();
        this.store.setState({ history: initialHistory });

        // 2. Render Navbar & Sidebar
        window.navbarComponent.render();
        window.sidebarComponent.render();

        // 3. Đăng ký các Reactive Listener từ EventBus
        this.registerStoreListeners();

        // 4. Kích hoạt màn hình mặc định ban đầu
        this.switchView(this.store.getState('currentView') || 'dashboard');

        // 5. Khởi động chu kỳ giả lập cảm biến IoT
        if (this.store.getState('isSimulating')) {
            window.sensorService.start();
        }

        console.log('✅ AquaAI Platform ready.');
    }

    registerStoreListeners() {
        // Khi thay đổi màn hình (currentView)
        this.store.on('change:currentView', (newView) => {
            this.switchView(newView);
        });

        // Khi nhận dữ liệu cảm biến mới từ trạm IoT
        this.store.on('sensors:updated', (stations) => {
            const currentView = this.store.getState('currentView');
            if (currentView === 'dashboard' && window.dashboardViewComponent) {
                window.dashboardViewComponent.updateTelemetry();
            } else if (currentView === 'stations' && window.stationsViewComponent) {
                window.stationsViewComponent.updateTelemetry();
            }
        });

        // Khi bật/tắt luồng IoT Simulation
        this.store.on('change:isSimulating', (isActive) => {
            if (isActive) {
                window.sensorService.start();
            } else {
                window.sensorService.stop();
            }
        });

        // Khi có cảnh báo mới
        this.store.on('alert:new', () => {
            if (window.navbarComponent) window.navbarComponent.render();
        });
    }

    switchView(viewName) {
        // Cập nhật tiêu đề trang trên Navbar
        const title = this.viewTitles[viewName] || 'Hệ Thống AquaAI';
        if (window.navbarComponent) {
            window.navbarComponent.updateTitle(title);
        }

        // Cập nhật trạng thái active trên Sidebar
        if (window.sidebarComponent) {
            window.sidebarComponent.render();
        }

        // Chuyển đổi hiển thị section
        const sections = document.querySelectorAll('.view-section');
        sections.forEach(sec => sec.classList.remove('active'));

        const targetSection = document.getElementById(`view-${viewName}`);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        // Kích hoạt render component tương ứng
        const comp = this.viewComponents[viewName];
        if (comp && typeof comp.render === 'function') {
            comp.render();
        }

        // Cuộn mượt lên đầu trang
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

// Chạy ứng dụng khi DOM sẵn sàng
document.addEventListener('DOMContentLoaded', () => {
    window.aquaAI = new AquaAIApp();
    window.aquaAI.init();
});
