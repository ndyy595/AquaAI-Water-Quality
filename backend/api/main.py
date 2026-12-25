from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from api.database import (
    DB_PATH,
    clear_alerts,
    clear_prediction_history,
    delete_alert,
    delete_prediction,
    get_alerts,
    get_prediction_history,
    get_unread_alert_count,
    init_db,
    insert_alert,
    insert_prediction,
    insert_predictions_batch,
    mark_all_alerts_read,
    set_alert_read_status,
)
from api.schemas import (
    AlertCreateRequest,
    AlertItem,
    AlertListResponse,
    AlertUpdateReadRequest,
    BatchAnalyzeRequest,
    BatchAnalyzeResponse,
    BatchExportRequest,
    BatchRowResult,
    BatchSummary,
    DeleteHistoryResponse,
    PredictionHistoryItem,
    PredictionResponse,
    WaterSampleInput,
)
from api.services.batch_service import (
    build_sample_csv_bytes,
    build_xlsx_bytes,
    evaluate_prediction_outcome,
    make_batch_id,
    parse_and_validate_csv,
)
from api.services.ml_service import ml_service


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Water Quality ML API",
    description="Backend phân tích chất lượng nước (nhập tay & CSV Batch), Trung tâm cảnh báo & lưu lịch sử SQLite",
    version="0.5.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://localhost:8081",
        "http://127.0.0.1:8081",
        "null",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def health_check():
    return {
        "status": "ok",
        "message": "Water Quality ML API is running",
        "model_loaded": ml_service.is_ready,
        "feature_columns": ml_service.feature_columns,
        "database_path": str(DB_PATH),
    }


@app.get("/api/model-info")
def get_model_info():
    if not ml_service.is_ready:
        return {
            "model_loaded": False,
            "feature_columns": ml_service.feature_columns,
            "metrics": None,
        }
    return {
        "model_loaded": True,
        "best_model": ml_service.metrics.get("best_model") if ml_service.metrics else None,
        "feature_columns": ml_service.feature_columns,
        "target_column": ml_service.metrics.get("target_column") if ml_service.metrics else "Potability",
        "metrics": ml_service.metrics,
    }


@app.post("/api/predict", response_model=PredictionResponse)
def predict_water_quality(sample: WaterSampleInput):
    if not ml_service.is_ready:
        raise HTTPException(
            status_code=503,
            detail="Mô hình học máy chưa sẵn sàng. Hãy chạy 'python -m ml.train' trước.",
        )

    sample_dict = sample.model_dump()
    pred_label, confidence = ml_service.predict(sample_dict)
    outcome = evaluate_prediction_outcome(sample_dict, pred_label)

    saved = insert_prediction(
        sample_dict=sample_dict,
        potability=pred_label,
        status=outcome["status"],
        confidence=confidence,
        warnings=outcome["warnings"],
        recommendation=outcome["recommendation"],
        source="single",
    )

    # Tạo cảnh báo tự động trong Trung tâm cảnh báo (tách biệt ML và QCVN)
    conf_pct = f"{round(confidence * 100, 1)}%" if confidence is not None else "N/A"
    qcvn_summary = (
        "Đạt" if outcome["qcvn_passed"] else f"Vượt {len(outcome['warnings'])} chỉ số"
    )
    if pred_label == 0:
        insert_alert(
            level="critical",
            category="ml_result",
            title=f"Mẫu #{saved['id']} không đạt chuẩn theo mô hình ML",
            message=(
                f"Dự đoán ML: Potability = 0 (Độ tin cậy: {conf_pct}) | "
                f"pH={sample.ph}, Độ đục={sample.turbidity} NTU, TDS={sample.solids} ppm. "
                f"Đối chiếu QCVN: {qcvn_summary}."
            ),
            metadata={"prediction_id": saved["id"], "potability": pred_label, "source": "single"},
        )
    elif not outcome["qcvn_passed"]:
        insert_alert(
            level="warning",
            category="analysis",
            title=f"Mẫu #{saved['id']} đạt ML nhưng vượt ngưỡng QCVN",
            message=(
                f"Dự đoán ML: Potability = 1 (Độ tin cậy: {conf_pct}) nhưng phát hiện "
                f"{len(outcome['warnings'])} chỉ số vượt ngưỡng QCVN 01-1:2018/BYT."
            ),
            metadata={"prediction_id": saved["id"], "potability": pred_label, "source": "single"},
        )
    else:
        insert_alert(
            level="info",
            category="analysis",
            title=f"Phân tích mẫu #{saved['id']} thành công — Đạt chuẩn",
            message=(
                f"Dự đoán ML: Potability = 1 (Độ tin cậy: {conf_pct}) và cả 9 chỉ số "
                "đều nằm trong ngưỡng tham chiếu QCVN 01-1:2018/BYT."
            ),
            metadata={"prediction_id": saved["id"], "potability": pred_label, "source": "single"},
        )

    return PredictionResponse(
        id=saved["id"],
        created_at=saved["created_at"],
        potability=pred_label,
        ml_label=outcome["ml_label"],
        qcvn_passed=outcome["qcvn_passed"],
        status=outcome["status"],
        confidence=confidence,
        warnings=outcome["warnings"],
        recommendation=outcome["recommendation"],
    )


# --- BATCH ENDPOINTS ---

@app.get("/api/batch/sample-csv")
def download_sample_csv():
    content = build_sample_csv_bytes()
    return Response(
        content=content,
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="mau_phan_tich_chat_luong_nuoc.csv"',
        },
    )


@app.post("/api/batch", response_model=BatchAnalyzeResponse)
def analyze_batch_csv(request: BatchAnalyzeRequest):
    if not ml_service.is_ready:
        insert_alert(
            level="critical",
            category="csv",
            title="Phân tích hàng loạt thất bại",
            message="Mô hình ML chưa sẵn sàng trên máy chủ. Vui lòng huấn luyện mô hình trước.",
            metadata={"filename": request.filename},
        )
        raise HTTPException(
            status_code=503,
            detail="Mô hình học máy chưa sẵn sàng. Hãy chạy 'python -m ml.train' trước.",
        )

    try:
        valid_entries, row_errors, total_rows = parse_and_validate_csv(request.csv_content)
    except ValueError as exc:
        insert_alert(
            level="warning",
            category="csv",
            title=f"File CSV không hợp lệ: {request.filename}",
            message=str(exc),
            metadata={"filename": request.filename},
        )
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if not valid_entries:
        insert_alert(
            level="warning",
            category="csv",
            title=f"Không có mẫu hợp lệ trong {request.filename}",
            message=f"Tất cả {total_rows} dòng dữ liệu đều có lỗi định dạng hoặc nằm ngoài phạm vi hợp lệ.",
            metadata={"filename": request.filename, "invalid_rows": len(row_errors)},
        )
        raise HTTPException(
            status_code=400,
            detail=f"Không có dòng dữ liệu hợp lệ nào trong file ({len(row_errors)} dòng lỗi).",
        )

    batch_id = make_batch_id()
    samples = [entry["sample"] for entry in valid_entries]
    ml_outputs = ml_service.predict_batch(samples)

    prepared_records = []
    outcomes = []
    ml_potable_count = 0
    ml_non_potable_count = 0
    qcvn_pass_count = 0
    qcvn_fail_count = 0

    for entry, (pred_label, confidence) in zip(valid_entries, ml_outputs):
        outcome = evaluate_prediction_outcome(entry["sample"], pred_label)
        outcomes.append((pred_label, confidence, outcome))

        if pred_label == 1:
            ml_potable_count += 1
        else:
            ml_non_potable_count += 1

        if outcome["qcvn_passed"]:
            qcvn_pass_count += 1
        else:
            qcvn_fail_count += 1

        prepared_records.append(
            {
                "sample": entry["sample"],
                "potability": pred_label,
                "status": outcome["status"],
                "confidence": confidence,
                "warnings": outcome["warnings"],
                "recommendation": outcome["recommendation"],
                "source": "batch",
                "batch_id": batch_id,
            }
        )

    saved_meta = (
        insert_predictions_batch(prepared_records)
        if request.save_to_history
        else [{"id": None, "created_at": None} for _ in prepared_records]
    )

    results: list[BatchRowResult] = []
    non_potable_items: list[BatchRowResult] = []

    for idx, (entry, (pred_label, confidence, outcome), saved) in enumerate(
        zip(valid_entries, outcomes, saved_meta), start=1
    ):
        s = entry["sample"]
        item = BatchRowResult(
            stt=idx,
            row_number=entry["row_number"],
            sample_label=entry["sample_label"],
            history_id=saved["id"],
            created_at=saved["created_at"],
            ph=s["ph"],
            hardness=s["hardness"],
            solids=s["solids"],
            chloramines=s["chloramines"],
            sulfate=s["sulfate"],
            conductivity=s["conductivity"],
            organic_carbon=s["organic_carbon"],
            trihalomethanes=s["trihalomethanes"],
            turbidity=s["turbidity"],
            potability=pred_label,
            ml_label=outcome["ml_label"],
            confidence=confidence,
            qcvn_passed=outcome["qcvn_passed"],
            qcvn_warning_count=len(outcome["warnings"]),
            warnings=outcome["warnings"],
            status=outcome["status"],
            recommendation=outcome["recommendation"],
        )
        results.append(item)
        if pred_label == 0:
            non_potable_items.append(item)

    # Ghi nhận cảnh báo từ quá trình phân tích Batch
    if row_errors:
        preview = "; ".join(
            f"Dòng {e.row_number}: {', '.join(e.errors)}" for e in row_errors[:3]
        )
        more = f" (+{len(row_errors) - 3} dòng lỗi khác)" if len(row_errors) > 3 else ""
        insert_alert(
            level="warning",
            category="csv",
            title=f"File {request.filename} có {len(row_errors)} dòng lỗi đã bỏ qua",
            message=f"{preview}{more}",
            metadata={"batch_id": batch_id, "invalid_rows": len(row_errors)},
        )

    if non_potable_items:
        insert_alert(
            level="critical",
            category="ml_result",
            title=f"Batch {batch_id}: phát hiện {len(non_potable_items)}/{len(results)} mẫu ML không đạt chuẩn",
            message=(
                f"File '{request.filename}': {ml_potable_count} mẫu đạt ML, "
                f"{ml_non_potable_count} mẫu không đạt ML. "
                f"(Đối chiếu QCVN: {qcvn_pass_count} đạt, {qcvn_fail_count} vượt ngưỡng)."
            ),
            metadata={
                "batch_id": batch_id,
                "filename": request.filename,
                "ml_non_potable_count": ml_non_potable_count,
            },
        )
        # Lưu chi tiết từng mẫu lỗi nếu ít mẫu, tránh làm ngập bảng cảnh báo với file rất lớn
        max_detail_alerts = 10 if len(non_potable_items) <= 10 else 5
        for bad in non_potable_items[:max_detail_alerts]:
            label = bad.sample_label or f"Dòng {bad.row_number}"
            conf_text = f"{round(bad.confidence * 100, 1)}%" if bad.confidence is not None else "N/A"
            insert_alert(
                level="critical",
                category="ml_result",
                title=f"[{batch_id}] {label} — Không đạt chuẩn (ML)",
                message=(
                    f"pH={bad.ph}, Độ đục={bad.turbidity} NTU, TDS={bad.solids} ppm | "
                    f"Độ tin cậy ML: {conf_text}."
                ),
                metadata={"batch_id": batch_id, "row_number": bad.row_number, "sample_label": label},
            )
    else:
        insert_alert(
            level="info",
            category="analysis",
            title=f"Phân tích Batch {batch_id} thành công",
            message=(
                f"File '{request.filename}': cả {len(results)} mẫu hợp lệ đều đạt ML (Potability = 1). "
                f"(Đối chiếu QCVN: {qcvn_pass_count} đạt, {qcvn_fail_count} vượt ngưỡng)."
            ),
            metadata={"batch_id": batch_id, "filename": request.filename},
        )

    return BatchAnalyzeResponse(
        summary=BatchSummary(
            batch_id=batch_id,
            filename=request.filename,
            total_rows=total_rows,
            valid_rows=len(results),
            invalid_rows=len(row_errors),
            ml_potable_count=ml_potable_count,
            ml_non_potable_count=ml_non_potable_count,
            qcvn_pass_count=qcvn_pass_count,
            qcvn_fail_count=qcvn_fail_count,
            saved_to_history=request.save_to_history,
        ),
        results=results,
        errors=row_errors,
    )


@app.post("/api/batch/export-xlsx")
def export_batch_xlsx(request: BatchExportRequest):
    if not request.rows:
        raise HTTPException(status_code=400, detail="Không có dữ liệu để xuất Excel.")
    xlsx_bytes = build_xlsx_bytes(request.rows)
    safe_name = request.filename.strip() or "ket_qua_batch.xlsx"
    if not safe_name.lower().endswith(".xlsx"):
        safe_name += ".xlsx"
    return Response(
        content=xlsx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}"'},
    )


# --- HISTORY ENDPOINTS ---

@app.get("/api/history", response_model=list[PredictionHistoryItem])
def list_history(
    limit: int = Query(default=20, ge=1, le=200, description="Số bản ghi tối đa trả về"),
):
    return get_prediction_history(limit=limit)


@app.delete("/api/history/{prediction_id}", response_model=DeleteHistoryResponse)
def delete_history_item(prediction_id: int):
    deleted = delete_prediction(prediction_id)
    if not deleted:
        raise HTTPException(
            status_code=404,
            detail=f"Không tìm thấy bản ghi lịch sử có id = {prediction_id}.",
        )
    return DeleteHistoryResponse(
        deleted=True,
        id=prediction_id,
        message=f"Đã xóa bản ghi lịch sử #{prediction_id}.",
    )


@app.delete("/api/history", response_model=DeleteHistoryResponse)
def delete_all_history():
    count = clear_prediction_history()
    return DeleteHistoryResponse(
        deleted=True,
        deleted_count=count,
        message=f"Đã xóa toàn bộ {count} bản ghi lịch sử.",
    )


# --- ALERTS ENDPOINTS ---

@app.get("/api/alerts", response_model=AlertListResponse)
def list_alerts(
    level: str | None = Query(default=None, description="Lọc theo mức độ: info | warning | critical"),
    is_read: bool | None = Query(default=None, description="Lọc theo trạng thái đã đọc"),
    limit: int = Query(default=100, ge=1, le=500),
):
    items = get_alerts(level=level, is_read=is_read, limit=limit)
    unread_count = get_unread_alert_count()
    return AlertListResponse(items=items, total=len(items), unread_count=unread_count)


@app.post("/api/alerts", response_model=AlertItem)
def create_alert(request: AlertCreateRequest):
    return insert_alert(
        level=request.level,
        category=request.category,
        title=request.title,
        message=request.message,
        metadata=request.metadata,
    )


@app.patch("/api/alerts/read-all")
def mark_all_read():
    updated = mark_all_alerts_read()
    return {"updated_count": updated, "unread_count": get_unread_alert_count()}


@app.patch("/api/alerts/{alert_id}/read", response_model=AlertItem)
def update_alert_read(alert_id: int, request: AlertUpdateReadRequest):
    updated = set_alert_read_status(alert_id, is_read=request.is_read)
    if updated is None:
        raise HTTPException(
            status_code=404,
            detail=f"Không tìm thấy cảnh báo có id = {alert_id}.",
        )
    return updated


@app.delete("/api/alerts/{alert_id}", response_model=DeleteHistoryResponse)
def delete_single_alert(alert_id: int):
    deleted = delete_alert(alert_id)
    if not deleted:
        raise HTTPException(
            status_code=404,
            detail=f"Không tìm thấy cảnh báo có id = {alert_id}.",
        )
    return DeleteHistoryResponse(
        deleted=True,
        id=alert_id,
        message=f"Đã xóa cảnh báo #{alert_id}.",
    )


@app.delete("/api/alerts", response_model=DeleteHistoryResponse)
def delete_all_alerts():
    count = clear_alerts()
    return DeleteHistoryResponse(
        deleted=True,
        deleted_count=count,
        message=f"Đã xóa toàn bộ {count} cảnh báo.",
    )
