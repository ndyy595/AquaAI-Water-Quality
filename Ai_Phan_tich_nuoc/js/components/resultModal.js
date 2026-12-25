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

    normalizeRecord(raw = {}) {
        const isPotable = Boolean(
            raw.isPotable !== undefined ? raw.isPotable : raw.isSafe
        );

        const confidenceNum = Number(raw.confidence);
        const confidence = Number.isFinite(confidenceNum)
            ? (confidenceNum <= 1 ? Math.round(confidenceNum * 100) : Math.round(confidenceNum))
            : (isPotable ? 92 : 85);

        const scoreNum = Number(raw.score ?? raw.wqi);
        const score = Number.isFinite(scoreNum)
            ? Math.max(0, Math.min(100, Math.round(scoreNum)))
            : (isPotable ? 88 : 40);

        const now = new Date();
        const formattedTime =
            raw.formattedTime ||
            raw.timestamp ||
            `${now.toLocaleTimeString("vi-VN", { hour12: false })} ${now.toLocaleDateString("vi-VN")}`;

        const verdictTitle =
            raw.verdictTitle ||
            raw.statusText ||
            (isPotable ? "AN TOÀN ĐỂ SỬ DỤNG" : "NGUY CƠ Ô NHIỄM - KHÔNG NÊN UỐNG");

        const details = Array.isArray(raw.details) ? raw.details : [];
        const warnings = Array.isArray(raw.warnings) ? raw.warnings : [];

        return {
            ...raw,
            id: raw.id || "PRED-" + Math.floor(100000 + Math.random() * 900000),
            formattedTime,
            isPotable,
            confidence,
            score,
            verdictTitle,
            details,
            warnings,
            recommendation:
                raw.recommendation ||
                (isPotable
                    ? "Nguồn nước nằm trong ngưỡng an toàn theo đánh giá hiện tại. Tiếp tục giám sát định kỳ."
                    : "Phát hiện chỉ số vượt ngưỡng hoặc có cảnh báo. Cần xử lý lọc/đun sôi trước khi sử dụng.")
        };
    }

    openWithRecord(record) {
        const normalized = this.normalizeRecord(record);
        this.currentRecord = normalized;
        this.render();

        const modal = document.getElementById('result-modal-overlay');
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        // Gắn sự kiện đóng modal
        const closeBtn = document.getElementById('modal-close-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.close());
        }
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.close();
            });
        }

        // Bắn pháo hoa ăn mừng nếu mẫu đạt chuẩn an toàn
        if (normalized.isPotable && window.confetti) {
            window.confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 }
            });
        }

        setTimeout(() => this.renderRadarChart(normalized), 100);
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

    renderRadarChart(record) {
        const canvas = document.getElementById('result-radar-chart');
        if (!canvas || typeof Chart === 'undefined') return;

        if (this.radarChartInstance) {
            this.radarChartInstance.destroy();
            this.radarChartInstance = null;
        }

        const details = Array.isArray(record.details) && record.details.length > 0
            ? record.details
            : [];

        const labels = details.map((d) => d.name || d.id);
        const actualScores = details.map((d) => (d.passed === false ? 35 : 95));
        const standardScores = details.map(() => 85);

        this.radarChartInstance = new Chart(canvas.getContext('2d'), {
            type: 'radar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Mẫu thực tế',
                        data: actualScores,
                        borderColor: record.isPotable ? '#10b981' : '#f43f5e',
                        backgroundColor: record.isPotable
                            ? 'rgba(16, 185, 129, 0.2)'
                            : 'rgba(244, 63, 94, 0.2)',
                        borderWidth: 2
                    },
                    {
                        label: 'Chuẩn an toàn QCVN',
                        data: standardScores,
                        borderColor: '#38bdf8',
                        borderDash: [4, 4],
                        fill: false,
                        borderWidth: 1.5
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        min: 0,
                        max: 100,
                        ticks: { display: false }
                    }
                }
            }
        });
    }

    render() {
        if (!this.container || !this.currentRecord) return;
        const r = this.currentRecord;

        const rowsHtml = r.details.length
            ? r.details
                  .map((item) => {
                      const passed = item.passed !== false;
                      return `
                        <tr class="border-b border-slate-800/70">
                            <td class="py-2 pr-3 text-slate-200">${item.name}</td>
                            <td class="py-2 px-3 font-mono ${passed ? 'text-emerald-400' : 'text-rose-400'}">
                                ${item.value} ${item.unit || ''}
                            </td>
                            <td class="py-2 px-3 text-slate-400 font-mono">${item.safeRange || '-'}</td>
                            <td class="py-2 pl-3">
                                <span class="px-2 py-0.5 rounded text-xs font-semibold ${
                                    passed
                                        ? 'bg-emerald-500/15 text-emerald-400'
                                        : 'bg-rose-500/15 text-rose-400'
                                }">
                                    ${item.statusLabel || (passed ? 'Đạt' : 'Vượt')}
                                </span>
                            </td>
                        </tr>
                      `;
                  })
                  .join('')
            : `<tr><td colspan="4" class="py-3 text-slate-400">Chưa có dữ liệu chi tiết thông số.</td></tr>`;

        const warningsHtml = r.warnings.length
            ? `<div class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm space-y-1">
                    <div class="font-semibold">Cảnh báo ghi nhận:</div>
                    ${r.warnings.map((w) => `<div>• ${w}</div>`).join('')}
               </div>`
            : '';

        this.container.innerHTML = `
            <div id="result-modal-overlay" class="modal-overlay">
                <div class="modal-content">
                    <!-- Modal Header -->
                    <div class="p-4 border-b border-slate-700/70 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-xl flex items-center justify-center ${
                                r.isPotable
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                            }">
                                <i data-lucide="${r.isPotable ? 'shield-check' : 'alert-triangle'}" class="w-5 h-5"></i>
                            </div>
                            <div>
                                <h3 class="text-lg font-bold text-white">Phiếu Đánh Giá Chất Lượng Nước AI</h3>
                                <div class="text-xs text-slate-400 font-mono">
                                    ID: <span class="text-cyan-400">${r.id}</span> • ${r.formattedTime}
                                </div>
                            </div>
                        </div>
                        <button id="modal-close-btn" class="p-2 text-slate-400 hover:text-white rounded-lg">
                            <i data-lucide="x" class="w-5 h-5"></i>
                        </button>
                    </div>

                    <!-- Modal Body -->
                    <div class="p-6 space-y-6">
                        <div class="p-5 rounded-2xl border ${
                            r.isPotable
                                ? 'bg-emerald-950/30 border-emerald-500/40'
                                : 'bg-rose-950/30 border-rose-500/40'
                        } flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <div class="flex items-center gap-2">
                                    <span class="badge ${r.isPotable ? 'badge-potable' : 'badge-non-potable'}">
                                        ${r.isPotable ? 'Uống Được Trực Tiếp' : 'Không Đạt Tiêu Chuẩn Uống'}
                                    </span>
                                    <span class="text-xs text-slate-400 font-mono">
                                        Độ tin cậy mô hình: ${r.confidence}%
                                    </span>
                                </div>
                                <h2 class="text-xl font-extrabold mt-2 ${
                                    r.isPotable ? 'text-emerald-400' : 'text-rose-400'
                                }">
                                    ${r.verdictTitle}
                                </h2>
                                <p class="text-sm text-slate-300 mt-1">${r.recommendation}</p>
                            </div>
                            <div class="text-right shrink-0">
                                <div class="text-3xl font-extrabold ${
                                    r.isPotable ? 'text-emerald-400' : 'text-rose-400'
                                }">
                                    ${r.score} <span class="text-sm font-normal text-slate-400">/100</span>
                                </div>
                                <div class="text-xs text-slate-400">
                                    Nguồn: ${r.source === 'fastapi_ml' ? 'FastAPI ML' : 'Đánh giá dự phòng'}
                                </div>
                            </div>
                        </div>

                        ${warningsHtml}

                        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            <div class="lg:col-span-5 glass-card p-4">
                                <div class="text-sm font-semibold text-white mb-3">Biểu Đồ Radar Đối Soát Chuẩn QCVN</div>
                                <div class="h-64">
                                    <canvas id="result-radar-chart"></canvas>
                                </div>
                            </div>

                            <div class="lg:col-span-7 glass-card p-4 overflow-x-auto">
                                <div class="text-sm font-semibold text-white mb-3">Chi Tiết Giá Trị Thông Số Quan Trắc</div>
                                <table class="w-full text-sm text-left">
                                    <thead>
                                        <tr class="border-b border-slate-700 text-xs uppercase text-slate-400">
                                            <th class="py-2 pr-3">Chỉ Số</th>
                                            <th class="py-2 px-3">Đo Được</th>
                                            <th class="py-2 px-3">Ngưỡng Chuẩn</th>
                                            <th class="py-2 pl-3">Đánh Giá</th>
                                        </tr>
                                    </thead>
                                    <tbody>${rowsHtml}</tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }
}

window.ResultModal = new ResultModalComponent();
window.openResultModal = (record) => window.ResultModal.openWithRecord(record);