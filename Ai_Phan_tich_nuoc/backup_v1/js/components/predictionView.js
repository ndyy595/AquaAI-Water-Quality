/**
 * PREDICTIONVIEW.JS - Giao Diện Dự Đoán Chất Lượng Nước AI Đơn Mẫu
 * Form nhập liệu 9 thông số sinh hóa, Thẻ trượt tương tác thời gian thực, Presets nạp mẫu nhanh
 */

class PredictionViewComponent {
    constructor() {
        this.store = window.appStore;
        this.config = window.WATER_CONFIG;
        this.container = document.getElementById('view-prediction');
        this.currentInputs = { ...this.store.getState('predictionInputs') };
    }

    render() {
        if (!this.container) return;

        this.container.innerHTML = `
            <div class="space-y-6">
                <!-- Header Card with Presets -->
                <div class="glass-card card-glow-emerald p-6">
                    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="badge badge-cyan">Machine Learning Inference</span>
                                <span class="text-xs text-slate-400">Random Forest + XGBoost Classifier</span>
                            </div>
                            <h2 class="text-2xl font-bold text-white mt-1">Dự Đoán An Toàn Nguồn Nước Bằng Trí Tuệ Nhân Tạo</h2>
                            <p class="text-slate-400 text-sm mt-0.5">
                                Nhập các chỉ số hóa lý mẫu nước hoặc chọn kịch bản mẫu có sẵn để mô hình phân tích tính uống được (Potability) và chỉ số WQI.
                            </p>
                        </div>
                    </div>

                    <!-- Preset Badges Quick Load -->
                    <div class="mt-6 pt-5 border-t border-slate-800/80">
                        <div class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <i data-lucide="zap" class="w-3.5 h-3.5 text-amber-400"></i>
                            <span>Nạp Nhanh Kịch Bản Mẫu Thử Nghiệm:</span>
                        </div>
                        <div class="flex flex-wrap gap-2.5">
                            ${this.config.presets.map(p => `
                                <button class="preset-pill flex items-center gap-2 pred-preset-btn" data-preset-id="${p.id}">
                                    <span class="w-2 h-2 rounded-full ${
                                        p.color === 'emerald' ? 'bg-emerald-400' : p.color === 'amber' ? 'bg-amber-400' : 'bg-rose-400'
                                    }"></span>
                                    <span>${p.name}</span>
                                    <span class="text-[10px] opacity-75 font-mono">(${p.badge})</span>
                                </button>
                            `).join('')}
                        </div>
                    </div>
                </div>

                <!-- Form Controls & Realtime Sliders -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <!-- Left: 9 Parameter Cards (8 Columns) -->
                    <div class="lg:col-span-8 space-y-4">
                        <!-- Sample Identifier -->
                        <div class="glass-card p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                            <label class="text-xs font-semibold text-slate-300 whitespace-nowrap flex items-center gap-2">
                                <i data-lucide="map-pin" class="w-4 h-4 text-cyan-400"></i>
                                Vị Trí / Tên Mẫu Nước:
                            </label>
                            <input type="text" id="sample-location-input" value="Mẫu nước xét nghiệm tại trạm" 
                                class="form-input flex-1 text-sm bg-slate-900/60 border-slate-700/80 focus:border-cyan-400">
                        </div>

                        <!-- 9 Parameters Grid -->
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4" id="parameters-container">
                            ${this.config.parameters.map(param => this.renderParamCard(param)).join('')}
                        </div>
                    </div>

                    <!-- Right: Live Indicator & Action Trigger (4 Columns) -->
                    <div class="lg:col-span-4 space-y-4">
                        <!-- Quick Metric Radar / Gauge Preview -->
                        <div class="glass-card p-6 sticky top-24">
                            <h3 class="text-base font-bold text-white flex items-center gap-2 mb-4">
                                <i data-lucide="cpu" class="w-4 h-4 text-cyan-400"></i>
                                Trạng Thái Đánh Giá Tức Thì
                            </h3>

                            <!-- WQI Live Gauge Circle -->
                            <div class="flex flex-col items-center justify-center py-4">
                                <div class="relative w-40 h-40 flex items-center justify-center">
                                    <svg class="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                                        <circle cx="50" cy="50" r="42" stroke="rgba(255, 255, 255, 0.08)" stroke-width="8" fill="transparent"/>
                                        <circle id="pred-gauge-circle" cx="50" cy="50" r="42" stroke="#06b6d4" stroke-width="8" 
                                            stroke-dasharray="264" stroke-dashoffset="66" stroke-linecap="round" fill="transparent"
                                            class="transition-all duration-500"/>
                                    </svg>
                                    <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
                                        <span class="text-3xl font-extrabold text-white font-mono" id="pred-live-wqi">78</span>
                                        <span class="text-[10px] uppercase font-bold text-slate-400 mt-0.5" id="pred-live-category">Tốt</span>
                                    </div>
                                </div>
                                <div class="text-center mt-2">
                                    <span class="text-xs text-slate-400">Chỉ số WQI ước tính tạm thời</span>
                                </div>
                            </div>

                            <!-- Summary Checklist -->
                            <div class="space-y-2 mt-4 pt-4 border-t border-slate-800 text-xs text-slate-300">
                                <div class="flex items-center justify-between">
                                    <span class="text-slate-400">Tổng số thông số nhập:</span>
                                    <span class="font-bold text-white font-mono">9 / 9 Đạt yêu cầu</span>
                                </div>
                                <div class="flex items-center justify-between">
                                    <span class="text-slate-400">Thông số vượt ngưỡng:</span>
                                    <span class="font-bold text-amber-400 font-mono" id="pred-violations-count">0 thông số</span>
                                </div>
                            </div>

                            <!-- Main AI Predict Action Button -->
                            <div class="mt-6 space-y-2">
                                <button id="run-ai-prediction-btn" class="btn btn-ai-predict w-full flex items-center justify-center gap-2 py-3.5 shadow-lg shadow-cyan-500/20">
                                    <i data-lucide="sparkles" class="w-5 h-5"></i>
                                    <span class="font-bold tracking-wide">PHÂN TÍCH BẰNG AI</span>
                                </button>
                                <button id="reset-prediction-form-btn" class="btn btn-secondary w-full text-xs py-2">
                                    <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
                                    <span>Khôi phục giá trị mặc định</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.initIcons();
        this.bindEvents();
        this.updateLiveEstimate();
    }

    renderParamCard(param) {
        const val = this.currentInputs[param.id] !== undefined ? this.currentInputs[param.id] : param.defaultVal;
        const isSafe = val >= param.safeMin && val <= param.safeMax;
        const statusClass = isSafe ? 'status-safe' : 'status-warning';

        return `
            <div class="param-card ${statusClass}" id="param-card-${param.id}">
                <div class="flex items-start justify-between gap-2 mb-2">
                    <div>
                        <div class="flex items-center gap-1.5">
                            <span class="text-sm font-bold text-white">${param.name}</span>
                            <span class="text-xs text-slate-400 font-mono">(${param.unit})</span>
                        </div>
                        <p class="text-[11px] text-slate-400 line-clamp-1 mt-0.5" title="${param.desc}">${param.desc}</p>
                    </div>
                    <div class="flex items-center gap-1">
                        <input type="number" 
                            id="input-num-${param.id}" 
                            data-param="${param.id}"
                            value="${val}" 
                            min="${param.min}" 
                            max="${param.max}" 
                            step="${param.step}"
                            class="w-20 px-2 py-1 text-right text-xs font-mono font-bold text-cyan-300 bg-slate-900 border border-slate-700 rounded focus:border-cyan-400 outline-none">
                    </div>
                </div>

                <!-- Slider Control -->
                <div class="mt-3">
                    <input type="range" 
                        id="input-slider-${param.id}" 
                        data-param="${param.id}"
                        value="${val}" 
                        min="${param.min}" 
                        max="${param.max}" 
                        step="${param.step}"
                        class="custom-slider">
                </div>

                <!-- Safe Range Guidance Markers -->
                <div class="flex items-center justify-between text-[10px] text-slate-400 font-mono mt-2">
                    <span>Min: ${param.min}</span>
                    <span class="text-emerald-400 font-semibold">Chuẩn an toàn: ${param.safeMin} - ${param.safeMax}</span>
                    <span>Max: ${param.max}</span>
                </div>
            </div>
        `;
    }

    initIcons() {
        if (window.lucide) {
            window.lucide.createIcons({ root: this.container });
        }
    }

    bindEvents() {
        // Preset Pill Click Handlers
        const presetButtons = this.container.querySelectorAll('.pred-preset-btn');
        presetButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const presetId = btn.getAttribute('data-preset-id');
                const preset = this.config.presets.find(p => p.id === presetId);
                if (preset) {
                    this.applyValues(preset.values);
                    const locInput = document.getElementById('sample-location-input');
                    if (locInput) locInput.value = preset.name;
                }
            });
        });

        // Synchronize Slider and Number Inputs
        this.config.parameters.forEach(param => {
            const numInput = document.getElementById(`input-num-${param.id}`);
            const sliderInput = document.getElementById(`input-slider-${param.id}`);

            if (numInput && sliderInput) {
                numInput.addEventListener('input', (e) => {
                    const val = parseFloat(e.target.value) || 0;
                    sliderInput.value = val;
                    this.currentInputs[param.id] = val;
                    this.updateParamStatus(param, val);
                    this.updateLiveEstimate();
                });

                sliderInput.addEventListener('input', (e) => {
                    const val = parseFloat(e.target.value) || 0;
                    numInput.value = val;
                    this.currentInputs[param.id] = val;
                    this.updateParamStatus(param, val);
                    this.updateLiveEstimate();
                });
            }
        });

        // Run AI Prediction Button Click
        const predictBtn = document.getElementById('run-ai-prediction-btn');
        if (predictBtn) {
            predictBtn.addEventListener('click', () => {
                this.executePrediction();
            });
        }

        // Reset Button
        const resetBtn = document.getElementById('reset-prediction-form-btn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                const defaultVals = {};
                this.config.parameters.forEach(p => defaultVals[p.id] = p.defaultVal);
                this.applyValues(defaultVals);
            });
        }
    }

    applyValues(values) {
        this.currentInputs = { ...values };
        this.config.parameters.forEach(param => {
            const val = values[param.id] !== undefined ? values[param.id] : param.defaultVal;
            const num = document.getElementById(`input-num-${param.id}`);
            const slider = document.getElementById(`input-slider-${param.id}`);
            if (num) num.value = val;
            if (slider) slider.value = val;
            this.updateParamStatus(param, val);
        });
        this.updateLiveEstimate();
    }

    updateParamStatus(param, val) {
        const card = document.getElementById(`param-card-${param.id}`);
        if (!card) return;

        card.classList.remove('status-safe', 'status-warning', 'status-danger');
        if (val < param.safeMin || val > param.safeMax) {
            const isDanger = val < (param.safeMin * 0.8) || val > (param.safeMax * 1.25);
            card.classList.add(isDanger ? 'status-danger' : 'status-warning');
        } else {
            card.classList.add('status-safe');
        }
    }

    updateLiveEstimate() {
        if (!window.waterAIEngine) return;

        const wqiResult = window.waterAIEngine.calculateWQI(this.currentInputs);
        const wqiEl = document.getElementById('pred-live-wqi');
        const catEl = document.getElementById('pred-live-category');
        const circle = document.getElementById('pred-gauge-circle');

        if (wqiEl) wqiEl.textContent = wqiResult.score;
        if (catEl) {
            catEl.textContent = wqiResult.category.split(' ')[0];
            catEl.style.color = wqiResult.color;
        }

        if (circle) {
            circle.style.stroke = wqiResult.color;
            // Chu vi hình tròn bán kính 42: 2 * Math.PI * 42 ≈ 264
            const offset = 264 - (wqiResult.score / 100) * 264;
            circle.style.strokeDashoffset = offset;
        }

        // Đếm vi phạm
        let violations = 0;
        this.config.parameters.forEach(p => {
            const v = this.currentInputs[p.id];
            if (v < p.safeMin || v > p.safeMax) violations++;
        });

        const violEl = document.getElementById('pred-violations-count');
        if (violEl) {
            violEl.textContent = violations === 0 ? '0 thông số (Tất cả đạt chuẩn)' : `${violations} thông số vi phạm`;
            violEl.className = violations === 0 ? 'font-bold text-emerald-400 font-mono' : 'font-bold text-rose-400 font-mono';
        }
    }

    executePrediction() {
        const btn = document.getElementById('run-ai-prediction-btn');
        if (!btn) return;

        // Visual loading state
        const originalContent = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = `
            <div class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            <span>Đang Chạy Mô Hình AI...</span>
        `;

        setTimeout(() => {
            btn.disabled = false;
            btn.innerHTML = originalContent;

            const locInput = document.getElementById('sample-location-input');
            const locationName = locInput ? locInput.value.trim() : 'Mẫu nước trực tiếp';

            // Gọi AI Engine
            const prediction = window.waterAIEngine.predict(this.currentInputs);
            prediction.locationName = locationName;

            // Lưu vào Store & LocalStorage
            this.store.setState({ lastPrediction: prediction });
            const updatedHistory = window.storageService.addRecord(prediction);
            this.store.setState({ history: updatedHistory });

            // Mở modal kết quả chi tiết
            if (window.resultModal) {
                window.resultModal.openWithRecord(prediction);
            }
        }, 600);
    }
}

window.predictionViewComponent = new PredictionViewComponent();
