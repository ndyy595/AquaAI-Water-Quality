/**
 * HISTORYVIEW.JS - Màn Hình Nhật Ký Kiểm Tra & Quản Lý Lịch Sử Phân Tích
 * Tìm kiếm theo mã hoặc vị trí, lọc kết quả, xem lại phiếu phân tích và xuất báo cáo
 */

class HistoryViewComponent {
    constructor() {
        this.store = window.appStore;
        this.container = document.getElementById('view-history');
        this.searchQuery = '';
        this.statusFilter = 'all'; // 'all' | 'safe' | 'unsafe'
    }

    render() {
        if (!this.container) return;

        const history = this.store.getState('history') || [];

        this.container.innerHTML = `
            <div class="space-y-6">
                <!-- Header -->
                <div class="glass-card card-glow-cyan p-6">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="badge badge-cyan">Nhật Ký & Báo Cáo</span>
                                <span class="text-xs text-slate-400">Audit Trail & Archive</span>
                            </div>
                            <h2 class="text-2xl font-bold text-white mt-1">Lịch Sử Kiểm Tra & Đánh Giá Nguồn Nước</h2>
                            <p class="text-slate-400 text-sm mt-0.5">
                                Lưu trữ toàn bộ các mẫu nước đã phân tích, phục vụ tra cứu, truy vết chất lượng nguồn nước và xuất dữ liệu báo cáo kỹ thuật.
                            </p>
                        </div>
                        <div class="flex items-center gap-2">
                            <button id="history-export-csv-btn" class="btn btn-primary text-xs py-2 px-3.5">
                                <i data-lucide="download" class="w-4 h-4"></i>
                                <span>Xuất CSV</span>
                            </button>
                            <button id="history-print-btn" class="btn btn-secondary text-xs py-2 px-3.5">
                                <i data-lucide="printer" class="w-4 h-4"></i>
                                <span>In Báo Cáo</span>
                            </button>
                            <button id="history-clear-btn" class="btn btn-danger text-xs py-2 px-3.5">
                                <i data-lucide="trash-2" class="w-4 h-4"></i>
                                <span>Xóa Lịch Sử</span>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Search and Filters Bar -->
                <div class="glass-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div class="flex-1 relative">
                        <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
                        <input type="text" id="history-search-input" value="${this.searchQuery}" placeholder="Tìm theo mã kiểm tra (ID) hoặc vị trí lấy mẫu..."
                            class="form-input pl-10 text-xs bg-slate-900 border-slate-700/80">
                    </div>

                    <div class="flex items-center gap-2">
                        <button class="px-3 py-1.5 rounded-lg text-xs font-semibold history-filter-btn ${this.statusFilter === 'all' ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'}" data-filter="all">
                            Tất Cả
                        </button>
                        <button class="px-3 py-1.5 rounded-lg text-xs font-semibold history-filter-btn ${this.statusFilter === 'safe' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'}" data-filter="safe">
                            An Toàn
                        </button>
                        <button class="px-3 py-1.5 rounded-lg text-xs font-semibold history-filter-btn ${this.statusFilter === 'unsafe' ? 'bg-rose-500 text-white font-bold' : 'bg-slate-800 text-slate-300'}" data-filter="unsafe">
                            Ô Nhiễm
                        </button>
                    </div>
                </div>

                <!-- History Table -->
                <div class="glass-card p-0 overflow-x-auto">
                    <table class="modern-table">
                        <thead>
                            <tr>
                                <th>Mã ID</th>
                                <th>Thời Gian</th>
                                <th>Địa Điểm / Nguồn Mẫu</th>
                                <th>Chỉ Số WQI</th>
                                <th>Đánh Giá WQI</th>
                                <th>Kết Luận AI</th>
                                <th>Độ Tin Cậy</th>
                                <th class="text-right">Hành Động</th>
                            </tr>
                        </thead>
                        <tbody id="history-table-body">
                            <!-- Populated dynamically -->
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        this.initIcons();
        this.bindEvents();
        this.renderTableRows();
    }

    initIcons() {
        if (window.lucide) {
            window.lucide.createIcons({ root: this.container });
        }
    }

    bindEvents() {
        // Search Input
        const searchInput = document.getElementById('history-search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchQuery = e.target.value.toLowerCase().trim();
                this.renderTableRows();
            });
        }

        // Filter Buttons
        const filterBtns = this.container.querySelectorAll('.history-filter-btn');
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.statusFilter = btn.getAttribute('data-filter') || 'all';
                filterBtns.forEach(b => {
                    const isSelected = b.getAttribute('data-filter') === this.statusFilter;
                    b.className = `px-3 py-1.5 rounded-lg text-xs font-semibold history-filter-btn ${
                        isSelected 
                            ? (this.statusFilter === 'safe' ? 'bg-emerald-500 text-slate-950 font-bold' : this.statusFilter === 'unsafe' ? 'bg-rose-500 text-white font-bold' : 'bg-cyan-500 text-slate-950 font-bold')
                            : 'bg-slate-800 text-slate-300'
                    }`;
                });
                this.renderTableRows();
            });
        });

        // Export CSV Button
        const exportBtn = document.getElementById('history-export-csv-btn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                const history = this.store.getState('history');
                window.reportService.exportToCSV(history, 'Lich_su_kiem_tra_AquaAI.csv');
            });
        }

        // Print Button
        const printBtn = document.getElementById('history-print-btn');
        if (printBtn) {
            printBtn.addEventListener('click', () => {
                window.print();
            });
        }

        // Clear History Button
        const clearBtn = document.getElementById('history-clear-btn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                if (confirm('Bạn có chắc chắn muốn xóa toàn bộ lịch sử phân tích?')) {
                    window.storageService.clearHistory();
                    this.store.setState({ history: [] });
                    this.renderTableRows();
                }
            });
        }
    }

    renderTableRows() {
        const tbody = document.getElementById('history-table-body');
        if (!tbody) return;

        let records = this.store.getState('history') || [];

        // Apply Search Filter
        if (this.searchQuery) {
            records = records.filter(r => 
                (r.id && r.id.toLowerCase().includes(this.searchQuery)) ||
                (r.locationName && r.locationName.toLowerCase().includes(this.searchQuery))
            );
        }

        // Apply Status Filter
        if (this.statusFilter === 'safe') {
            records = records.filter(r => r.isPotable);
        } else if (this.statusFilter === 'unsafe') {
            records = records.filter(r => !r.isPotable);
        }

        if (records.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center py-8 text-slate-400">
                        <i data-lucide="inbox" class="w-8 h-8 mx-auto text-slate-600 mb-2"></i>
                        Không tìm thấy bản ghi phân tích nào phù hợp.
                    </td>
                </tr>
            `;
            this.initIcons();
            return;
        }

        tbody.innerHTML = records.map(r => `
            <tr>
                <td class="font-mono text-cyan-400 font-semibold">${r.id}</td>
                <td class="text-xs text-slate-400 font-mono">${r.formattedTime || r.timestamp}</td>
                <td class="font-medium text-slate-200">${r.locationName || 'Mẫu trực tiếp'}</td>
                <td>
                    <span class="font-mono font-bold ${r.wqi >= 80 ? 'text-emerald-400' : r.wqi >= 60 ? 'text-cyan-400' : 'text-rose-400'}">
                        ${r.wqi}
                    </span>
                </td>
                <td class="text-xs text-slate-300">${r.wqiCategory}</td>
                <td>
                    <span class="badge ${r.isPotable ? 'badge-potable' : 'badge-non-potable'}">
                        ${r.isPotable ? 'An Toàn' : 'Nguy Hại'}
                    </span>
                </td>
                <td class="font-mono text-slate-400 text-xs">${r.confidence}%</td>
                <td class="text-right">
                    <button class="px-2.5 py-1 text-xs rounded bg-slate-800 text-cyan-400 hover:text-white hover:bg-cyan-600 history-view-record-btn" data-id="${r.id}">
                        Xem Chi Tiết
                    </button>
                </td>
            </tr>
        `).join('');

        this.initIcons();

        // Bind View Record Detail
        const viewBtns = tbody.querySelectorAll('.history-view-record-btn');
        viewBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const history = this.store.getState('history');
                const rec = history.find(h => h.id === id);
                if (rec && window.resultModal) {
                    window.resultModal.openWithRecord(rec);
                }
            });
        });
    }
}

window.historyViewComponent = new HistoryViewComponent();
