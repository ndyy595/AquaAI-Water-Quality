/**
 * PREDICTIONVIEW.JS - Kết nối form/nút phân tích với FastAPI /api/predict
 */
(function () {
    function collectPredictionFormValues(rootEl = document) {
        const params = (window.WATER_CONFIG && window.WATER_CONFIG.parameters) || [];
        const values = {};
        const errors = [];

        params.forEach((p) => {
            const input = rootEl.querySelector(`#${p.id}`) || document.getElementById(p.id);
            const raw = input ? String(input.value).trim() : "";
            const num = raw === "" ? NaN : Number(raw.replace(",", "."));

            let errMsg = "";
            if (raw === "" || !Number.isFinite(num)) {
                errMsg = `${p.name} phải là một số hợp lệ (không để trống hoặc NaN).`;
            } else if (p.id === "ph" && (num < 0 || num > 14)) {
                errMsg = `${p.name} phải nằm trong khoảng 0 – 14 (đã nhập: ${num}).`;
            } else if (num < 0) {
                errMsg = `${p.name} không được là số âm (đã nhập: ${num}).`;
            }

            if (errMsg) {
                errors.push({ id: p.id, message: errMsg });
                if (input) input.classList.add("border-rose-500");
            } else {
                if (input) input.classList.remove("border-rose-500");
                values[p.id] = num;
            }
        });

        const stationSelect = rootEl.querySelector("#station-select, #stationId, [name='station_id']");
        const stationId = stationSelect && stationSelect.value ? stationSelect.value : "STN-01";

        return { values, stationId, errors };
    }

    function showFormValidationErrors(rootEl, errors) {
        let errorBox = rootEl.querySelector("#prediction-validation-error");
        if (!errors || errors.length === 0) {
            if (errorBox) errorBox.remove();
            return;
        }

        if (!errorBox) {
            const form = rootEl.querySelector("#prediction-form, form") || rootEl;
            errorBox = document.createElement("div");
            errorBox.id = "prediction-validation-error";
            errorBox.className = "p-3 rounded-lg bg-rose-500/10 border border-rose-500/40 text-rose-200 text-sm";
            form.prepend(errorBox);
        }

        errorBox.innerHTML =
            `<div class="font-semibold mb-1">Dữ liệu đầu vào chưa hợp lệ (${errors.length} lỗi):</div>` +
            errors.map((e) => `<div>• ${e.message}</div>`).join("");
        const firstInvalid = rootEl.querySelector(`#${errors[0].id}`) || document.getElementById(errors[0].id);
        if (firstInvalid) firstInvalid.focus();
    }

    function openPredictionModal(result) {
        if (window.ResultModal && typeof window.ResultModal.open === "function") {
            window.ResultModal.open(result);
        } else if (typeof window.openResultModal === "function") {
            window.openResultModal(result);
        } else if (typeof window.renderResultModal === "function") {
            window.renderResultModal(result);
        }
    }

    async function runPredictionAndShowModal(rootEl = document, overrideValues = null) {
        if (!window.AIEngine || typeof window.AIEngine.predictWaterQuality !== "function") {
            console.error("[AquaAI] AIEngine.predictWaterQuality chưa khả dụng.");
            return null;
        }

        const collected = collectPredictionFormValues(rootEl);
        if (collected.errors && collected.errors.length > 0 && !overrideValues) {
            showFormValidationErrors(rootEl, collected.errors);
            console.warn("[AquaAI] Dữ liệu đầu vào không hợp lệ:", collected.errors);
            return null;
        }
        showFormValidationErrors(rootEl, []);

        const values = Object.assign({}, collected.values, overrideValues || {});
        const result = await window.AIEngine.predictWaterQuality(values, {
            stationId: collected.stationId
        });

        if (window.AppState && typeof window.AppState.setLastPrediction === "function") {
            window.AppState.setLastPrediction(result);
        }

        openPredictionModal(result);
        return result;
    }

    async function handlePredictionSubmit(event, rootEl = document) {
        if (event && typeof event.preventDefault === "function") {
            event.preventDefault();
        }
        if (event && typeof event.stopImmediatePropagation === "function") {
            event.stopImmediatePropagation();
        }

        const submitBtn =
            (event && event.target && event.target.closest?.("button, [role='button']")) ||
            (event && event.currentTarget && event.currentTarget.querySelector?.("button[type='submit']")) ||
            rootEl.querySelector("#btn-predict, #run-prediction-btn, [data-action='predict'], button[type='submit']");

        const originalText = submitBtn ? submitBtn.innerHTML : "";
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = "Đang phân tích AI...";
        }

        try {
            return await runPredictionAndShowModal(rootEl);
        } catch (err) {
            console.error("[AquaAI] Lỗi khi chạy dự đoán:", err);
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            }
        }
    }

    function bindPredictionFormEvents(containerEl = document) {
        const form = containerEl.querySelector("#prediction-form, form");
        if (form && !form.dataset.apiBound) {
            form.dataset.apiBound = "1";
            form.addEventListener("submit", (e) => handlePredictionSubmit(e, containerEl), true);
        }

        const buttons = containerEl.querySelectorAll(
            "#btn-predict, #run-prediction-btn, [data-action='predict'], button[type='submit']"
        );
        buttons.forEach((btn) => {
            if (!btn.dataset.apiBound) {
                btn.dataset.apiBound = "1";
                btn.addEventListener("click", (e) => handlePredictionSubmit(e, containerEl), true);
            }
        });
    }

    function render(container) {
        const target = container || document.getElementById("view-prediction") || document;
        if (!target) return;

        if (!target.innerHTML.trim()) {
            const params = (window.WATER_CONFIG && window.WATER_CONFIG.parameters) || [];
            const inputsHtml = params.map((p) => `
                <label class="block text-sm">
                    <span class="text-slate-300">${p.name} (${p.unit})</span>
                    <input id="${p.id}" name="${p.id}" type="number" min="0" ${p.id === "ph" ? 'max="14"' : ""} step="${p.step || "any"}" value="${p.defaultVal}"
                        class="mt-1 w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-slate-100" />
                </label>
            `).join("");

            target.innerHTML = `
                <form id="prediction-form" novalidate class="space-y-4 p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">${inputsHtml}</div>
                    <button id="btn-predict" type="submit"
                        class="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400">
                        Phân Tích AI Ngay
                    </button>
                </form>
            `;
        }

        bindPredictionFormEvents(target);
    }

    window.PredictionView = Object.assign(window.PredictionView || {}, {
        render,
        bindEvents: bindPredictionFormEvents,
        submitPrediction: handlePredictionSubmit,
        runPrediction: runPredictionAndShowModal
    });

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
            bindPredictionFormEvents(document.getElementById("view-prediction") || document);
        });
    } else {
        bindPredictionFormEvents(document.getElementById("view-prediction") || document);
    }
})();