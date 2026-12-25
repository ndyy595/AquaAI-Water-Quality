/**
 * ALERTSMODAL.JS - Cửa Sổ Trung Tâm Cảnh Báo & Sự Cố Chất Lượng Nước
 * Quản lý các sự cố vượt ngưỡng từ trạm quan trắc và cảnh báo an toàn từ AI
 */

class AlertsModalComponent {
    constructor() {
        this.store = window.appStore;
        this.container = document.getElementById('alerts-modal-container');
    }

    open() {
        this.render();
        const modal = document.getElementById('alerts-modal-overlay');
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
        // Tự động đánh dấu đã đọc
        this.store.markAlertsRead();
        if (window.navbarComponent) {
            window.navbarComponent.render();
        }
    }

    close() {
        const modal = document.getElementById('alerts-modal-overlay');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    render() {
        if (!this.container) return;

        const alerts = this.store.getState('alerts') || [];

        this.container.innerHTML = `
            <div id="alerts-modal-overlay" class="modal-overlay">
                <div class="modal-content max-w-lg">
                    <!-- Header -->
                    <div class="p-5 border-b border-slate-800 flex items-center justify-between">
                        <div class="flex items-center gap-2.5">
                            <div class="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                                <i data-lucide="bell" class="w-4 h-4"></i>
                            </div>
                            <div>
                                <h3 class="text-base font-bold text-white">Trung Tâm Cảnh Báo Tức Thời</h3>
                                <p class="text-[11px] text-slate-400">Các sự cố chỉ số vượt ngưỡng quan trắc</p>
                            </div>
                        </div>
                        <button id="alerts-close-btn" class="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">
                            <i data-lucide="x" class="w-4 h-4"></i>
                        </button>
                    </div>

                    <!-- Alerts List -->
                    <div class="p-5 max-h-[60vh] overflow-y-auto space-y-3">
                        ${alerts.length === 0 ? `
                            <div class="text-center py-8 text-slate-400 text-xs">
                                <i data-lucide="check-circle" class="w-8 h-8 mx-auto text-emerald-500/60 mb-2"></i>
                                Tất cả chỉ số đang ở mức an toàn. Không có cảnh báo mới.
                            </div>
                        ` : alerts.map(a => `
                            <div class="p-3.5 rounded-xl border ${
                                a.type === 'danger' ? 'bg-rose-950/20 border-rose-500/30' :
                                a.type === 'warning' ? 'bg-amber-950/20 border-amber-500/30' :
                                'bg-cyan-950/20 border-cyan-500/30'
                            }">
                                <div class="flex items-start justify-between gap-2">
                                    <div class="flex items-center gap-2">
                                        <span class="status-dot ${a.type === 'danger' ? 'danger' : a.type === 'warning' ? 'warning' : 'active'}"></span>
                                        <span class="text-xs font-bold text-white">${a.station || 'Cảnh Báo Hệ Thống'}</span>
                                    </div>
                                    <span class="text-[10px] text-slate-400 font-mono">${a.time}</span>
                                </div>
                                <p class="text-xs text-slate-300 mt-1.5">${a.message}</p>
                            </div>
                        `).join('')}
                    </div>

                    <!-- Footer -->
                    <div class="p-4 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between">
                        <span class="text-xs text-slate-400">Tổng cộng: <b>${alerts.length}</b> thông báo</span>
                        <button id="alerts-close-bottom-btn" class="btn btn-secondary text-xs py-1.5 px-3">
                            Đóng
                        </button>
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
        const closeBtn = document.getElementById('alerts-close-btn');
        if (closeBtn) closeBtn.addEventListener('click', () => this.close());

        const closeBottomBtn = document.getElementById('alerts-close-bottom-btn');
        if (closeBottomBtn) closeBottomBtn.addEventListener('click', () => this.close());

        const overlay = document.getElementById('alerts-modal-overlay');
        if (overlay) {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) this.close();
            });
        }
    }
}

window.alertsModal = new AlertsModalComponent();
