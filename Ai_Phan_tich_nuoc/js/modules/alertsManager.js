/**
 * ALERTSMANAGER.JS - Trung tâm cảnh báo hệ thống (SQLite qua FastAPI)
 * Phân loại: info (Thông tin), warning (Cảnh báo), critical (Nghiêm trọng)
 */
(function () {
    const state = {
        items: [],
        localFallbackItems: [],
        unreadCount: 0,
        filterLevel: 'all',
        filterRead: 'all',
        backendOnline: true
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

    function levelMeta(level) {
        if (level === 'critical') return { label: 'Nghiêm trọng', badgeClass: 'badge badge-fail' };
        if (level === 'warning') return { label: 'Cảnh báo', badgeClass: 'badge badge-warn' };
        return { label: 'Thông tin', badgeClass: 'badge badge-info' };
    }

    function categoryLabel(cat) {
        const map = {
            validation: 'Kiểm tra đầu vào',
            csv: 'File CSV / Batch',
            analysis: 'Phân tích mẫu',
            ml_result: 'Kết quả ML',
            system: 'Hệ thống'
        };
        return map[cat] || cat || 'Hệ thống';
    }

    function updateNavBadge(count) {
        const badge = document.getElementById('nav-alerts-badge');
        if (!badge) return;
        const n = Number(count) || 0;
        badge.textContent = n > 99 ? '99+' : String(n);
        if (n > 0) badge.classList.remove('hidden');
        else badge.classList.add('hidden');
    }

    function renderContainer() {
        const container = document.getElementById('tab-alerts');
        if (!container) return;

        container.innerHTML = `
            <div class="card">
                <div class="card-header">
                    <span>🔔 Trung Tâm Cảnh Báo & Thông Báo</span>
                    <div class="history-actions">
                        <button type="button" class="btn-sm" id="alerts-refresh-btn">↻ Làm mới</button>
                        <button type="button" class="btn-outline-blue" id="alerts-read-all-btn">✓ Đánh dấu tất cả đã đọc</button>
                        <button type="button" class="btn-danger-outline" id="alerts-clear-all-btn">🗑 Xóa tất cả</button>
                    </div>
                </div>

                <div class="kpi-grid">
                    <div class="kpi-card">
                        <div class="kpi-label">Tổng cảnh báo hiển thị</div>
                        <div class="kpi-value" id="alert-kpi-total">0</div>
                    </div>
                    <div class="kpi-card kpi-amber">
                        <div class="kpi-label">Chưa đọc</div>
                        <div class="kpi-value" id="alert-kpi-unread">0</div>
                    </div>
                    <div class="kpi-card kpi-red">
                        <div class="kpi-label">Nghiêm trọng</div>
                        <div class="kpi-value" id="alert-kpi-critical">0</div>
                    </div>
                    <div class="kpi-card kpi-slate">
                        <div class="kpi-label">Cảnh báo / Thông tin</div>
                        <div class="kpi-value" id="alert-kpi-other">0</div>
                    </div>
                </div>

                <div class="filter-toolbar">
                    <label for="alerts-filter-level" style="font-size:12.5px;font-weight:600;color:#475569;">Mức độ:</label>
                    <select id="alerts-filter-level">
                        <option value="all">Tất cả mức độ</option>
                        <option value="critical">Nghiêm trọng</option>
                        <option value="warning">Cảnh báo</option>
                        <option value="info">Thông tin</option>
                    </select>

                    <label for="alerts-filter-read" style="font-size:12.5px;font-weight:600;color:#475569;">Trạng thái:</label>
                    <select id="alerts-filter-read">
                        <option value="all">Tất cả trạng thái</option>
                        <option value="unread">Chưa đọc</option>
                        <option value="read">Đã đọc</option>
                    </select>
                </div>

                <div id="alerts-status-note" class="history-status-note"></div>
                <div id="alerts-list-container" class="alerts-list">
                    <div class="placeholder-row">Chưa có cảnh báo nào.</div>
                </div>
            </div>
        `;

        document.getElementById('alerts-refresh-btn').addEventListener('click', () => loadAlerts());
        document.getElementById('alerts-read-all-btn').addEventListener('click', () => markAllRead());
        document.getElementById('alerts-clear-all-btn').addEventListener('click', () => clearAllAlerts());
        document.getElementById('alerts-filter-level').addEventListener('change', (e) => {
            state.filterLevel = e.target.value;
            loadAlerts();
        });
        document.getElementById('alerts-filter-read').addEventListener('change', (e) => {
            state.filterRead = e.target.value;
            loadAlerts();
        });
    }

    function renderAlertsList() {
        const listEl = document.getElementById('alerts-list-container');
        const noteEl = document.getElementById('alerts-status-note');
        const kpiTotal = document.getElementById('alert-kpi-total');
        const kpiUnread = document.getElementById('alert-kpi-unread');
        const kpiCritical = document.getElementById('alert-kpi-critical');
        const kpiOther = document.getElementById('alert-kpi-other');

        const items = state.items;
        const criticalCount = items.filter((a) => a.level === 'critical').length;
        const otherCount = items.length - criticalCount;

        if (kpiTotal) kpiTotal.textContent = String(items.length);
        if (kpiUnread) kpiUnread.textContent = String(state.unreadCount);
        if (kpiCritical) kpiCritical.textContent = String(criticalCount);
        if (kpiOther) kpiOther.textContent = String(otherCount);
        updateNavBadge(state.unreadCount);

        if (noteEl) {
            if (!state.backendOnline) {
                noteEl.className = 'history-status-note error';
                noteEl.textContent = 'Không kết nối được backend FastAPI — đang hiển thị tạm cảnh báo cục bộ trong phiên hiện tại.';
            } else {
                noteEl.className = 'history-status-note';
                noteEl.textContent = '';
            }
        }

        if (!listEl) return;

        if (items.length === 0) {
            listEl.innerHTML = '<div class="placeholder-row">Không có cảnh báo nào phù hợp bộ lọc.</div>';
            return;
        }

        listEl.innerHTML = items
            .map((item) => {
                const meta = levelMeta(item.level);
                const readClass = item.is_read ? 'alert-read' : 'alert-unread';
                const readBadge = item.is_read
                    ? '<span class="badge badge-read">Đã đọc</span>'
                    : '<span class="badge badge-unread">Chưa đọc</span>';
                const toggleLabel = item.is_read ? 'Đánh dấu chưa đọc' : '✓ Đã đọc';

                return `
                    <article class="alert-card alert-level-${escapeText(item.level)} ${readClass}">
                        <div class="alert-body">
                            <div class="alert-header-row">
                                <span class="${meta.badgeClass}">${meta.label}</span>
                                <span class="badge badge-source-single">${escapeText(categoryLabel(item.category))}</span>
                                ${readBadge}
                            </div>
                            <div class="alert-title">${escapeText(item.title)}</div>
                            <div class="alert-message">${escapeText(item.message)}</div>
                            <div class="alert-meta">🕒 ${escapeText(item.created_at || '')}</div>
                        </div>
                        <div class="alert-actions">
                            <button type="button" class="btn-sm" onclick="window.alertsManager.toggleRead(${Number(item.id)}, ${!item.is_read})">${toggleLabel}</button>
                            <button type="button" class="btn-danger-outline" onclick="window.alertsManager.removeAlert(${Number(item.id)})">Xóa</button>
                        </div>
                    </article>
                `;
            })
            .join('');
    }

    function applyLocalFilters() {
        const filtered = state.localFallbackItems.filter((item) => {
            if (state.filterLevel !== 'all' && item.level !== state.filterLevel) return false;
            if (state.filterRead === 'unread' && item.is_read) return false;
            if (state.filterRead === 'read' && !item.is_read) return false;
            return true;
        });
        state.items = filtered;
        state.unreadCount = state.localFallbackItems.filter((a) => !a.is_read).length;
        renderAlertsList();
    }

    async function loadAlerts() {
        const params = new URLSearchParams();
        params.set('limit', '150');
        if (state.filterLevel !== 'all') params.set('level', state.filterLevel);
        if (state.filterRead === 'unread') params.set('is_read', 'false');
        if (state.filterRead === 'read') params.set('is_read', 'true');

        const url = `${getBaseUrl()}/api/alerts?${params.toString()}`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3000);

        try {
            const res = await fetch(url, { method: 'GET', signal: controller.signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            state.backendOnline = true;
            state.items = Array.isArray(data.items) ? data.items : [];
            state.unreadCount = Number(data.unread_count) || 0;
            renderAlertsList();
        } catch (err) {
            console.warn('[Alerts] Không tải được danh sách cảnh báo:', err && err.message ? err.message : err);
            state.backendOnline = false;
            applyLocalFilters();
        } finally {
            clearTimeout(timer);
        }
    }

    async function notify({ level = 'info', category = 'system', title = 'Thông báo', message = '', metadata = {} }) {
        try {
            const res = await fetch(`${getBaseUrl()}/api/alerts`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ level, category, title, message, metadata })
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            state.backendOnline = true;
            await loadAlerts();
        } catch (err) {
            console.warn('[Alerts] Lưu cảnh báo cục bộ do API offline:', err && err.message ? err.message : err);
            state.backendOnline = false;
            const now = new Date().toLocaleString('vi-VN');
            state.localFallbackItems.unshift({
                id: Date.now() + Math.floor(Math.random() * 1000),
                created_at: now,
                level,
                category,
                title,
                message,
                is_read: false,
                metadata
            });
            applyLocalFilters();
        }
    }

    async function toggleRead(id, isRead) {
        if (!state.backendOnline) {
            const target = state.localFallbackItems.find((a) => a.id === id);
            if (target) target.is_read = Boolean(isRead);
            applyLocalFilters();
            return;
        }
        try {
            const res = await fetch(`${getBaseUrl()}/api/alerts/${encodeURIComponent(id)}/read`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_read: Boolean(isRead) })
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            await loadAlerts();
        } catch (err) {
            alert(`Không thể cập nhật trạng thái cảnh báo: ${err.message}`);
        }
    }

    async function markAllRead() {
        if (!state.backendOnline) {
            state.localFallbackItems.forEach((a) => {
                a.is_read = true;
            });
            applyLocalFilters();
            return;
        }
        try {
            const res = await fetch(`${getBaseUrl()}/api/alerts/read-all`, { method: 'PATCH' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            await loadAlerts();
        } catch (err) {
            alert(`Không thể đánh dấu tất cả đã đọc: ${err.message}`);
        }
    }

    async function removeAlert(id) {
        if (!state.backendOnline) {
            state.localFallbackItems = state.localFallbackItems.filter((a) => a.id !== id);
            applyLocalFilters();
            return;
        }
        try {
            const res = await fetch(`${getBaseUrl()}/api/alerts/${encodeURIComponent(id)}`, { method: 'DELETE' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            await loadAlerts();
        } catch (err) {
            alert(`Không thể xóa cảnh báo: ${err.message}`);
        }
    }

    async function clearAllAlerts() {
        if (!confirm('Bạn có chắc chắn muốn xóa toàn bộ cảnh báo?')) return;
        if (!state.backendOnline) {
            state.localFallbackItems = [];
            applyLocalFilters();
            return;
        }
        try {
            const res = await fetch(`${getBaseUrl()}/api/alerts`, { method: 'DELETE' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            await loadAlerts();
        } catch (err) {
            alert(`Không thể xóa toàn bộ cảnh báo: ${err.message}`);
        }
    }

    function init() {
        renderContainer();
        loadAlerts();
    }

    window.alertsManager = {
        init,
        loadAlerts,
        notify,
        toggleRead,
        markAllRead,
        removeAlert,
        clearAllAlerts
    };
})();
