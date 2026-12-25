/**
 * BATCHVIEW.JS - Giao Diện Dự Đoán Hàng Loạt Bằng Tệp Tin CSV
 * Hỗ trợ kéo thả file CSV, nạp dữ liệu mẫu thử nghiệm, phân tích tự động và xuất báo cáo tổng hợp
 */

class BatchViewComponent {
    constructor() {
        this.store = window.appStore;
        this.container = document.getElementById('view-batch');
        this.batchResults = [];
        this.filterStatus = 'all'; // 'all' | 'safe' | 'unsafe'
    }

    render() {
        if (!this.container) return;

        this.container.innerHTML = `
            <div class="space-y-6">
                <!-- Header Info -->
                <div class="glass-card card-glow-cyan p-6">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="badge badge-cyan">Xử Lý Dữ Liệu Lớn</span>
                                <span class="text-xs text-slate-400">Batch Inference Pipeline</span>
                            </div>
                            <h2 class="text-2xl font-bold text-white mt-1">Dự Đoán Chất Lượng Nước Hàng Loạt (Batch Mode)</h2>
                            <p class="text-slate-400 text-sm mt-0.5">
                                Tải lên tệp CSV chứa danh sách nhiều mẫu nước để hệ thống AI tự động chạy kiểm thử đồng thời và xuất báo cáo tổng hợp.
                            </p>
                        </div>
                        <div class="flex items-center gap-3">
                            <button id="batch-load-sample-btn" class="btn btn-secondary text-xs py-2 px-3.5">
                                <i data-lucide="file-text" class="w-4 h-4 text-cyan-400"></i>
                                <span>Nạp File Mẫu Có Sẵn (10 Mẫu)</span>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Upload Drag & Drop Zone -->
                <div class="glass-card p-8 text-center border-dashed border-2 border-slate-700/80 hover:border-cyan-500/50 transition cursor-pointer" id="batch-dropzone">
                    <input type="file" id="batch-file-input" accept=".csv" class="hidden">
                    <div class="w-14 h-14 rounded-2xl bg-cyan-500/10 text-cyan-400 mx-auto flex items-center justify-center mb-3">
                        <i data-lucide="upload-cloud" class="w-7 h-7"></i>
                    </div>
                    <h3 class="text-base font-bold text-white">Kéo & thả file CSV vào đây hoặc bấm để chọn tệp</h3>
                    <p class="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                        Định dạng cột hỗ trợ: Sample_ID, Location, pH, Hardness, Solids, Chloramines, Sulfate, Conductivity, Organic_Carbon, Trihalomethanes, Turbidity
                    </p>
                    <div class="mt-4 flex items-center justify-center gap-3">
                        <button type="button" id="batch-browse-btn" class="btn btn-outline text-xs py-2 px-4">
                            <i data-lucide="folder-open" class="w-4 h-4"></i>
                            <span>Chọn File Từ Máy Tính</span>
                        </button>
                        <a href="assets/sample_water_data.csv" download="sample_water_data.csv" class="btn btn-secondary text-xs py-2 px-4">
                            <i data-lucide="download" class="w-4 h-4"></i>
                            <span>Tải Template Mẫu .CSV</span>
                        </a>
                    </div>
                </div>

                <!-- Batch Progress Bar (Hidden by default) -->
                <div id="batch-progress-container" class="glass-card p-5 hidden">
                    <div class="flex items-center justify-between text-xs font-semibold mb-2">
                        <span class="text-slate-300 flex items-center gap-2">
                            <div class="w-3.5 h-3.5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
                            <span>Đang xử lý phân tích AI...</span>
                        </span>
                        <span class="text-cyan-400 font-mono" id="batch-progress-text">0%</span>
                    </div>
                    <div class="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div id="batch-progress-bar" class="bg-gradient-to-r from-cyan-500 to-emerald-400 h-full rounded-full transition-all duration-300" style="width: 0%"></div>
                    </div>
                </div>

                <!-- Batch Results Area (Show when results exist) -->
                <div id="batch-results-container" class="${this.batchResults.length > 0 ? '' : 'hidden'} space-y-4">
                    <!-- Summary Stats Bar -->
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                            <span class="text-xs text-slate-400">Tổng Mẫu Phân Tích</span>
                            <div class="text-2xl font-bold font-mono text-white mt-1" id="batch-stat-total">0</div>
                        </div>
                        <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                            <span class="text-xs text-emerald-400">Mẫu Đạt Chuẩn Uống</span>
                            <div class="text-2xl font-bold font-mono text-emerald-400 mt-1" id="batch-stat-safe">0</div>
                        </div>
                        <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                            <span class="text-xs text-rose-400">Mẫu Nguy Cơ Ô Nhiễm</span>
                            <div class="text-2xl font-bold font-mono text-rose-400 mt-1" id="batch-stat-unsafe">0</div>
                        </div>
                        <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                            <span class="text-xs text-cyan-400">WQI Trung Bình</span>
                            <div class="text-2xl font-bold font-mono text-cyan-400 mt-1" id="batch-stat-avg-wqi">0</div>
                        </div>
                    </div>

                    <!-- Filter & Export Table Header -->
                    <div class="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div class="flex items-center gap-2">
                            <button class="px-3 py-1.5 rounded-lg text-xs font-semibold batch-filter-btn ${this.filterStatus === 'all' ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'}" data-filter="all">
                                Tất Cả
                            </button>
                            <button class="px-3 py-1.5 rounded-lg text-xs font-semibold batch-filter-btn ${this.filterStatus === 'safe' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'}" data-filter="safe">
                                An Toàn
                            </button>
                            <button class="px-3 py-1.5 rounded-lg text-xs font-semibold batch-filter-btn ${this.filterStatus === 'unsafe' ? 'bg-rose-500 text-white font-bold' : 'bg-slate-800 text-slate-300'}" data-filter="unsafe">
                                Ô Nhiễm
                            </button>
                        </div>

                        <div class="flex items-center gap-2">
                            <button id="batch-export-csv-btn" class="btn btn-primary text-xs py-2 px-3.5">
                                <i data-lucide="download" class="w-4 h-4"></i>
                                <span>Xuất Kết Quả CSV</span>
                            </button>
                        </div>
                    </div>

                    <!-- Results Table -->
                    <div class="glass-card p-0 overflow-x-auto">
                        <table class="modern-table">
                            <thead>
                                <tr>
                                    <th>Mã Mẫu</th>
                                    <th>Địa Điểm / Nguồn Mẫu</th>
                                    <th>pH</th>
                                    <th>Độ Đục</th>
                                    <th>TDS</th>
                                    <th>WQI</th>
                                    <th>Kết Luận AI</th>
                                    <th>Độ Tin Cậy</th>
                                    <th class="text-right">Thao Tác</th>
                                </tr>
                            </thead>
                            <tbody id="batch-table-body">
                                <!-- Populated dynamically -->
                            </tbody>
                        </table>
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
        const dropzone = document.getElementById('batch-dropzone');
        const fileInput = document.getElementById('batch-file-input');
        const browseBtn = document.getElementById('batch-browse-btn');
        const loadSampleBtn = document.getElementById('batch-load-sample-btn');

        if (browseBtn && fileInput) {
            browseBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                fileInput.click();
            });
        }

        if (fileInput) {
            fileInput.addEventListener('change', (e) => {
                if (e.target.files && e.target.files[0]) {
                    this.processFile(e.target.files[0]);
                }
            });
        }

        if (dropzone) {
            dropzone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropzone.classList.add('border-cyan-400');
            });
            dropzone.addEventListener('dragleave', () => {
                dropzone.classList.remove('border-cyan-400');
            });
            dropzone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropzone.classList.remove('border-cyan-400');
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    this.processFile(e.dataTransfer.files[0]);
                }
            });
        }

        // Load Preset Sample CSV
        if (loadSampleBtn) {
            loadSampleBtn.addEventListener('click', () => {
                this.loadSampleData();
            });
        }

        // Filter Buttons
        const filterBtns = this.container.querySelectorAll('.batch-filter-btn');
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.filterStatus = btn.getAttribute('data-filter') || 'all';
                this.updateTableRows();
                filterBtns.forEach(b => {
                    b.className = `px-3 py-1.5 rounded-lg text-xs font-semibold batch-filter-btn ${
                        b.getAttribute('data-filter') === this.filterStatus 
                            ? (this.filterStatus === 'safe' ? 'bg-emerald-500 text-slate-950 font-bold' : this.filterStatus === 'unsafe' ? 'bg-rose-500 text-white font-bold' : 'bg-cyan-500 text-slate-950 font-bold')
                            : 'bg-slate-800 text-slate-300'
                    }`;
                });
            });
        });

        // Export CSV Button
        const exportBtn = document.getElementById('batch-export-csv-btn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                window.reportService.exportToCSV(this.batchResults, 'Ket_qua_du_doan_hang_loat_AquaAI.csv');
            });
        }
    }

    loadSampleData() {
        const sampleRows = [
            { id: "SMP-1001", location: "Hồ Tây - Hà Nội", ph: 7.2, hardness: 185.4, solids: 14200, chloramines: 6.8, sulfate: 320.5, conductivity: 410.2, organic_carbon: 12.4, trihalomethanes: 65.2, turbidity: 2.8 },
            { id: "SMP-1002", location: "Sông Sài Gòn - Cầu Bình Lợi", ph: 6.1, hardness: 230.1, solids: 28500, chloramines: 8.9, sulfate: 410.0, conductivity: 520.4, organic_carbon: 19.2, trihalomethanes: 92.5, turbidity: 6.4 },
            { id: "SMP-1003", location: "Nhà máy Nước Thủ Đức", ph: 7.4, hardness: 160.2, solids: 9800, chloramines: 5.2, sulfate: 280.0, conductivity: 340.1, organic_carbon: 8.5, trihalomethanes: 45.0, turbidity: 1.2 },
            { id: "SMP-1004", location: "KCN Biên Hòa 2 - Nước ngầm", ph: 5.4, hardness: 310.5, solids: 35000, chloramines: 10.2, sulfate: 490.8, conductivity: 680.0, organic_carbon: 24.1, trihalomethanes: 110.2, turbidity: 8.9 },
            { id: "SMP-1005", location: "Hồ Dầu Tiếng - Tây Ninh", ph: 7.1, hardness: 140.0, solids: 11200, chloramines: 4.8, sulfate: 240.2, conductivity: 295.4, organic_carbon: 10.1, trihalomethanes: 52.3, turbidity: 2.1 },
            { id: "SMP-1006", location: "Sông Hương - Thừa Thiên Huế", ph: 7.0, hardness: 125.8, solids: 8400, chloramines: 4.1, sulfate: 210.5, conductivity: 260.0, organic_carbon: 9.2, trihalomethanes: 38.4, turbidity: 1.8 },
            { id: "SMP-1007", location: "Giếng khoan Hóc Môn", ph: 6.3, hardness: 280.4, solids: 22100, chloramines: 7.1, sulfate: 380.0, conductivity: 480.6, organic_carbon: 16.5, trihalomethanes: 78.9, turbidity: 4.5 },
            { id: "SMP-1008", location: "Khu đô thị Vinhomes Grand Park", ph: 7.5, hardness: 155.0, solids: 9200, chloramines: 5.0, sulfate: 265.0, conductivity: 330.0, organic_carbon: 8.0, trihalomethanes: 42.1, turbidity: 1.1 },
            { id: "SMP-1009", location: "Kênh Nhiêu Lộc - Thị Nghè", ph: 6.0, hardness: 260.0, solids: 31000, chloramines: 9.5, sulfate: 430.0, conductivity: 590.2, organic_carbon: 22.0, trihalomethanes: 105.0, turbidity: 7.8 },
            { id: "SMP-1010", location: "Trạm cấp nước Cầu Đỏ - Đà Nẵng", ph: 7.3, hardness: 165.2, solids: 10500, chloramines: 5.4, sulfate: 290.0, conductivity: 355.8, organic_carbon: 9.0, trihalomethanes: 48.0, turbidity: 1.5 }
        ];

        this.runBatchInference(sampleRows);
    }

    processFile(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target.result;
            const parsed = this.parseCSV(text);
            if (parsed.length === 0) {
                alert('Không thể đọc dữ liệu hoặc tệp CSV trống.');
                return;
            }
            this.runBatchInference(parsed);
        };
        reader.readAsText(file);
    }

    parseCSV(text) {
        const lines = text.trim().split(/\r\n|\n/);
        if (lines.length < 2) return [];

        const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/['"]/g, ''));
        const rows = [];

        for (let i = 1; i < lines.length; i++) {
            const parts = lines[i].split(',').map(p => p.trim().replace(/['"]/g, ''));
            if (parts.length < 5) continue;

            const row = {
                id: parts[0] || `SMP-${1000 + i}`,
                location: parts[1] || `Mẫu kiểm tra số ${i}`,
                ph: parseFloat(parts[2]) || 7.0,
                hardness: parseFloat(parts[3]) || 180,
                solids: parseFloat(parts[4]) || 12000,
                chloramines: parseFloat(parts[5]) || 6.0,
                sulfate: parseFloat(parts[6]) || 300,
                conductivity: parseFloat(parts[7]) || 400,
                organic_carbon: parseFloat(parts[8]) || 10,
                trihalomethanes: parseFloat(parts[9]) || 50,
                turbidity: parseFloat(parts[10]) || 2.5
            };
            rows.push(row);
        }
        return rows;
    }

    runBatchInference(samples) {
        const progressContainer = document.getElementById('batch-progress-container');
        const progressBar = document.getElementById('batch-progress-bar');
        const progressText = document.getElementById('batch-progress-text');
        const resultsContainer = document.getElementById('batch-results-container');

        if (progressContainer) progressContainer.classList.remove('hidden');
        if (resultsContainer) resultsContainer.classList.add('hidden');

        let currentIndex = 0;
        this.batchResults = [];

        const interval = setInterval(() => {
            if (currentIndex >= samples.length) {
                clearInterval(interval);
                setTimeout(() => {
                    if (progressContainer) progressContainer.classList.add('hidden');
                    if (resultsContainer) resultsContainer.classList.remove('hidden');
                    this.renderBatchSummary();
                    this.updateTableRows();
                }, 300);
                return;
            }

            const s = samples[currentIndex];
            const prediction = window.waterAIEngine.predict(s);
            prediction.id = s.id;
            prediction.locationName = s.location;
            this.batchResults.push(prediction);

            // Also add to global history records
            window.storageService.addRecord(prediction);

            currentIndex++;
            const pct = Math.round((currentIndex / samples.length) * 100);
            if (progressBar) progressBar.style.width = `${pct}%`;
            if (progressText) progressText.textContent = `${pct}% (${currentIndex}/${samples.length})`;
        }, 120);
    }

    renderBatchSummary() {
        const total = this.batchResults.length;
        const safe = this.batchResults.filter(r => r.isPotable).length;
        const unsafe = total - safe;
        const avgWqi = total > 0 ? Math.round(this.batchResults.reduce((a, b) => a + b.wqi, 0) / total) : 0;

        const elTotal = document.getElementById('batch-stat-total');
        const elSafe = document.getElementById('batch-stat-safe');
        const elUnsafe = document.getElementById('batch-stat-unsafe');
        const elAvg = document.getElementById('batch-stat-avg-wqi');

        if (elTotal) elTotal.textContent = total;
        if (elSafe) elSafe.textContent = `${safe} (${Math.round((safe/total)*100)}%)`;
        if (elUnsafe) elUnsafe.textContent = `${unsafe} (${Math.round((unsafe/total)*100)}%)`;
        if (elAvg) elAvg.textContent = `${avgWqi}/100`;
    }

    updateTableRows() {
        const tbody = document.getElementById('batch-table-body');
        if (!tbody) return;

        let filtered = this.batchResults;
        if (this.filterStatus === 'safe') filtered = this.batchResults.filter(r => r.isPotable);
        if (this.filterStatus === 'unsafe') filtered = this.batchResults.filter(r => !r.isPotable);

        tbody.innerHTML = filtered.map(r => `
            <tr>
                <td class="font-mono text-cyan-400 font-semibold">${r.id}</td>
                <td class="font-medium text-slate-200">${r.locationName}</td>
                <td class="font-mono">${r.inputs.ph}</td>
                <td class="font-mono">${r.inputs.turbidity} NTU</td>
                <td class="font-mono">${r.inputs.solids?.toLocaleString()} ppm</td>
                <td>
                    <span class="font-mono font-bold ${r.wqi >= 80 ? 'text-emerald-400' : r.wqi >= 60 ? 'text-cyan-400' : 'text-rose-400'}">
                        ${r.wqi}
                    </span>
                </td>
                <td>
                    <span class="badge ${r.isPotable ? 'badge-potable' : 'badge-non-potable'}">
                        ${r.isPotable ? 'An Toàn' : 'Nguy Hại'}
                    </span>
                </td>
                <td class="font-mono text-slate-400 text-xs">${r.confidence}%</td>
                <td class="text-right">
                    <button class="px-2.5 py-1 text-xs rounded bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 batch-view-detail-btn" data-id="${r.id}">
                        Chi tiết
                    </button>
                </td>
            </tr>
        `).join('');

        // Bind view detail buttons
        const detailBtns = tbody.querySelectorAll('.batch-view-detail-btn');
        detailBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const rec = this.batchResults.find(r => r.id === id);
                if (rec && window.resultModal) {
                    window.resultModal.openWithRecord(rec);
                }
            });
        });
    }
}

window.batchViewComponent = new BatchViewComponent();
