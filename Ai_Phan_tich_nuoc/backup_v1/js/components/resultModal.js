/**
 * RESULTMODAL.JS - Cửa Sổ Hiển Thị Chi Tiết Kết Quả Dự Đoán AI
 * Radar Chart đa thông số, Bảng phân tích SHAP đóng góp đặc trưng, Khuyến nghị công nghệ xử lý
 */

class ResultModalComponent {
    constructor() {
        this.container = document.getElementById('result-modal-container');
        this.radarChartInstance = null;
        this.currentRecord = null;
    }

    openWithRecord(record) {
        this.currentRecord = record;
        this.render();

        const modal = document.getElementById('result-modal-overlay');
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        // Bắn pháo hoa ăn mừng nếu mẫu đạt chuẩn an toàn
        if (record.isPotable && window.confetti) {
            window.confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 }
            });
        }

        setTimeout(() => this.renderRadarChart(record), 100);
    }

    close() {
        const modal = document.getElementById('result-modal-overlay');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
        if (this.radarChartInstance) {
            this.radarChartInstance.destroy();
            this.radarChartInstance = null;
        }
    }

    render() {
        if (!this.container || !this.currentRecord) return;
        const r = this.currentRecord;

        this.container.innerHTML = `
            <div id="result-modal-overlay" class="modal-overlay">
                <div class="modal-content">
                    <!-- Modal Header -->
                    <div class="p-6 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900/95 backdrop-blur-md z-10">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-xl flex items-center justify-center ${
                                r.isPotable ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            }">
                                <i data-lucide="${r.isPotable ? 'shield-check' : 'alert-triangle'}" class="w-6 h-6"></i>
                            </div>
                            <div>
                                <h3 class="text-lg font-bold text-white">Phiếu Đánh Giá Chất Lượng Nước AI</h3>
                                <div class="text-xs text-slate-400 font-mono">
                                    ID: <span class="text-cyan-400">${r.id}</span> • ${r.formattedTime}
                                </div>
                            </div>
                        </div>

                        <button id="modal-close-btn" class="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">
                            <i data-lucide="x" class="w-5 h-5"></i>
                        </button>
                    </div>

                    <!-- Modal Body Content -->
                    <div class="p-6 space-y-6">
                        <!-- Big Verdict Banner -->
                        <div class="p-5 rounded-2xl border ${
                            r.isPotable 
                                ? 'bg-emerald-950/30 border-emerald-500/40 shadow-lg shadow-emerald-500/10' 
                                : 'bg-rose-950/30 border-rose-500/40 shadow-lg shadow-rose-500/10'
                        }">
                            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>
                                    <div class="flex items-center gap-2">
                                        <span class="badge ${r.isPotable ? 'badge-potable' : 'badge-non-potable'}">
                                            ${r.isPotable ? 'Uống Được Trực Tiếp' : 'Không Đạt Tiêu Chuẩn Uống'}
                                        </span>
                                        <span class="text-xs text-slate-400 font-mono">Độ tin cậy mô hình: <b>${r.confidence}%</b></span>
                                    </div>
                                    <h2 class="text-xl font-extrabold mt-2 ${r.isPotable ? 'text-emerald-400' : 'text-rose-400'}">
                                        ${r.verdictTitle}
                                    </h2>
                                    <p class="text-xs text-slate-300 mt-1">${r.verdictSubtitle}</p>
                                </div>
                                <div class="text-right sm:border-l sm:border-slate-800 sm:pl-6">
                                    <div class="text-3xl font-extrabold font-mono ${r.isPotable ? 'text-emerald-400' : 'text-rose-400'}">
                                        ${r.wqi} <span class="text-xs text-slate-400">/100</span>
                                    </div>
                                    <div class="text-xs font-semibold text-slate-300 mt-0.5">${r.wqiCategory}</div>
                                </div>
                            </div>
                        </div>

                        <!-- Grid: Radar Chart & Parameters Breakdown -->
                        <div class="grid grid-cols-1 md:grid-cols-12 gap-6">
                            <!-- Left: Radar Chart (5 Cols) -->
                            <div class="md:col-span-5 p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 flex flex-col items-center">
                                <h4 class="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 self-start flex items-center gap-1.5">
                                    <i data-lucide="radar" class="w-4 h-4 text-cyan-400"></i>
                                    Biểu Đồ Radar Đối Soát Chuẩn QCVN
                                </h4>
                                <div class="w-full h-[260px] relative">
                                    <canvas id="resultRadarChart"></canvas>
                                </div>
                                <p class="text-[10px] text-slate-400 text-center mt-2">
                                    Vùng xanh: Mẫu thực tế • Vùng chấm đứt: Chuẩn an toàn QCVN
                                </p>
                            </div>

                            <!-- Right: Parameter Matrix Table (7 Cols) -->
                            <div class="md:col-span-7 p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 overflow-x-auto">
                                <h4 class="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                                    <i data-lucide="table" class="w-4 h-4 text-cyan-400"></i>
                                    Chi Tiết Giá Trị 9 Thông Số Quan Trắc
                                </h4>
                                <table class="w-full text-xs">
                                    <thead>
                                        <tr class="text-slate-400 border-b border-slate-800">
                                            <th class="py-1.5 text-left font-semibold">Chỉ Số</th>
                                            <th class="py-1.5 text-right font-semibold">Đo Được</th>
                                            <th class="py-1.5 text-right font-semibold">Ngưỡng Chuẩn</th>
                                            <th class="py-1.5 text-right font-semibold">Đánh Giá</th>
                                        </tr>
                                    </thead>
                                    <tbody class="divide-y divide-slate-800/60 font-mono">
                                        ${(r.featureAnalysis?.items || []).map(item => `
                                            <tr>
                                                <td class="py-2 text-slate-300 font-sans font-medium">${item.name}</td>
                                                <td class="py-2 text-right font-bold ${
                                                    item.status === 'safe' ? 'text-emerald-400' : 'text-rose-400'
                                                }">
                                                    ${item.value} <span class="text-[10px] text-slate-500">${item.unit}</span>
                                                </td>
                                                <td class="py-2 text-right text-slate-400 text-[11px]">
                                                    ${item.safeMin} - ${item.safeMax}
                                                </td>
                                                <td class="py-2 text-right font-sans">
                                                    <span class="text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                                        item.status === 'safe' 
                                                            ? 'bg-emerald-500/10 text-emerald-400' 
                                                            : 'bg-rose-500/10 text-rose-400'
                                                    }">
                                                        ${item.status === 'safe' ? 'Đạt' : 'Vượt'}
                                                    </span>
                                                </td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <!-- Recommendations Section -->
                        <div class="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80">
                            <h4 class="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                                <i data-lucide="lightbulb" class="w-4 h-4 text-amber-400"></i>
                                Khuyến Nghị Kỹ Thuật & Giải Pháp Xử Lý Nước Cấp:
                            </h4>
                            <div class="space-y-2.5">
                                ${(r.recommendations || []).map(rec => `
                                    <div class="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-start gap-3">
                                        <div class="mt-0.5 w-6 h-6 rounded-md flex-shrink-0 flex items-center justify-center ${
                                            rec.type === 'optimal' ? 'bg-emerald-500/10 text-emerald-400' :
                                            rec.type === 'danger' ? 'bg-rose-500/10 text-rose-400' : 'bg-amber-500/10 text-amber-400'
                                        }">
                                            <i data-lucide="${rec.type === 'optimal' ? 'check' : 'wrench'}" class="w-3.5 h-3.5"></i>
                                        </div>
                                        <div>
                                            <div class="text-xs font-bold text-slate-200">${rec.title}</div>
                                            <div class="text-xs text-slate-400 mt-0.5">${rec.desc}</div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>

                    <!-- Modal Footer Actions -->
                    <div class="p-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-900/90">
                        <div class="text-xs text-slate-400">
                            Mẫu: <b class="text-slate-200">${r.locationName || 'Trực tiếp'}</b>
                        </div>
                        <div class="flex items-center gap-2">
                            <button id="modal-export-json-btn" class="btn btn-secondary text-xs py-2 px-3">
                                <i data-lucide="download" class="w-3.5 h-3.5"></i>
                                <span>Tải File JSON</span>
                            </button>
                            <button id="modal-print-btn" class="btn btn-primary text-xs py-2 px-3">
                                <i data-lucide="printer" class="w-3.5 h-3.5"></i>
                                <span>In Phiếu Kết Quả</span>
                            </button>
                            <button id="modal-close-bottom-btn" class="btn btn-secondary text-xs py-2 px-3">
                                <span>Đóng</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.initIcons();
        this.bindEvents();
    }

    initIcons() {
        if (window.lucide) {
            window.lucide.createIcons({ root: this.container });
        }
    }

    bindEvents() {
        const closeBtn = document.getElementById('modal-close-btn');
        if (closeBtn) closeBtn.addEventListener('click', () => this.close());

        const closeBottomBtn = document.getElementById('modal-close-bottom-btn');
        if (closeBottomBtn) closeBottomBtn.addEventListener('click', () => this.close());

        const printBtn = document.getElementById('modal-print-btn');
        if (printBtn) {
            printBtn.addEventListener('click', () => {
                window.print();
            });
        }

        const jsonBtn = document.getElementById('modal-export-json-btn');
        if (jsonBtn && this.currentRecord) {
            jsonBtn.addEventListener('click', () => {
                window.reportService.exportToJSON(this.currentRecord);
            });
        }

        // Close when clicking backdrop
        const overlay = document.getElementById('result-modal-overlay');
        if (overlay) {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) this.close();
            });
        }
    }

    renderRadarChart(record) {
        const ctx = document.getElementById('resultRadarChart');
        if (!ctx) return;

        const config = window.WATER_CONFIG;
        const labels = config.parameters.map(p => p.name.split(' ')[0]);

        // Chuẩn hóa thang điểm 0 - 100 cho biểu đồ Radar
        const sampleValues = config.parameters.map(p => {
            const v = record.inputs[p.id] !== undefined ? record.inputs[p.id] : p.defaultVal;
            // Map giá trị về tỷ lệ % so với max
            return Math.min(100, Math.round(((v - p.min) / (p.max - p.min || 1)) * 100));
        });

        // Vùng ngưỡng an toàn tiêu chuẩn
        const safeEnvelope = config.parameters.map(p => {
            return Math.min(100, Math.round(((p.safeMax - p.min) / (p.max - p.min || 1)) * 100));
        });

        if (this.radarChartInstance) {
            this.radarChartInstance.destroy();
        }

        this.radarChartInstance = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Mẫu Hiện Tại',
                        data: sampleValues,
                        backgroundColor: record.isPotable ? 'rgba(16, 185, 129, 0.25)' : 'rgba(244, 63, 94, 0.25)',
                        borderColor: record.isPotable ? '#10b981' : '#f43f5e',
                        borderWidth: 2,
                        pointBackgroundColor: record.isPotable ? '#10b981' : '#f43f5e'
                    },
                    {
                        label: 'Ngưỡng Chuẩn QCVN',
                        data: safeEnvelope,
                        borderColor: 'rgba(6, 182, 212, 0.7)',
                        borderWidth: 1.5,
                        borderDash: [4, 4],
                        fill: false,
                        pointRadius: 2,
                        pointBackgroundColor: '#06b6d4'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    r: {
                        angleLines: { color: 'rgba(255, 255, 255, 0.08)' },
                        grid: { color: 'rgba(255, 255, 255, 0.08)' },
                        pointLabels: { color: '#94a3b8', font: { size: 10, family: 'Plus Jakarta Sans' } },
                        ticks: { display: false, max: 100, min: 0 }
                    }
                }
            }
        });
    }
}

window.resultModal = new ResultModalComponent();
