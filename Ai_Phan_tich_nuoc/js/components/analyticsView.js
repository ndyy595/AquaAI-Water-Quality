/**
 * ANALYTICSVIEW.JS - Màn Hình Phân Tích Chuyên Sâu & Xu Hướng Chất Lượng Nước
 * Biểu đồ phân bổ tỷ lệ an toàn, biểu đồ tương quan đa biến và tầm quan trọng đặc trưng (Feature Importance)
 */

class AnalyticsViewComponent {
    constructor() {
        this.store = window.appStore;
        this.container = document.getElementById('view-analytics');
        this.chartInstances = [];
    }

    render() {
        if (!this.container) return;

        this.container.innerHTML = `
            <div class="space-y-6">
                <!-- Header -->
                <div class="glass-card card-glow-cyan p-6">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="badge badge-cyan">Khoa Học Dữ Liệu & Thống Kê</span>
                                <span class="text-xs text-slate-400">Descriptive & Predictive Analytics</span>
                            </div>
                            <h2 class="text-2xl font-bold text-white mt-1">Phân Tích Đa Chiều & Tương Quan Thông Số Nước</h2>
                            <p class="text-slate-400 text-sm mt-0.5">
                                Trực quan hóa các mối tương quan hóa lý, tỷ trọng các nhóm chất lượng nước và độ nhạy cảm của các đặc trưng trong mô hình AI.
                            </p>
                        </div>
                    </div>
                </div>

                <!-- 2 Big Charts Grid -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <!-- Left: Phân Bố Tỷ Trọng Chất Lượng Nước (Doughnut) -->
                    <div class="lg:col-span-5 glass-card p-6 flex flex-col justify-between">
                        <div>
                            <h3 class="text-base font-bold text-white flex items-center gap-2 mb-1">
                                <i data-lucide="pie-chart" class="w-4 h-4 text-cyan-400"></i>
                                Phân Phối Tỷ Trọng Theo Phân Loại WQI
                            </h3>
                            <p class="text-xs text-slate-400 mb-4">Tỷ lệ các mẫu đạt từng cấp độ theo quy chuẩn</p>
                            <div class="h-[260px] relative">
                                <canvas id="analyticsDoughnutChart"></canvas>
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-slate-800 text-xs">
                            <div class="p-2 rounded bg-slate-900/60 border border-slate-800">
                                <span class="text-slate-400">Đạt Tiêu Chuẩn Uống:</span>
                                <div class="text-sm font-bold text-emerald-400 font-mono mt-0.5">78.5%</div>
                            </div>
                            <div class="p-2 rounded bg-slate-900/60 border border-slate-800">
                                <span class="text-slate-400">Cần Xử Lý Trước Uống:</span>
                                <div class="text-sm font-bold text-amber-400 font-mono mt-0.5">21.5%</div>
                            </div>
                        </div>
                    </div>

                    <!-- Right: Tầm Quan Trọng Của 9 Đặc Trưng (Feature Importance Bar Chart) -->
                    <div class="lg:col-span-7 glass-card p-6">
                        <div class="flex items-center justify-between mb-4">
                            <div>
                                <h3 class="text-base font-bold text-white flex items-center gap-2">
                                    <i data-lucide="bar-chart-2" class="w-4 h-4 text-emerald-400"></i>
                                    Trọng Số Đóng Góp Của Các Chỉ Số (Feature Importance)
                                </h3>
                                <p class="text-xs text-slate-400 mt-0.5">Mức độ ảnh hưởng của từng thông số đến quyết định của mô hình AI</p>
                            </div>
                        </div>
                        <div class="h-[280px]">
                            <canvas id="analyticsFeatureBarChart"></canvas>
                        </div>
                    </div>
                </div>

                <!-- Monthly Trend History Comparison -->
                <div class="glass-card p-6">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                        <div>
                            <h3 class="text-base font-bold text-white flex items-center gap-2">
                                <i data-lucide="trending-up" class="w-4 h-4 text-blue-400"></i>
                                Diễn Biến Chất Lượng Nước Trung Bình 6 Tháng Gần Nhất
                            </h3>
                            <p class="text-xs text-slate-400 mt-0.5">So sánh chỉ số WQI trung bình giữa mùa khô và mùa mưa</p>
                        </div>
                    </div>
                    <div class="h-[260px]">
                        <canvas id="analyticsMonthlyChart"></canvas>
                    </div>
                </div>
            </div>
        `;

        this.initIcons();
        setTimeout(() => this.renderCharts(), 100);
    }

    initIcons() {
        if (window.lucide) {
            window.lucide.createIcons({ root: this.container });
        }
    }

    renderCharts() {
        // Clear previous charts
        this.chartInstances.forEach(c => c.destroy());
        this.chartInstances = [];

        // 1. Doughnut Chart
        const ctxDoughnut = document.getElementById('analyticsDoughnutChart');
        if (ctxDoughnut) {
            const chart1 = new Chart(ctxDoughnut, {
                type: 'doughnut',
                data: {
                    labels: ['Rất Tốt', 'Tốt', 'Trung Bình', 'Kém', 'Ô Nhiễm'],
                    datasets: [{
                        data: [42, 36, 12, 7, 3],
                        backgroundColor: ['#10b981', '#06b6d4', '#f59e0b', '#f97316', '#f43f5e'],
                        borderWidth: 0,
                        hoverOffset: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: '#94a3b8', font: { family: 'Plus Jakarta Sans', size: 11 }, padding: 14 }
                        }
                    },
                    cutout: '68%'
                }
            });
            this.chartInstances.push(chart1);
        }

        // 2. Feature Importance Bar Chart
        const ctxBar = document.getElementById('analyticsFeatureBarChart');
        if (ctxBar) {
            const chart2 = new Chart(ctxBar, {
                type: 'bar',
                data: {
                    labels: ['Độ pH', 'Độ Đục', 'Carbon TOC', 'Chloramines', 'TDS', 'Sulfate', 'Độ Cứng', 'THMs', 'Độ Dẫn'],
                    datasets: [{
                        label: 'Độ quan trọng (%)',
                        data: [19.2, 16.5, 14.8, 12.3, 11.2, 9.4, 7.8, 5.2, 3.6],
                        backgroundColor: 'rgba(6, 182, 212, 0.7)',
                        hoverBackgroundColor: '#06b6d4',
                        borderRadius: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        x: {
                            grid: { display: false },
                            ticks: { color: '#64748b', font: { family: 'Plus Jakarta Sans', size: 10 } }
                        },
                        y: {
                            grid: { color: 'rgba(255, 255, 255, 0.04)' },
                            ticks: { color: '#64748b', font: { family: 'Plus Jakarta Sans', size: 11 } }
                        }
                    }
                }
            });
            this.chartInstances.push(chart2);
        }

        // 3. Monthly Bar Chart
        const ctxMonthly = document.getElementById('analyticsMonthlyChart');
        if (ctxMonthly) {
            const chart3 = new Chart(ctxMonthly, {
                type: 'line',
                data: {
                    labels: ['Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11 (Hiện tại)'],
                    datasets: [
                        {
                            label: 'WQI Lưu Vực Phía Bắc',
                            data: [79, 74, 70, 75, 82, 86],
                            borderColor: '#06b6d4',
                            tension: 0.3,
                            borderWidth: 2,
                            fill: false
                        },
                        {
                            label: 'WQI Lưu Vực Phía Nam',
                            data: [72, 68, 65, 71, 78, 81],
                            borderColor: '#10b981',
                            tension: 0.3,
                            borderWidth: 2,
                            fill: false
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            labels: { color: '#94a3b8', font: { family: 'Plus Jakarta Sans', size: 11 } }
                        }
                    },
                    scales: {
                        x: {
                            grid: { color: 'rgba(255, 255, 255, 0.04)' },
                            ticks: { color: '#64748b', font: { family: 'Plus Jakarta Sans', size: 11 } }
                        },
                        y: {
                            min: 50,
                            max: 100,
                            grid: { color: 'rgba(255, 255, 255, 0.04)' },
                            ticks: { color: '#64748b', font: { family: 'Plus Jakarta Sans', size: 11 } }
                        }
                    }
                }
            });
            this.chartInstances.push(chart3);
        }
    }
}

window.analyticsViewComponent = new AnalyticsViewComponent();
