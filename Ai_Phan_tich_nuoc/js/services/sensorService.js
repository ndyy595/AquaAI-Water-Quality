/**
 * SENSORSERVICE.JS - Mô phỏng Luồng Dữ Liệu IoT Thời Gian Thực từ các Trạm Quan Trắc
 * Cập nhật định kỳ chỉ số pH, Oxy hòa tan DO, Độ đục, Nhiệt độ và tính toán WQI trực tuyến
 */

class SensorService {
    constructor() {
        this.store = window.appStore;
        this.timer = null;
        this.updateIntervalMs = 3500; // Cập nhật mỗi 3.5 giây
    }

    start() {
        if (this.timer) return;
        this.timer = setInterval(() => this.tick(), this.updateIntervalMs);
    }

    stop() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    tick() {
        if (!this.store.getState('isSimulating')) return;

        const stations = this.store.getState('stations').map(station => {
            // Dao động tự nhiên ngẫu nhiên
            const deltaPh = (Math.random() - 0.48) * 0.08;
            const deltaTurbidity = (Math.random() - 0.5) * 0.15;
            const deltaTds = Math.round((Math.random() - 0.5) * 80);
            const deltaDo = (Math.random() - 0.5) * 0.1;
            const deltaTemp = (Math.random() - 0.5) * 0.1;

            const newPh = Math.max(5.5, Math.min(9.0, Number((station.readings.ph + deltaPh).toFixed(1))));
            const newTurbidity = Math.max(0.5, Math.min(9.5, Number((station.readings.turbidity + deltaTurbidity).toFixed(1))));
            const newTds = Math.max(6000, Math.min(35000, station.readings.tds + deltaTds));
            const newDo = Math.max(2.0, Math.min(9.0, Number((station.readings.do + deltaDo).toFixed(1))));
            const newTemp = Math.max(20.0, Math.min(34.0, Number((station.readings.temp + deltaTemp).toFixed(1))));

            // Tính toán lại WQI sơ bộ
            let wqi = station.wqi;
            if (newTurbidity > 4.5 || newPh < 6.5 || newPh > 8.5) {
                wqi = Math.max(45, wqi - 1);
            } else if (newTurbidity < 2.0 && newPh >= 7.0 && newPh <= 8.0) {
                wqi = Math.min(98, wqi + 1);
            }

            let status = 'online';
            if (wqi < 60) status = 'warning';
            if (wqi < 40) status = 'danger';

            return {
                ...station,
                status,
                wqi,
                readings: {
                    ph: newPh,
                    turbidity: newTurbidity,
                    tds: newTds,
                    do: newDo,
                    temp: newTemp
                },
                updated: "Vừa xong"
            };
        });

        this.store.setState({ stations });
        this.store.emit('sensors:updated', stations);
    }
}

// Khởi tạo Singleton
window.sensorService = new SensorService();
