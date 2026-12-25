/**
 * NAVBAR.JS - Thanh Điều Hướng Trên Cùng
 * Quản lý thời gian thực, bật/tắt luồng IoT, chuông thông báo và trạng thái kết nối
 */

class NavbarComponent {
    constructor() {
        this.store = window.appStore;
        this.container = document.getElementById('navbar-container');
    }

    render() {
        if (!this.container) return;

        const unreadCount = this.store.getState('unreadAlertCount') || 0;
        const isSimulating = this.store.getState('isSimulating');

        this.container.innerHTML = `
            <div class="flex items-center justify-between w-full">
                <!-- Left: Mobile Menu Toggle & Title Context -->
                <div class="flex items-center gap-4">
                    <button id="mobile-menu-btn" class="lg:hidden p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700">
                        <i data-lucide="menu" class="w-5 h-5"></i>
                    </button>
                    <div>
                        <div class="flex items-center gap-2">
                            <span class="text-xs font-semibold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                                AI v2.4 Active
                            </span>
                            <span class="text-xs text-slate-400 font-mono hidden sm:inline" id="realtime-clock">--:--:--</span>
                        </div>
                        <h1 class="text-lg font-bold text-white tracking-tight hidden md:block" id="page-current-title">
                            Bảng Điều Khiển Tổng Quan
                        </h1>
                    </div>
                </div>

                <!-- Right: Simulation Toggle, Alert Bell, Profile -->
                <div class="flex items-center gap-3">
                    <!-- IoT Simulation Live Stream Toggle -->
                    <button id="toggle-simulation-btn" class="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                        isSimulating 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-sm shadow-emerald-500/20' 
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                    }">
                        <span class="status-dot ${isSimulating ? 'active' : ''}"></span>
                        <span class="hidden sm:inline">${isSimulating ? 'IoT Stream: Đang Chạy' : 'IoT Stream: Tạm Dừng'}</span>
                    </button>

                    <!-- Quick Predict Shortcut Button -->
                    <button id="quick-predict-btn" class="btn btn-primary text-xs py-2 px-3.5 hidden sm:inline-flex">
                        <i data-lucide="plus" class="w-4 h-4"></i>
                        <span>Kiểm Tra Mẫu Mới</span>
                    </button>

                    <!-- Notification Bell -->
                    <div class="relative">
                        <button id="alert-bell-btn" class="p-2 rounded-lg bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700 relative border border-slate-700/60 transition-colors">
                            <i data-lucide="bell" class="w-4 h-4"></i>
                            ${unreadCount > 0 ? `
                                <span class="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white animate-pulse">
                                    ${unreadCount}
                                </span>
                            ` : ''}
                        </button>
                    </div>

                    <!-- System Standard Badge -->
                    <div class="hidden xl:flex items-center gap-2 pl-2 border-l border-slate-800 text-xs text-slate-400">
                        <i data-lucide="shield-check" class="w-4 h-4 text-cyan-400"></i>
                        <span>QCVN 01-1:2018</span>
                    </div>
                </div>
            </div>
        `;

        this.initIcons();
        this.bindEvents();
        this.startClock();
    }

    initIcons() {
        if (window.lucide) {
            window.lucide.createIcons({ root: this.container });
        }
    }

    bindEvents() {
        // Toggle Mobile Menu
        const mobileBtn = document.getElementById('mobile-menu-btn');
        if (mobileBtn) {
            mobileBtn.addEventListener('click', () => {
                const sidebar = document.getElementById('app-sidebar');
                if (sidebar) sidebar.classList.toggle('open');
            });
        }

        // Toggle Simulation
        const simBtn = document.getElementById('toggle-simulation-btn');
        if (simBtn) {
            simBtn.addEventListener('click', () => {
                const current = this.store.getState('isSimulating');
                this.store.setState({ isSimulating: !current });
                this.render();
            });
        }

        // Quick Predict Shortcut
        const quickBtn = document.getElementById('quick-predict-btn');
        if (quickBtn) {
            quickBtn.addEventListener('click', () => {
                this.store.setState({ currentView: 'prediction' });
            });
        }

        // Alert Bell Click
        const bellBtn = document.getElementById('alert-bell-btn');
        if (bellBtn) {
            bellBtn.addEventListener('click', () => {
                if (window.alertsModal) {
                    window.alertsModal.open();
                }
            });
        }
    }

    startClock() {
        const updateClock = () => {
            const clockEl = document.getElementById('realtime-clock');
            if (clockEl) {
                const now = new Date();
                clockEl.textContent = now.toLocaleTimeString('vi-VN', { hour12: false }) + ' | ' + now.toLocaleDateString('vi-VN');
            }
        };
        updateClock();
        setInterval(updateClock, 1000);
    }

    updateTitle(title) {
        const titleEl = document.getElementById('page-current-title');
        if (titleEl) {
            titleEl.textContent = title;
        }
    }
}

window.navbarComponent = new NavbarComponent();
