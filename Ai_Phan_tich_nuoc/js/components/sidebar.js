/**
 * SIDEBAR.JS - Menu Điều Hướng Chính & Danh Mục Chức Năng
 * Điều phối chuyển đổi giữa các màn hình ứng dụng SPA
 */

class SidebarComponent {
    constructor() {
        this.store = window.appStore;
        this.container = document.getElementById('sidebar-container');
        this.navItems = [
            { id: 'dashboard', name: 'Tổng Quan Mạng Lưới', icon: 'layout-dashboard', badge: null },
            { id: 'prediction', name: 'Dự Đoán AI Đơn Mẫu', icon: 'sparkles', badge: 'AI MODEL' },
            { id: 'batch', name: 'Dự Đoán Hàng Loạt', icon: 'file-spreadsheet', badge: 'CSV' },
            { id: 'stations', name: 'Trạm Quan Trắc IoT', icon: 'radio', badge: 'LIVE' },
            { id: 'analytics', name: 'Phân Tích & Xu Hướng', icon: 'line-chart', badge: null },
            { id: 'history', name: 'Nhật Ký & Báo Cáo', icon: 'history', badge: null }
        ];
    }

    render() {
        if (!this.container) return;

        const currentView = this.store.getState('currentView') || 'dashboard';

        this.container.innerHTML = `
            <!-- Brand Logo Header -->
            <div class="p-6 border-b border-slate-800/80 flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 border border-cyan-400/30">
                        <i data-lucide="droplets" class="w-6 h-6 text-white"></i>
                    </div>
                    <div>
                        <div class="text-base font-extrabold text-white tracking-wide flex items-center gap-1.5">
                            AquaAI
                            <span class="text-[10px] bg-gradient-to-r from-cyan-400 to-blue-400 text-slate-950 font-bold px-1.5 py-0.2 rounded font-mono">
                                PRO
                            </span>
                        </div>
                        <p class="text-[11px] text-slate-400">Dự Đoán Chất Lượng Nước</p>
                    </div>
                </div>

                <button id="close-sidebar-mobile-btn" class="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>

            <!-- Navigation Links -->
            <div class="flex-1 px-4 py-6 overflow-y-auto space-y-1">
                <div class="text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-3 mb-2">
                    Menu Chính
                </div>
                ${this.navItems.map(item => `
                    <div class="nav-item ${item.id === currentView ? 'active' : ''}" data-view="${item.id}">
                        <i data-lucide="${item.icon}" class="w-5 h-5 ${item.id === currentView ? 'text-cyan-400' : 'text-slate-400'}"></i>
                        <span class="flex-1">${item.name}</span>
                        ${item.badge ? `
                            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                item.badge === 'AI MODEL' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' :
                                item.badge === 'LIVE' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                                'bg-slate-700 text-slate-300'
                            }">
                                ${item.badge}
                            </span>
                        ` : ''}
                    </div>
                `).join('')}
            </div>

            <!-- Bottom System Info Panel -->
            <div class="p-4 m-4 rounded-xl bg-slate-900/60 border border-slate-800/80">
                <div class="flex items-center gap-2 mb-2">
                    <div class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                    <span class="text-xs font-semibold text-slate-300">Model Accuracy</span>
                    <span class="ml-auto text-xs font-mono font-bold text-emerald-400">96.8%</span>
                </div>
                <div class="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div class="bg-gradient-to-r from-cyan-500 to-emerald-400 h-full rounded-full" style="width: 96.8%"></div>
                </div>
                <div class="mt-2 text-[11px] text-slate-400 flex items-center justify-between">
                    <span>Chuẩn: QCVN 01-1</span>
                    <span class="text-cyan-400 cursor-pointer hover:underline" id="view-standard-info">Chi tiết</span>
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
        // Tab switching
        const navElements = this.container.querySelectorAll('.nav-item');
        navElements.forEach(el => {
            el.addEventListener('click', () => {
                const view = el.getAttribute('data-view');
                if (view) {
                    this.store.setState({ currentView: view });
                    
                    // Close sidebar on mobile after clicking
                    const sidebar = document.getElementById('app-sidebar');
                    if (sidebar) sidebar.classList.remove('open');
                }
            });
        });

        // Close button on mobile
        const closeBtn = document.getElementById('close-sidebar-mobile-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                const sidebar = document.getElementById('app-sidebar');
                if (sidebar) sidebar.classList.remove('open');
            });
        }

        // Standard info click
        const stdBtn = document.getElementById('view-standard-info');
        if (stdBtn) {
            stdBtn.addEventListener('click', () => {
                alert("Tiêu chuẩn Quốc gia QCVN 01-1:2018/BYT ban hành bởi Bộ Y Tế quy định các giới hạn tối đa cho phép của các thông số chất lượng nước sạch dùng cho mục đích sinh hoạt và ăn uống.");
            });
        }
    }
}

window.sidebarComponent = new SidebarComponent();
