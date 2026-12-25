/**
 * STATIONSVIEW.JS - Màn Hình Giám Sát Mạng Lưới Trạm Quan Trắc IoT Trực Tuyến
 * Hiển thị thẻ trạm chi tiết, cảm biến đo đạc trực tiếp và trạng thái thiết bị thực địa
 */

class StationsViewComponent {
    constructor() {
        this.store = window.appStore;
        this.container = document.getElementById('view-stations');
    }

    render() {
        if (!this.container) return;

        const stations = this.store.getState('stations') || [];

        this.container.innerHTML = `
            <div class="space-y-6">
                <!-- Header Card -->
                <div class="glass-card card-glow-emerald p-6">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="badge badge-cyan">Mạng Lưới SCADA & IoT</span>
                                <span class="text-xs text-slate-400">Giao Thức MQTT / Modbus RTU</span>
                            </div>
                            <h2 class="text-2xl font-bold text-white mt-1">Giám Sát Trực Tuyến 5 Trạm Quan Trắc Trọng Điểm</h2>
                            <p class="text-slate-400 text-sm mt-0.5">
                                Dữ liệu cảm biến tự động thu thập liên tục từ các lưu vực sông ngòi, nhà máy xử lý nước sạch và hồ chứa đô thị.
                            </p>
                        </div>
                        <div class="flex items-center gap-3">
                            <div class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300">
                                <span class="status-dot active"></span>
                                <span>Chu kỳ quét: <b>3.5s / lần</b></span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Stations Grid -->
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="stations-grid-container">
                    ${stations.map(st => this.renderStationCard(st)).join('')}
                </div>
            </div>
        `;

        this.initIcons();
        this.bindEvents();
    }

    renderStationCard(st) {
        const isOnline = st.status === 'online';
        const isWarning = st.status === 'warning';

        return `
            <div class="glass-card interactive p-5 flex flex-col justify-between station-card" id="station-card-${st.id}">
                <div>
                    <!-- Station Header -->
                    <div class="flex items-start justify-between gap-3 mb-3">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="status-dot ${isOnline ? 'active' : isWarning ? 'warning' : 'danger'}"></span>
                                <span class="text-xs font-mono font-bold text-cyan-400">${st.id}</span>
                                <span class="text-[10px] text-slate-400">• ${st.province}</span>
                            </div>
                            <h3 class="text-base font-bold text-white mt-1 line-clamp-1">${st.name}</h3>
                        </div>

                        <!-- WQI Score Badge -->
                        <div class="text-right">
                            <div class="text-2xl font-black font-mono ${
                                st.wqi >= 80 ? 'text-emerald-400' : st.wqi >= 60 ? 'text-cyan-400' : 'text-amber-400'
                            }">
                                ${st.wqi}
                            </div>
                            <span class="text-[10px] uppercase font-bold text-slate-400">WQI</span>
                        </div>
                    </div>

                    <!-- Sensor Readings 2x2 Grid -->
                    <div class="grid grid-cols-2 gap-2 mt-4">
                        <div class="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
                            <span class="text-[10px] text-slate-400 uppercase font-semibold">Độ pH</span>
                            <div class="text-sm font-bold font-mono text-white mt-0.5" id="reading-ph-${st.id}">
                                ${st.readings.ph}
                            </div>
                            <span class="text-[10px] ${st.readings.ph >= 6.5 && st.readings.ph <= 8.5 ? 'text-emerald-400' : 'text-rose-400'}">
                                ${st.readings.ph >= 6.5 && st.readings.ph <= 8.5 ? 'Chuẩn' : 'Vượt'}
                            </span>
                        </div>

                        <div class="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
                            <span class="text-[10px] text-slate-400 uppercase font-semibold">Độ Đục</span>
                            <div class="text-sm font-bold font-mono text-white mt-0.5" id="reading-turbidity-${st.id}">
                                ${st.readings.turbidity} <span class="text-[10px] text-slate-400">NTU</span>
                            </div>
                            <span class="text-[10px] ${st.readings.turbidity <= 3.5 ? 'text-emerald-400' : 'text-rose-400'}">
                                ${st.readings.turbidity <= 3.5 ? 'Trong suốt' : 'Đục cao'}
                            </span>
                        </div>

                        <div class="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
                            <span class="text-[10px] text-slate-400 uppercase font-semibold">TDS Hòa Tan</span>
                            <div class="text-sm font-bold font-mono text-white mt-0.5" id="reading-tds-${st.id}">
                                ${st.readings.tds.toLocaleString()} <span class="text-[10px] text-slate-400">ppm</span>
                            </div>
                            <span class="text-[10px] text-slate-400">Giới hạn: 20k</span>
                        </div>

                        <div class="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
                            <span class="text-[10px] text-slate-400 uppercase font-semibold">Oxy DO & Nhiệt Độ</span>
                            <div class="text-sm font-bold font-mono text-white mt-0.5" id="reading-do-${st.id}">
                                ${st.readings.do} mg/L
                            </div>
                            <span class="text-[10px] text-slate-400" id="reading-temp-${st.id}">${st.readings.temp}°C</span>
                        </div>
                    </div>
                </div>

                <!-- Footer Card -->
                <div class="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                    <span class="flex items-center gap-1 text-[11px]" id="updated-${st.id}">
                        <i data-lucide="clock" class="w-3.5 h-3.5"></i>
                        ${st.updated}
                    </span>
                    <button class="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 station-inspect-btn" data-station-id="${st.id}">
                        <span>Kiểm Tra Mẫu Này</span>
                        <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                    </button>
                </div>
            </div>
        `;
    }

    initIcons() {
        if (window.lucide) {
            window.lucide.createIcons({ root: this.container });
        }
    }

    bindEvents() {
        const inspectBtns = this.container.querySelectorAll('.station-inspect-btn');
        inspectBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-station-id');
                const st = this.store.getState('stations').find(s => s.id === id);
                if (st) {
                    // Chuyển sang màn hình Dự đoán và nạp giá trị trạm
                    this.store.setState({ currentView: 'prediction' });
                    setTimeout(() => {
                        if (window.predictionViewComponent) {
                            window.predictionViewComponent.applyValues({
                                ph: st.readings.ph,
                                turbidity: st.readings.turbidity,
                                solids: st.readings.tds,
                                conductivity: Math.round(st.readings.tds * 0.025),
                                hardness: 180,
                                chloramines: 5.5,
                                sulfate: 260,
                                organic_carbon: 10.5,
                                trihalomethanes: 50
                            });
                            const locInput = document.getElementById('sample-location-input');
                            if (locInput) locInput.value = `${st.name} (Dữ liệu quan trắc IoT)`;
                        }
                    }, 100);
                }
            });
        });
    }

    updateTelemetry() {
        const stations = this.store.getState('stations') || [];
        stations.forEach(st => {
            const phEl = document.getElementById(`reading-ph-${st.id}`);
            const turbEl = document.getElementById(`reading-turbidity-${st.id}`);
            const tdsEl = document.getElementById(`reading-tds-${st.id}`);
            const doEl = document.getElementById(`reading-do-${st.id}`);
            const tempEl = document.getElementById(`reading-temp-${st.id}`);

            if (phEl) phEl.textContent = st.readings.ph;
            if (turbEl) turbEl.innerHTML = `${st.readings.turbidity} <span class="text-[10px] text-slate-400">NTU</span>`;
            if (tdsEl) tdsEl.innerHTML = `${st.readings.tds.toLocaleString()} <span class="text-[10px] text-slate-400">ppm</span>`;
            if (doEl) doEl.textContent = `${st.readings.do} mg/L`;
            if (tempEl) tempEl.textContent = `${st.readings.temp}°C`;
        });
    }
}

window.stationsViewComponent = new StationsViewComponent();
