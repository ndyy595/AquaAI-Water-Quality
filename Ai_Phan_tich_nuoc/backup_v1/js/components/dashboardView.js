/**
 * DASHBOARDVIEW.JS - Màn Hình Tổng Quan & Bảng Điều Khiển Trung Tâm
 * Hiển thị KPI, Biểu đồ biến thiên thời gian thực, Tóm tắt trạm quan trắc và Hoạt động gần đây
 */

class DashboardViewComponent {
    constructor() {
        this.store = window.appStore;
        this.container = document.getElementById('view-dashboard');
        this.chartInstance = null;
    }

    render() {
        if (!this.container) return;

        const stations = this.store.getState('stations') || [];
        const history = this.store.getState('history') || [];
        const alerts = this.store.getState('alerts') || [];

        // Tính toán thống kê
        const avgWqi = Math.round(stations.reduce((acc, s) => acc + s.wqi, 0) / (stations.length || 1));
        const safeCount = history.filter(h => h.isPotable).length;
        const safeRate = history.length > 0 ? Math.round((safeCount / history.length) * 100) : 85;
        const onlineStations = stations.filter(s => s.status === 'online').length;

        this.container.innerHTML = `
            <div class="space-y-6">
                <!-- Banner Chào mừng & Thống kê nhanh -->
                <div class="glass-card card-glow-cyan p-6">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="badge badge-cyan">Hệ Thống Trực Tuyến</span>
                                <span class="text-xs text-slate-400">Giám sát 24/7 theo tiêu chuẩn QCVN</span>
                            </div>
                            <h2 class="text-2xl font-bold text-white mt-1">Giám Sát & Dự Đoán Chất Lượng Nước Quốc Gia</h2>
                            <p class="text-slate-400 text-sm mt-0.5 max-w-2xl">
                                Sử dụng học máy kết hợp mạng lưới cảm biến IoT để phân tích 9 chỉ số sinh hóa cốt lõi, phát hiện sớm nguy cơ ô nhiễm nguồn nước.
                            </p>
                        </div>
                        <div class="flex items-center gap-3">
                            <button id="dash-predict-now-btn" class="btn btn-ai-predict text-sm py-2.5 px-5">
                                <i data-lucide="sparkles" class="w-4 h-4"></i>
                                <span>Phân Tích AI Ngay</span>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- 4 Thẻ KPI Thông Số Cốt Lõi -->
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <!-- KPI 1: WQI Trung Bình -->
                    <div class="glass-card interactive p-5">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Chỉ Số WQI TB</span>
                            <div class="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                                <i data-lucide="gauge" class="w-4 h-4"></i>
                            </div>
                        </div>
                        <div class="mt-3 flex items-baseline gap-2">
                            <span class="text-3xl font-extrabold text-emerald-400 font-mono" id="dash-kpi-wqi">${avgWqi}</span>
                            <span class="text-xs font-medium text-slate-400">/ 100</span>
                        </div>
                        <div class="mt-2 flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                            <i data-lucide="trending-up" class="w-3.5 h-3.5"></i>
                            <span>Chất lượng đạt chuẩn Tốt</span>
                        </div>
                    </div>

                    <!-- KPI 2: Tỷ Lệ An Toàn Uống Được -->
                    <div class="glass-card interactive p-5">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tỷ Lệ Mẫu An Toàn</span>
                            <div class="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                                <i data-lucide="shield-check" class="w-4 h-4"></i>
                            </div>
                        </div>
                        <div class="mt-3 flex items-baseline gap-2">
                            <span class="text-3xl font-extrabold text-cyan-400 font-mono">${safeRate}%</span>
                            <span class="text-xs text-slate-400 font-medium">(${safeCount}/${history.length} mẫu)</span>
                        </div>
                        <div class="mt-2 flex items-center gap-1.5 text-xs text-cyan-400 font-medium">
                            <i data-lucide="check-circle" class="w-3.5 h-3.5"></i>
                            <span>Dựa trên các đợt kiểm tra</span>
                        </div>
                    </div>

                    <!-- KPI 3: Trạm Quan Trắc Đang Hoạt Động -->
                    <div class="glass-card interactive p-5">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Trạm IoT Trực Tuyến</span>
                            <div class="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
                                <i data-lucide="radio" class="w-4 h-4"></i>
                            </div>
                        </div>
                        <div class="mt-3 flex items-baseline gap-2">
                            <span class="text-3xl font-extrabold text-white font-mono" id="dash-kpi-stations">${onlineStations}/${stations.length}</span>
                            <span class="text-xs text-emerald-400 font-medium">100% Khả Dụng</span>
                        </div>
                        <div class="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                            <span class="status-dot active"></span>
                            <span>Độ trễ truyền tín hiệu: 42ms</span>
                        </div>
                    </div>

                    <!-- KPI 4: Sự Cố & Cảnh Báo -->
                    <div class="glass-card interactive p-5">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Cảnh Báo Hiện Hữu</span>
                            <div class="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                                <i data-lucide="alert-triangle" class="w-4 h-4"></i>
                            </div>
                        </div>
                        <div class="mt-3 flex items-baseline gap-2">
                            <span class="text-3xl font-extrabold text-amber-400 font-mono" id="dash-kpi-alerts">${alerts.length}</span>
                            <span class="text-xs text-slate-400 font-medium">Sự cố</span>
                        </div>
                        <div class="mt-2 flex items-center gap-1.5 text-xs text-amber-400 cursor-pointer hover:underline" id="dash-view-alerts-btn">
                            <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
                            <span>Xem chi tiết danh sách</span>
                        </div>
                    </div>
                </div>

                <!-- Hàng Giữa: Biểu Đồ Thời Gian Thực & Thang Đo Chất Lượng -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <!-- Biểu đồ biến thiên WQI và Độ đục liên tục -->
                    <div class="lg:col-span-8 glass-card p-6">
                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                            <div>
                                <h3 class="text-base font-bold text-white flex items-center gap-2">
                                    <i data-lucide="activity" class="w-4 h-4 text-cyan-400"></i>
                                    Biến Thiên Chất Lượng Nước Thời Gian Thực
                                </h3>
                                <p class="text-xs text-slate-400 mt-0.5">Xu hướng chỉ số WQI và Độ đục (Turbidity) theo từng chu kỳ quan trắc</p>
                            </div>
                            <div class="flex items-center gap-2">
                                <span class="text-xs text-slate-400 flex items-center gap-1">
                                    <span class="w-2.5 h-2.5 rounded-full bg-cyan-400"></span> WQI Score
                                </span>
                                <span class="text-xs text-slate-400 flex items-center gap-1 ml-2">
                                    <span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span> Độ Đục (NTU x10)
                                </span>
                            </div>
                        </div>
                        <div class="h-[280px] w-full">
                            <canvas id="dashboardTrendChart"></canvas>
                        </div>
                    </div>

                    <!-- Thang đo phân loại WQI & Tiêu chuẩn Nước Uống -->
                    <div class="lg:col-span-4 glass-card p-6 flex flex-col justify-between">
                        <div>
                            <h3 class="text-base font-bold text-white flex items-center gap-2 mb-1">
                                <i data-lucide="sliders" class="w-4 h-4 text-blue-400"></i>
                                Thang Đánh Giá Chuẩn WQI
                            </h3>
                            <p class="text-xs text-slate-400 mb-4">Quy chuẩn kỹ thuật môi trường Việt Nam</p>

                            <div class="space-y-2.5">
                                <div class="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
                                    <div class="flex items-center gap-2">
                                        <span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                                        <span class="text-xs font-semibold text-emerald-300">Rất Tốt (Sạch lý tưởng)</span>
                                    </div>
                                    <span class="text-xs font-mono font-bold text-emerald-400">90 - 100</span>
                                </div>

                                <div class="p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-between">
                                    <div class="flex items-center gap-2">
                                        <span class="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
                                        <span class="text-xs font-semibold text-cyan-300">Tốt (Đạt chuẩn sinh hoạt)</span>
                                    </div>
                                    <span class="text-xs font-mono font-bold text-cyan-400">70 - 89</span>
                                </div>

                                <div class="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
                                    <div class="flex items-center gap-2">
                                        <span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                                        <span class="text-xs font-semibold text-amber-300">Trung bình (Cần lọc xử lý)</span>
                                    </div>
                                    <span class="text-xs font-mono font-bold text-amber-400">50 - 69</span>
                                </div>

                                <div class="p-2.5 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-between">
                                    <div class="flex items-center gap-2">
                                        <span class="w-2.5 h-2.5 rounded-full bg-orange-400"></span>
                                        <span class="text-xs font-semibold text-orange-300">Kém (Ô nhiễm nhẹ)</span>
                                    </div>
                                    <span class="text-xs font-mono font-bold text-orange-400">25 - 49</span>
                                </div>

                                <div class="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-between">
                                    <div class="flex items-center gap-2">
                                        <span class="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
                                        <span class="text-xs font-semibold text-rose-300">Rất Ô Nhiễm (Nguy hại)</span>
                                    </div>
                                    <span class="text-xs font-mono font-bold text-rose-400">0 - 24</span>
                                </div>
                            </div>
                        </div>

                        <div class="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
                            <span>Mô hình phân loại:</span>
                            <span class="font-mono text-cyan-400 font-semibold">XGBoost + Random Forest</span>
                        </div>
                    </div>
                </div>

                <!-- Hàng Dưới: Lưới Trạm Quan Trắc & Bảng Kết Quả Gần Nhất -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <!-- Trạm Quan Trắc Trực Tuyến Tóm Tắt -->
                    <div class="lg:col-span-6 glass-card p-6">
                        <div class="flex items-center justify-between mb-4">
                            <h3 class="text-base font-bold text-white flex items-center gap-2">
                                <i data-lucide="radio" class="w-4 h-4 text-emerald-400"></i>
                                Trạm Quan Trắc Trọng Điểm
                            </h3>
                            <button id="dash-view-all-stations-btn" class="text-xs text-cyan-400 hover:underline flex items-center gap-1">
                                <span>Xem tất cả</span>
                                <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>
                        <div class="space-y-3" id="dash-stations-list">
                            ${stations.slice(0, 4).map(st => `
                                <div class="p-3 rounded-xl bg-slate-900/50 border border-slate-800/80 flex items-center justify-between">
                                    <div>
                                        <div class="flex items-center gap-2">
                                            <span class="status-dot ${st.status === 'online' ? 'active' : 'warning'}"></span>
                                            <span class="text-sm font-semibold text-slate-200">${st.name}</span>
                                        </div>
                                        <div class="flex items-center gap-3 text-xs text-slate-400 mt-1">
                                            <span>pH: <b class="text-slate-200">${st.readings.ph}</b></span>
                                            <span>Độ đục: <b class="text-slate-200">${st.readings.turbidity} NTU</b></span>
                                            <span>TDS: <b class="text-slate-200">${st.readings.tds.toLocaleString()}</b></span>
                                        </div>
                                    </div>
                                    <div class="text-right">
                                        <div class="text-lg font-bold font-mono ${st.wqi >= 80 ? 'text-emerald-400' : st.wqi >= 60 ? 'text-cyan-400' : 'text-amber-400'}">
                                            ${st.wqi}
                                        </div>
                                        <span class="text-[10px] text-slate-400 uppercase">WQI</span>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <!-- Các Lần Dự Đoán Gần Đây -->
                    <div class="lg:col-span-6 glass-card p-6">
                        <div class="flex items-center justify-between mb-4">
                            <h3 class="text-base font-bold text-white flex items-center gap-2">
                                <i data-lucide="history" class="w-4 h-4 text-cyan-400"></i>
                                Lịch Sử Đánh Giá Gần Đây
                            </h3>
                            <button id="dash-view-history-btn" class="text-xs text-cyan-400 hover:underline flex items-center gap-1">
                                <span>Xem toàn bộ</span>
                                <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>
                        <div class="space-y-2.5">
                            ${history.slice(0, 4).map(item => `
                                <div class="p-3 rounded-xl bg-slate-900/50 border border-slate-800/80 flex items-center justify-between hover:border-slate-700 transition cursor-pointer dash-history-item" data-id="${item.id}">
                                    <div class="flex items-center gap-3">
                                        <div class="w-9 h-9 rounded-lg flex items-center justify-center ${
                                            item.isPotable ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                                        }">
                                            <i data-lucide="${item.isPotable ? 'check-circle' : 'alert-octagon'}" class="w-5 h-5"></i>
                                        </div>
                                        <div>
                                            <div class="text-sm font-semibold text-slate-200 truncate max-w-[180px] sm:max-w-[240px]">
                                                ${item.locationName || 'Mẫu trực tiếp'}
                                            </div>
                                            <div class="text-xs text-slate-400 font-mono">
                                                ${item.id} • ${item.formattedTime}
                                            </div>
                                        </div>
                                    </div>
                                    <div class="text-right">
                                        <span class="badge ${item.isPotable ? 'badge-potable' : 'badge-non-potable'}">
                                            ${item.isPotable ? 'An Toàn' : 'Nguy Hại'}
                                        </span>
                                        <div class="text-xs text-slate-400 font-mono mt-1">
                                            WQI: <b class="text-white">${item.wqi}</b>
                                        </div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.initIcons();
        this.bindEvents();
        this.renderTrendChart();
    }

    initIcons() {
        if (window.lucide) {
            window.lucide.createIcons({ root: this.container });
        }
    }

    bindEvents() {
        // Predict Now Button
        const predBtn = document.getElementById('dash-predict-now-btn');
        if (predBtn) {
            predBtn.addEventListener('click', () => {
                this.store.setState({ currentView: 'prediction' });
            });
        }

        // View All Stations
        const stationsBtn = document.getElementById('dash-view-all-stations-btn');
        if (stationsBtn) {
            stationsBtn.addEventListener('click', () => {
                this.store.setState({ currentView: 'stations' });
            });
        }

        // View History
        const historyBtn = document.getElementById('dash-view-history-btn');
        if (historyBtn) {
            historyBtn.addEventListener('click', () => {
                this.store.setState({ currentView: 'history' });
            });
        }

        // View Alerts Modal
        const viewAlerts = document.getElementById('dash-view-alerts-btn');
        if (viewAlerts) {
            viewAlerts.addEventListener('click', () => {
                if (window.alertsModal) window.alertsModal.open();
            });
        }

        // Click on recent history item to open details
        const historyItems = this.container.querySelectorAll('.dash-history-item');
        historyItems.forEach(el => {
            el.addEventListener('click', () => {
                const id = el.getAttribute('data-id');
                const history = this.store.getState('history');
                const record = history.find(h => h.id === id);
                if (record && window.resultModal) {
                    window.resultModal.openWithRecord(record);
                }
            });
        });
    }

    renderTrendChart() {
        const ctx = document.getElementById('dashboardTrendChart');
        if (!ctx) return;

        // Giả lập chuỗi thời gian 8 điểm dữ liệu gần nhất
        const labels = ['19:15', '19:20', '19:25', '19:30', '19:35', '19:40', '19:45', '19:50'];
        const wqiData = [74, 76, 75, 78, 80, 77, 82, 85];
        const turbidityData = [3.4, 3.1, 3.2, 2.8, 2.4, 2.7, 2.1, 1.8].map(v => v * 10);

        if (this.chartInstance) {
            this.chartInstance.destroy();
        }

        this.chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'WQI Điểm Số',
                        data: wqiData,
                        borderColor: '#06b6d4',
                        backgroundColor: 'rgba(6, 182, 212, 0.1)',
                        borderWidth: 2.5,
                        tension: 0.4,
                        fill: true,
                        pointBackgroundColor: '#06b6d4',
                        pointBorderColor: '#fff',
                        pointRadius: 4,
                        pointHoverRadius: 6
                    },
                    {
                        label: 'Độ Đục (x10)',
                        data: turbidityData,
                        borderColor: '#f59e0b',
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        borderDash: [5, 5],
                        tension: 0.4,
                        pointBackgroundColor: '#f59e0b',
                        pointRadius: 3
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 42, 0.95)',
                        borderColor: 'rgba(255, 255, 255, 0.1)',
                        borderWidth: 1,
                        padding: 10,
                        titleColor: '#fff',
                        bodyColor: '#cbd5e1'
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.04)' },
                        ticks: { color: '#64748b', font: { family: 'Plus Jakarta Sans', size: 11 } }
                    },
                    y: {
                        min: 0,
                        max: 100,
                        grid: { color: 'rgba(255, 255, 255, 0.04)' },
                        ticks: { color: '#64748b', font: { family: 'Plus Jakarta Sans', size: 11 } }
                    }
                }
            }
        });
    }

    updateTelemetry() {
        const stations = this.store.getState('stations') || [];
        const avgWqi = Math.round(stations.reduce((acc, s) => acc + s.wqi, 0) / (stations.length || 1));
        
        const wqiEl = document.getElementById('dash-kpi-wqi');
        if (wqiEl) wqiEl.textContent = avgWqi;

        const stationsContainer = document.getElementById('dash-stations-list');
        if (stationsContainer) {
            stationsContainer.innerHTML = stations.slice(0, 4).map(st => `
                <div class="p-3 rounded-xl bg-slate-900/50 border border-slate-800/80 flex items-center justify-between">
                    <div>
                        <div class="flex items-center gap-2">
                            <span class="status-dot ${st.status === 'online' ? 'active' : 'warning'}"></span>
                            <span class="text-sm font-semibold text-slate-200">${st.name}</span>
                        </div>
                        <div class="flex items-center gap-3 text-xs text-slate-400 mt-1">
                            <span>pH: <b class="text-slate-200">${st.readings.ph}</b></span>
                            <span>Độ đục: <b class="text-slate-200">${st.readings.turbidity} NTU</b></span>
                            <span>TDS: <b class="text-slate-200">${st.readings.tds.toLocaleString()}</b></span>
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="text-lg font-bold font-mono ${st.wqi >= 80 ? 'text-emerald-400' : st.wqi >= 60 ? 'text-cyan-400' : 'text-amber-400'}">
                            ${st.wqi}
                        </div>
                        <span class="text-[10px] text-slate-400 uppercase">WQI</span>
                    </div>
                </div>
            `).join('');
        }
    }
}

window.dashboardViewComponent = new DashboardViewComponent();
