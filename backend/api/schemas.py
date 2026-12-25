from typing import Any, Literal

from pydantic import BaseModel, Field


class WaterSampleInput(BaseModel):
    ph: float = Field(..., ge=0, le=14, description="Độ pH (0 - 14)")
    hardness: float = Field(..., ge=0, description="Độ cứng Hardness (mg/L CaCO3)")
    solids: float = Field(..., ge=0, description="Tổng chất rắn hòa tan TDS / Solids (ppm)")
    chloramines: float = Field(..., ge=0, description="Clo / Chloramines (ppm)")
    sulfate: float = Field(..., ge=0, description="Sulfate SO4 (mg/L)")
    conductivity: float = Field(..., ge=0, description="Độ dẫn điện Conductivity (µS/cm)")
    organic_carbon: float = Field(..., ge=0, description="Carbon hữu cơ TOC (ppm)")
    trihalomethanes: float = Field(..., ge=0, description="Trihalomethanes THMs (µg/L)")
    turbidity: float = Field(..., ge=0, description="Độ đục Turbidity (NTU)")
    station_id: str | None = Field(default=None, description="Mã mẫu (tùy chọn)")


class ParameterWarning(BaseModel):
    parameter: str
    value: float
    message: str


class PredictionResponse(BaseModel):
    id: int | None = Field(default=None, description="ID bản ghi lịch sử trong SQLite")
    created_at: str | None = Field(default=None, description="Thời gian lưu bản ghi")
    potability: int | None = Field(
        default=None,
        description="Nhãn dự đoán từ mô hình ML (1 = Uống được, 0 = Không đạt chuẩn)",
    )
    ml_label: str | None = Field(
        default=None,
        description="Kết luận riêng của mô hình ML (tách biệt với đối chiếu QCVN)",
    )
    qcvn_passed: bool | None = Field(
        default=None,
        description="Kết quả đối chiếu riêng theo ngưỡng QCVN 01-1:2018/BYT",
    )
    status: str
    confidence: float | None = None
    warnings: list[ParameterWarning] = []
    recommendation: str


class PredictionHistoryItem(BaseModel):
    id: int
    created_at: str
    ph: float
    hardness: float
    solids: float
    chloramines: float
    sulfate: float
    conductivity: float
    organic_carbon: float
    trihalomethanes: float
    turbidity: float
    potability: int | None = None
    status: str
    confidence: float | None = None
    warnings: list[ParameterWarning] = []
    recommendation: str
    source: str = "single"
    batch_id: str | None = None


class DeleteHistoryResponse(BaseModel):
    deleted: bool
    id: int | None = None
    deleted_count: int | None = None
    message: str


# --- BATCH SCHEMAS ---

class BatchAnalyzeRequest(BaseModel):
    filename: str = Field(default="batch.csv", description="Tên file CSV tải lên")
    csv_content: str = Field(..., min_length=1, description="Nội dung văn bản UTF-8 của file CSV")
    save_to_history: bool = Field(
        default=True,
        description="Lưu các mẫu hợp lệ vào bảng lịch sử SQLite (predictions)",
    )


class BatchRowError(BaseModel):
    row_number: int = Field(..., description="Số dòng trong file CSV (tính từ dòng 1 là tiêu đề)")
    sample_label: str | None = None
    errors: list[str]


class BatchRowResult(BaseModel):
    stt: int
    row_number: int
    sample_label: str | None = None
    history_id: int | None = None
    created_at: str | None = None
    ph: float
    hardness: float
    solids: float
    chloramines: float
    sulfate: float
    conductivity: float
    organic_carbon: float
    trihalomethanes: float
    turbidity: float
    potability: int
    ml_label: str
    confidence: float | None = None
    qcvn_passed: bool
    qcvn_warning_count: int
    warnings: list[ParameterWarning] = []
    status: str
    recommendation: str


class BatchSummary(BaseModel):
    batch_id: str
    filename: str
    total_rows: int
    valid_rows: int
    invalid_rows: int
    ml_potable_count: int
    ml_non_potable_count: int
    qcvn_pass_count: int
    qcvn_fail_count: int
    saved_to_history: bool


class BatchAnalyzeResponse(BaseModel):
    summary: BatchSummary
    results: list[BatchRowResult]
    errors: list[BatchRowError]


class BatchExportRequest(BaseModel):
    filename: str = Field(default="ket_qua_batch.xlsx")
    rows: list[BatchRowResult]


# --- ALERTS SCHEMAS ---

AlertLevel = Literal["info", "warning", "critical"]


class AlertCreateRequest(BaseModel):
    level: AlertLevel = "info"
    category: str = Field(default="system", max_length=50)
    title: str = Field(..., min_length=1, max_length=200)
    message: str = Field(..., min_length=1, max_length=2000)
    metadata: dict[str, Any] = Field(default_factory=dict)


class AlertItem(BaseModel):
    id: int
    created_at: str
    level: str
    category: str
    title: str
    message: str
    is_read: bool
    metadata: dict[str, Any] = Field(default_factory=dict)


class AlertListResponse(BaseModel):
    items: list[AlertItem]
    total: int
    unread_count: int


class AlertUpdateReadRequest(BaseModel):
    is_read: bool = True
