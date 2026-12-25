/**
 * STATE.JS - Central Reactive Store & Event Bus
 * Quản lý trạng thái toàn cục ứng dụng và luồng dữ liệu hai chiều
 */

class AppStore {
    constructor() {
        this.listeners = new Map();
        
        // Khởi tạo trạng thái mặc định
        this.state = {
            currentView: 'dashboard',
            isSimulating: true,
            predictionInputs: {
                ph: 7.2,
                hardness: 180,
                solids: 14500,
                chloramines: 6.5,
                sulfate: 310,
                conductivity: 420,
                organic_carbon: 12.0,
                trihalomethanes: 60,
                turbidity: 2.5
            },
            lastPrediction: null,
            history: [],
            stations: [...(window.WATER_CONFIG?.stations || [])],
            alerts: [
                {
                    id: 'ALT-1',
                    type: 'warning',
                    station: 'Trạm Hồ Tây',
                    message: 'Độ đục vượt ngưỡng nhẹ (4.6 NTU > 3.5 NTU)',
                    time: '12 phút trước',
                    read: false
                },
                {
                    id: 'ALT-2',
                    type: 'info',
                    station: 'Trạm Thủ Đức',
                    message: 'Chỉ số WQI duy trì mức xuất sắc 94/100',
                    time: '25 phút trước',
                    read: false
                }
            ],
            unreadAlertCount: 2
        };
    }

    // Lấy một phần hoặc toàn bộ trạng thái
    getState(key) {
        return key ? this.state[key] : this.state;
    }

    // Cập nhật trạng thái và thông báo cho các component đã đăng ký
    setState(updates) {
        const oldState = { ...this.state };
        this.state = { ...this.state, ...updates };

        for (const [key, value] of Object.entries(updates)) {
            if (oldState[key] !== value) {
                this.emit(`change:${key}`, value, oldState[key]);
            }
        }
        this.emit('state:updated', this.state);
    }

    // Đăng ký nhận sự kiện (Publish/Subscribe)
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event).add(callback);

        // Trả về hàm hủy đăng ký (unsubscribe)
        return () => this.off(event, callback);
    }

    // Hủy đăng ký
    off(event, callback) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).delete(callback);
        }
    }

    // Phát sự kiện
    emit(event, ...args) {
        if (this.listeners.has(event)) {
            for (const callback of this.listeners.get(event)) {
                try {
                    callback(...args);
                } catch (err) {
                    console.error(`Error in event listener for "${event}":`, err);
                }
            }
        }
    }

    // Thêm cảnh báo mới vào danh sách
    addAlert(alert) {
        const newAlert = {
            id: 'ALT-' + Date.now(),
            time: 'Vừa xong',
            read: false,
            ...alert
        };
        const alerts = [newAlert, ...this.state.alerts.slice(0, 19)]; // Lưu tối đa 20 cảnh báo
        const unreadAlertCount = alerts.filter(a => !a.read).length;
        this.setState({ alerts, unreadAlertCount });
        this.emit('alert:new', newAlert);
    }

    // Đánh dấu tất cả cảnh báo đã đọc
    markAlertsRead() {
        const alerts = this.state.alerts.map(a => ({ ...a, read: true }));
        this.setState({ alerts, unreadAlertCount: 0 });
    }
}

// Khởi tạo Singleton Store trên Window
window.appStore = new AppStore();
