/**
 * BATCHMANAGER.JS - Phân hệ phân tích chất lượng nước hàng loạt qua file CSV
 * Gọi API FastAPI POST /api/batch (dùng mô hình RandomForest đã huấn luyện),
 * tách biệt rõ kết quả ML và kết quả đối chiếu ngưỡng QCVN.
 */
(function () {
    const state = {
        fileName: '',
        csvContent: '',
        summary: null,
        results: [],
        rowErrors: [],
        filteredResults: [],
        searchQuery: '',
        filterML: 'all',
        filterQCVN: 'all'
    };

    function getBaseUrl() {
        const cfg = window.API_CONFIG || {};
        return String(cfg.BACKEND_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
    }

    function escapeText(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function fmtPct(conf) {
        if (typeof conf !== 'number' || !Number.isFinite(conf)) return '—';
        const pct = conf <= 1 ? conf * 100 : conf;
        return `${Math.round(pct * 10) / 10}%`;
    }

    function setStatus(kind, message) {
        const el = document.getElementById('batch-status-msg');
        if (!el) return;
        if (!message) {
            el.className = 'batch-status-msg';
            el.textContent = '';
            return;
        }
        el.className = `batch-status-msg show ${kind}`;
        el.textContent = message;
    }

    function renderDonutSvg(passCount, failCount, passColor, failColor, centerLabel) {
        const total = passCount + failCount;
        const r = 42;
        const circ = 2 * Math.PI * r;
        const passLen = total > 0 ? (passCount / total) * circ : 0;
        const failLen = total > 0 ? (failCount / total) * circ : 0;

        return `
            <svg width="110" height="110" viewBox="0 0 110 110" aria-label="${escapeText(centerLabel)}">
                <circle cx="55" cy="55" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="14"></circle>
                ${
                    total > 0
                        ? `
                    <circle cx="55" cy="55" r="${r}" fill="none" stroke="${passColor}" stroke-width="14"
                        stroke-dasharray="${passLen} ${circ}" transform="rotate(-90 55 55)"></circle>
                    <circle cx="55" cy="55" r="${r}" fill="none" stroke="${failColor}" stroke-width="14"
                        stroke-dasharray="${failLen} ${circ}" stroke-dashoffset="${-passLen}" transform="rotate(-90 55 55)"></circle>
                `
                        : ''
                }
                <text x="55" y="52" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${total}</text>
                <text x="55" y="67" text-anchor="middle" font-size="10" fill="#64748b">${escapeText(centerLabel)}</text>
            </svg>
        `;
    }

    function renderContainer() {
        const container = document.getElementById('tab-batch');
        if (!container) return;

        container.innerHTML = `
            <div class="card">
                <div class="card-header">
                    <span>📂 Phân Tích Hàng Loạt Bằng File CSV (Batch)</span>
                    <button type="button" class="btn-outline-blue" id="batch-download-sample-btn">⬇ Tải file CSV mẫu</button>
                </div>

                <div class="batch-upload-grid">
                    <div class="dropzone" id="batch-dropzone">
                        <input type="file" id="batch-file-input" accept=".csv,text/csv" style="display:none;">
                        <div class="dropzone-icon">📄</div>
                        <div class="dropzone-title">Kéo & thả file CSV vào đây hoặc bấm để chọn</div>
                        <div class="dropzone-hint">Hỗ trợ file .csv (UTF-8, phân tách dấu phẩy hoặc chấm phẩy)</div>
                        <button type="button" class="btn-outline-blue" id="batch-choose-file-btn">Chọn file CSV từ máy tính</button>
                        <div id="batch-file-info"></div>
                    </div>

                    <div class="batch-guide-box">
                        <div>
                            <h3>9 cột thông số bắt buộc trong CSV</h3>
                            <p>Thứ tự cột linh hoạt (không phân biệt hoa/thường):</p>
                            <ul>
                                <li><code>ph</code> (0 – 14), <code>Hardness</code>, <code>Solids</code> (hoặc <code>TDS</code>)</li>
                                <li><code>Chloramines</code>, <code>Sulfate</code>, <code>Conductivity</code></li>
                                <li><code>Organic_carbon</code> (hoặc <code>TOC</code>), <code>Trihalomethanes</code> (hoặc <code>THMs</code>), <code>Turbidity</code></li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div class="batch-controls-row">
                    <label class="batch-checkbox">
                        <input type="checkbox" id="batch-save-history" checked>
                        Lưu các mẫu hợp lệ vào lịch sử phân tích (SQLite)
                    </label>
                    <div class="batch-btn-group">
                        <button type="button" class="btn-primary" id="batch-run-btn" style="flex:none;padding:9px 18px;font-size:14px;">
                            ▶ CHẠY PHÂN TÍCH HÀNG LOẠT
                        </button>
                        <button type="button" class="btn-secondary" id="batch-clear-btn" style="padding:9px 14px;font-size:13px;">
                            ↺ Xóa chọn
                        </button>
                    </div>
                </div>

                <div id="batch-status-msg" class="batch-status-msg"></div>
                <div id="batch-errors-container"></div>

                <div id="batch-results-section" style="display:none;">
                    <div class="kpi-grid" id="batch-kpi-grid"></div>
                    <div class="chart-grid" id="batch-chart-grid"></div>

                    <div class="filter-toolbar">
                        <input type="text" id="batch-search-input" placeholder="Tìm theo mã mẫu, STT, hoặc giá trị pH/TDS...">
                        <select id="batch-filter-ml">
                            <option value="all">ML: Tất cả</option>
                            <option value="1">ML: Đạt chuẩn (Potability = 1)</option>
                            <option value="0">ML: Không đạt (Potability = 0)</option>
                        </select>
                        <select id="batch-filter-qcvn">
                            <option value="all">QCVN: Tất cả</option>
                            <option value="pass">QCVN: Đạt ngưỡng</option>
                            <option value="fail">QCVN: Vượt ngưỡng</option>
                        </select>
                        <button type="button" class="btn-outline-blue" id="batch-export-csv-btn">⬇ Xuất CSV</button>
                        <button type="button" class="btn-success" id="batch-export-xlsx-btn">⬇ Xuất Excel (.xlsx)</button>
                    </div>

                    <div class="history-status-note" id="batch-table-count"></div>

                    <div class="table-responsive">
                        <table class="batch-table">
                            <thead>
                                <tr>
                                    <th>STT</th>
                                    <th>Mã mẫu</th>
                                    <th>pH</th>
                                    <th>Hardness</th>
                                    <th>Solids (TDS)</th>
                                    <th>Chloramines</th>
                                    <th>Sulfate</th>
                                    <th>Conductivity</th>
                                    <th>TOC</th>
                                    <th>THMs</th>
                                    <th>Turbidity</th>
                                    <th>Kết quả ML</th>
                                    <th>Độ tin cậy ML</th>
                                    <th>Đối chiếu QCVN</th>
                                </tr>
                            </thead>
                            <tbody id="batch-table-body"></tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        bindEvents();
    }

    function bindEvents() {
        const dropzone = document.getElementById('batch-dropzone');
        const fileInput = document.getElementById('batch-file-input');
        const chooseBtn = document.getElementById('batch-choose-file-btn');

        chooseBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            fileInput.click();
        });
        dropzone.addEventListener('click', () => fileInput.click());

        dropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropzone.classList.add('dragover');
        });
        dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
        dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropzone.classList.remove('dragover');
            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleFileSelected(e.dataTransfer.files[0]);
            }
        });

        fileInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) {
                handleFileSelected(e.target.files[0]);
            }
        });

        document.getElementById('batch-download-sample-btn').addEventListener('click', downloadSampleCsv);
        document.getElementById('batch-run-btn').addEventListener('click', runBatchAnalysis);
        document.getElementById('batch-clear-btn').addEventListener('click', resetBatch);

        document.getElementById('batch-search-input').addEventListener('input', (e) => {
            state.searchQuery = e.target.value.trim().toLowerCase();
            applyFiltersAndRenderTable();
        });
        document.getElementById('batch-filter-ml').addEventListener('change', (e) => {
            state.filterML = e.target.value;
            applyFiltersAndRenderTable();
        });
        document.getElementById('batch-filter-qcvn').addEventListener('change', (e) => {
            state.filterQCVN = e.target.value;
            applyFiltersAndRenderTable();
        });

        document.getElementById('batch-export-csv-btn').addEventListener('click', exportCsv);
        document.getElementById('batch-export-xlsx-btn').addEventListener('click', exportXlsx);
    }

    function handleFileSelected(file) {
        const infoEl = document.getElementById('batch-file-info');
        if (!file.name.toLowerCase().endsWith('.csv')) {
            const msg = `Định dạng file không hợp lệ ("${file.name}"). Chỉ chấp nhận file .csv.`;
            setStatus('error', `⚠️ ${msg}`);
            if (infoEl) infoEl.innerHTML = '';
            state.fileName = '';
            state.csvContent = '';
            if (window.alertsManager) {
                window.alertsManager.notify({
                    level: 'warning',
                    category: 'csv',
                    title: 'Sai định dạng file tải lên',
                    message: msg,
                    metadata: { filename: file.name }
                });
            }
            return;
        }

        const reader = new FileReader();
        reader.onload = (ev) => {
            state.fileName = file.name;
            state.csvContent = String(ev.target.result || '');
            const lineCount = state.csvContent.split(/\r?\n/).filter((l) => l.trim()).length;
            if (infoEl) {
                infoEl.innerHTML = `<span class="file-selected-info">✓ Đã chọn: ${escapeText(file.name)} (${Math.max(0, lineCount - 1)} dòng dữ liệu ước tính)</span>`;
            }
            setStatus('info', `Đã nạp file "${file.name}". Nhấn "CHẠY PHÂN TÍCH HÀNG LOẠT" để bắt đầu dự đoán.`);
        };
        reader.onerror = () => {
            setStatus('error', 'Không thể đọc file CSV từ máy tính.');
        };
        reader.readAsText(file, 'UTF-8');
    }

    async function downloadSampleCsv() {
        const url = `${getBaseUrl()}/api/batch/sample-csv`;
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const blob = await res.blob();
            triggerDownload(blob, 'mau_phan_tich_chat_luong_nuoc.csv');
        } catch (_err) {
            // Fallback sang file mẫu tĩnh có sẵn trong assets/
            const link = document.createElement('a');
            link.href = 'assets/sample_batch_9_params.csv';
            link.download = 'mau_phan_tich_chat_luong_nuoc.csv';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    }

    function triggerDownload(blob, filename) {
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
    }

    function resetBatch() {
        state.fileName = '';
        state.csvContent = '';
        state.summary = null;
        state.results = [];
        state.rowErrors = [];
        state.filteredResults = [];

        const fileInput = document.getElementById('batch-file-input');
        const infoEl = document.getElementById('batch-file-info');
        const errEl = document.getElementById('batch-errors-container');
        const secEl = document.getElementById('batch-results-section');
        if (fileInput) fileInput.value = '';
        if (infoEl) infoEl.innerHTML = '';
        if (errEl) errEl.innerHTML = '';
        if (secEl) secEl.style.display = 'none';
        setStatus('', '');
    }

    async function runBatchAnalysis() {
        if (!state.csvContent.trim()) {
            const msg = 'Vui lòng chọn một file CSV trước khi chạy phân tích hàng loạt.';
            setStatus('error', `⚠️ ${msg}`);
            if (window.alertsManager) {
                window.alertsManager.notify({
                    level: 'warning',
                    category: 'csv',
                    title: 'Chưa chọn file CSV',
                    message: msg
                });
            }
            return;
        }

        const runBtn = document.getElementById('batch-run-btn');
        const originalText = runBtn.innerHTML;
        runBtn.disabled = true;
        runBtn.innerHTML = '⏳ Đang phân tích...';
        setStatus('info', `Đang gửi file "${state.fileName}" tới mô hình ML trên backend...`);

        const saveToHistory = Boolean(document.getElementById('batch-save-history')?.checked);

        try {
            const res = await fetch(`${getBaseUrl()}/api/batch`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    filename: state.fileName || 'batch.csv',
                    csv_content: state.csvContent,
                    save_to_history: saveToHistory
                })
            });

            if (!res.ok) {
                let detail = `HTTP ${res.status}`;
                try {
                    const errBody = await res.json();
                    if (errBody && errBody.detail) detail = errBody.detail;
                } catch (_e) {
                    // keep default detail
                }
                throw new Error(detail);
            }

            const data = await res.json();
            state.summary = data.summary;
            state.results = Array.isArray(data.results) ? data.results : [];
            state.rowErrors = Array.isArray(data.errors) ? data.errors : [];

            setStatus(
                'success',
                `✓ Phân tích thành công ${state.summary.valid_rows}/${state.summary.total_rows} mẫu hợp lệ` +
                (state.summary.invalid_rows > 0 ? ` (bỏ qua ${state.summary.invalid_rows} dòng lỗi).` : '.') +
                (state.summary.saved_to_history ? ` Đã lưu vào lịch sử (${state.summary.batch_id}).` : '')
            );

            renderErrors();
            renderSummaryAndCharts();
            applyFiltersAndRenderTable();

            const secEl = document.getElementById('batch-results-section');
            if (secEl) secEl.style.display = 'block';

            if (typeof window.loadHistory === 'function') {
                await window.loadHistory();
            }
            if (window.alertsManager) {
                await window.alertsManager.loadAlerts();
            }
        } catch (err) {
            const msg = err && err.message ? err.message : 'Lỗi kết nối backend';
            setStatus('error', `✕ Phân tích hàng loạt thất bại: ${msg}`);
            if (window.alertsManager) {
                await window.alertsManager.loadAlerts();
            }
        } finally {
            runBtn.disabled = false;
            runBtn.innerHTML = originalText;
        }
    }

    function renderErrors() {
        const container = document.getElementById('batch-errors-container');
        if (!container) return;
        if (!state.rowErrors || state.rowErrors.length === 0) {
            container.innerHTML = '';
            return;
        }
        const itemsHtml = state.rowErrors
            .map((e) => {
                const who = e.sample_label ? ` (${escapeText(e.sample_label)})` : '';
                return `<li><strong>Dòng ${Number(e.row_number)}${who}:</strong> ${escapeText(e.errors.join('; '))}</li>`;
            })
            .join('');
        container.innerHTML = `
            <div class="error-list-box">
                <strong>⚠️ Phát hiện ${state.rowErrors.length} dòng lỗi dữ liệu (đã bỏ qua khi dự đoán):</strong>
                <ul>${itemsHtml}</ul>
            </div>
        `;
    }

    function renderSummaryAndCharts() {
        const s = state.summary;
        const kpiEl = document.getElementById('batch-kpi-grid');
        const chartEl = document.getElementById('batch-chart-grid');
        if (!s || !kpiEl || !chartEl) return;

        kpiEl.innerHTML = `
            <div class="kpi-card">
                <div class="kpi-label">Mẫu hợp lệ đã dự đoán</div>
                <div class="kpi-value">${s.valid_rows}</div>
                <div class="kpi-sub">Tổng dòng CSV: ${s.total_rows}</div>
            </div>
            <div class="kpi-card kpi-green">
                <div class="kpi-label">Đạt chuẩn theo ML (Potability = 1)</div>
                <div class="kpi-value">${s.ml_potable_count}</div>
                <div class="kpi-sub">${s.valid_rows ? Math.round((s.ml_potable_count / s.valid_rows) * 100) : 0}% mẫu hợp lệ</div>
            </div>
            <div class="kpi-card kpi-red">
                <div class="kpi-label">Không đạt theo ML (Potability = 0)</div>
                <div class="kpi-value">${s.ml_non_potable_count}</div>
                <div class="kpi-sub">${s.valid_rows ? Math.round((s.ml_non_potable_count / s.valid_rows) * 100) : 0}% mẫu hợp lệ</div>
            </div>
            <div class="kpi-card kpi-amber">
                <div class="kpi-label">Dòng lỗi / bị bỏ qua</div>
                <div class="kpi-value">${s.invalid_rows}</div>
                <div class="kpi-sub">Thiếu số, NaN, âm hoặc pH ngoài 0–14</div>
            </div>
        `;

        chartEl.innerHTML = `
            <div class="chart-card">
                <div class="chart-title">Phân bố theo mô hình Machine Learning</div>
                <div class="donut-wrap">
                    ${renderDonutSvg(s.ml_potable_count, s.ml_non_potable_count, '#10b981', '#ef4444', 'mẫu ML')}
                    <div class="donut-legend">
                        <div class="legend-item">
                            <span class="legend-dot" style="background:#10b981;"></span>
                            <span><strong>Đạt chuẩn (ML = 1):</strong> ${s.ml_potable_count} mẫu</span>
                        </div>
                        <div class="legend-item">
                            <span class="legend-dot" style="background:#ef4444;"></span>
                            <span><strong>Không đạt (ML = 0):</strong> ${s.ml_non_potable_count} mẫu</span>
                        </div>
                    </div>
                </div>
            </div>
            <div class="chart-card">
                <div class="chart-title">Phân bố đối chiếu ngưỡng QCVN 01-1:2018/BYT</div>
                <div class="donut-wrap">
                    ${renderDonutSvg(s.qcvn_pass_count, s.qcvn_fail_count, '#0284c7', '#f59e0b', 'mẫu QCVN')}
                    <div class="donut-legend">
                        <div class="legend-item">
                            <span class="legend-dot" style="background:#0284c7;"></span>
                            <span><strong>Đạt cả 9 ngưỡng QCVN:</strong> ${s.qcvn_pass_count} mẫu</span>
                        </div>
                        <div class="legend-item">
                            <span class="legend-dot" style="background:#f59e0b;"></span>
                            <span><strong>Vượt ngưỡng QCVN:</strong> ${s.qcvn_fail_count} mẫu</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function applyFiltersAndRenderTable() {
        const q = state.searchQuery;
        state.filteredResults = state.results.filter((r) => {
            if (state.filterML !== 'all' && String(r.potability) !== state.filterML) return false;
            if (state.filterQCVN === 'pass' && !r.qcvn_passed) return false;
            if (state.filterQCVN === 'fail' && r.qcvn_passed) return false;
            if (q) {
                const hay = [
                    r.stt,
                    r.sample_label || `Dòng ${r.row_number}`,
                    r.ph,
                    r.hardness,
                    r.solids,
                    r.turbidity,
                    r.ml_label
                ]
                    .join(' ')
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        const countEl = document.getElementById('batch-table-count');
        const tbody = document.getElementById('batch-table-body');
        if (countEl) {
            countEl.textContent = `Hiển thị ${state.filteredResults.length} / ${state.results.length} mẫu.`;
        }
        if (!tbody) return;

        if (state.filteredResults.length === 0) {
            tbody.innerHTML = '<tr><td colspan="14" class="placeholder-row">Không có mẫu nào phù hợp tìm kiếm/bộ lọc.</td></tr>';
            return;
        }

        tbody.innerHTML = state.filteredResults
            .map((r) => {
                const mlBadge =
                    r.potability === 1
                        ? '<span class="badge badge-pass">ML: Đạt (1)</span>'
                        : '<span class="badge badge-fail">ML: Không đạt (0)</span>';
                const qcvnBadge = r.qcvn_passed
                    ? '<span class="badge badge-info">Đạt QCVN</span>'
                    : `<span class="badge badge-warn">Vượt ${Number(r.qcvn_warning_count)} chỉ số</span>`;
                const warnTitle = (r.warnings || []).map((w) => `${w.parameter}: ${w.message}`).join('\n');

                return `
                    <tr>
                        <td>${Number(r.stt)}</td>
                        <td><strong>${escapeText(r.sample_label || `Dòng ${r.row_number}`)}</strong></td>
                        <td>${escapeText(r.ph)}</td>
                        <td>${escapeText(r.hardness)}</td>
                        <td>${escapeText(r.solids)}</td>
                        <td>${escapeText(r.chloramines)}</td>
                        <td>${escapeText(r.sulfate)}</td>
                        <td>${escapeText(r.conductivity)}</td>
                        <td>${escapeText(r.organic_carbon)}</td>
                        <td>${escapeText(r.trihalomethanes)}</td>
                        <td>${escapeText(r.turbidity)}</td>
                        <td>${mlBadge}</td>
                        <td>${escapeText(fmtPct(r.confidence))}</td>
                        <td title="${escapeText(warnTitle)}">${qcvnBadge}</td>
                    </tr>
                `;
            })
            .join('');
    }

    function exportCsv() {
        const rows = state.filteredResults.length > 0 ? state.filteredResults : state.results;
        if (!rows || rows.length === 0) {
            alert('Chưa có kết quả để xuất CSV.');
            return;
        }

        const headers = [
            'STT',
            'Ma_mau',
            'ph',
            'Hardness',
            'Solids_TDS',
            'Chloramines',
            'Sulfate',
            'Conductivity',
            'Organic_carbon',
            'Trihalomethanes',
            'Turbidity',
            'ML_Potability',
            'ML_Label',
            'Confidence_Pct',
            'QCVN_Status',
            'QCVN_Warning_Count',
            'QCVN_Details'
        ];

        const escCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = [headers.join(',')];

        rows.forEach((r) => {
            const conf = typeof r.confidence === 'number' ? Math.round((r.confidence <= 1 ? r.confidence * 100 : r.confidence) * 10) / 10 : '';
            const details = (r.warnings || []).map((w) => `${w.parameter}: ${w.message}`).join('; ');
            lines.push(
                [
                    r.stt,
                    r.sample_label || `Dong ${r.row_number}`,
                    r.ph,
                    r.hardness,
                    r.solids,
                    r.chloramines,
                    r.sulfate,
                    r.conductivity,
                    r.organic_carbon,
                    r.trihalomethanes,
                    r.turbidity,
                    r.potability,
                    r.ml_label,
                    conf,
                    r.qcvn_passed ? 'Dat QCVN' : 'Vuot nguong QCVN',
                    r.qcvn_warning_count,
                    details
                ]
                    .map(escCell)
                    .join(',')
            );
        });

        const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const outName = `${(state.summary && state.summary.batch_id) || 'ket_qua_batch'}.csv`;
        triggerDownload(blob, outName);
    }

    async function exportXlsx() {
        const rows = state.filteredResults.length > 0 ? state.filteredResults : state.results;
        if (!rows || rows.length === 0) {
            alert('Chưa có kết quả để xuất Excel.');
            return;
        }
        const btn = document.getElementById('batch-export-xlsx-btn');
        const originalText = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '⏳ Đang xuất...';

        try {
            const outName = `${(state.summary && state.summary.batch_id) || 'ket_qua_batch'}.xlsx`;
            const res = await fetch(`${getBaseUrl()}/api/batch/export-xlsx`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename: outName, rows })
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const blob = await res.blob();
            triggerDownload(blob, outName);
        } catch (err) {
            alert(`Không thể xuất file Excel: ${err && err.message ? err.message : 'Lỗi kết nối'}`);
        } finally {
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    }

    function init() {
        renderContainer();
    }

    window.batchManager = {
        init,
        runBatchAnalysis,
        resetBatch
    };
})();
