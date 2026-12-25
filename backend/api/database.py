import json
import sqlite3
from pathlib import Path
from typing import Any

BASE_DIR = Path(__file__).resolve().parents[1]  # trỏ tới thư mục backend/
DATA_DIR = BASE_DIR / "data"
DB_PATH = DATA_DIR / "water_quality.db"


def get_connection() -> sqlite3.Connection:
    """Mở kết nối SQLite tới backend/data/water_quality.db (tự tạo thư mục nếu chưa có)."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Khởi tạo bảng predictions và alerts nếu chưa tồn tại (tự nâng cấp cột cũ an toàn)."""
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS predictions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
                ph REAL NOT NULL,
                hardness REAL NOT NULL,
                solids REAL NOT NULL,
                chloramines REAL NOT NULL,
                sulfate REAL NOT NULL,
                conductivity REAL NOT NULL,
                organic_carbon REAL NOT NULL,
                trihalomethanes REAL NOT NULL,
                turbidity REAL NOT NULL,
                potability INTEGER,
                status TEXT NOT NULL,
                confidence REAL,
                warnings_json TEXT NOT NULL DEFAULT '[]',
                recommendation TEXT NOT NULL,
                source TEXT NOT NULL DEFAULT 'single',
                batch_id TEXT
            )
            """
        )

        # Nâng cấp schema cũ nếu bảng predictions đã tồn tại từ phiên bản trước
        existing_cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(predictions)").fetchall()
        }
        if "source" not in existing_cols:
            conn.execute(
                "ALTER TABLE predictions ADD COLUMN source TEXT NOT NULL DEFAULT 'single'"
            )
        if "batch_id" not in existing_cols:
            conn.execute("ALTER TABLE predictions ADD COLUMN batch_id TEXT")

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
                level TEXT NOT NULL,
                category TEXT NOT NULL,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                is_read INTEGER NOT NULL DEFAULT 0,
                metadata_json TEXT NOT NULL DEFAULT '{}'
            )
            """
        )
        conn.commit()


def _serialize_warnings(warnings: list[Any]) -> str:
    items = []
    for w in warnings:
        if hasattr(w, "model_dump"):
            items.append(w.model_dump())
        elif isinstance(w, dict):
            items.append(w)
        else:
            items.append({"parameter": "unknown", "value": 0.0, "message": str(w)})
    return json.dumps(items, ensure_ascii=False)


def _row_to_prediction_dict(row: sqlite3.Row) -> dict[str, Any]:
    raw_warnings = row["warnings_json"] or "[]"
    try:
        warnings = json.loads(raw_warnings)
        if not isinstance(warnings, list):
            warnings = []
    except json.JSONDecodeError:
        warnings = []

    keys = set(row.keys())
    return {
        "id": row["id"],
        "created_at": row["created_at"],
        "ph": row["ph"],
        "hardness": row["hardness"],
        "solids": row["solids"],
        "chloramines": row["chloramines"],
        "sulfate": row["sulfate"],
        "conductivity": row["conductivity"],
        "organic_carbon": row["organic_carbon"],
        "trihalomethanes": row["trihalomethanes"],
        "turbidity": row["turbidity"],
        "potability": row["potability"],
        "status": row["status"],
        "confidence": row["confidence"],
        "warnings": warnings,
        "recommendation": row["recommendation"],
        "source": row["source"] if "source" in keys else "single",
        "batch_id": row["batch_id"] if "batch_id" in keys else None,
    }


def _row_to_alert_dict(row: sqlite3.Row) -> dict[str, Any]:
    raw_meta = row["metadata_json"] or "{}"
    try:
        metadata = json.loads(raw_meta)
        if not isinstance(metadata, dict):
            metadata = {}
    except json.JSONDecodeError:
        metadata = {}

    return {
        "id": row["id"],
        "created_at": row["created_at"],
        "level": row["level"],
        "category": row["category"],
        "title": row["title"],
        "message": row["message"],
        "is_read": bool(row["is_read"]),
        "metadata": metadata,
    }


def insert_prediction(
    sample_dict: dict[str, Any],
    potability: int | None,
    status: str,
    confidence: float | None,
    warnings: list[Any],
    recommendation: str,
    source: str = "single",
    batch_id: str | None = None,
) -> dict[str, Any]:
    """Lưu một lần dự đoán vào bảng predictions và trả về id, created_at."""
    warnings_json = _serialize_warnings(warnings)

    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO predictions (
                ph, hardness, solids, chloramines, sulfate,
                conductivity, organic_carbon, trihalomethanes, turbidity,
                potability, status, confidence, warnings_json, recommendation,
                source, batch_id
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                float(sample_dict["ph"]),
                float(sample_dict["hardness"]),
                float(sample_dict["solids"]),
                float(sample_dict["chloramines"]),
                float(sample_dict["sulfate"]),
                float(sample_dict["conductivity"]),
                float(sample_dict["organic_carbon"]),
                float(sample_dict["trihalomethanes"]),
                float(sample_dict["turbidity"]),
                int(potability) if potability is not None else None,
                status,
                float(confidence) if confidence is not None else None,
                warnings_json,
                recommendation,
                source,
                batch_id,
            ),
        )
        new_id = int(cursor.lastrowid)
        conn.commit()

        row = conn.execute(
            "SELECT id, created_at FROM predictions WHERE id = ?",
            (new_id,),
        ).fetchone()

    return {
        "id": row["id"],
        "created_at": row["created_at"],
    }


def insert_predictions_batch(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Lưu nhiều bản ghi dự đoán Batch trong một transaction và trả về danh sách {id, created_at}."""
    if not records:
        return []

    saved: list[dict[str, Any]] = []
    with get_connection() as conn:
        for rec in records:
            sample = rec["sample"]
            warnings_json = _serialize_warnings(rec.get("warnings", []))
            cursor = conn.execute(
                """
                INSERT INTO predictions (
                    ph, hardness, solids, chloramines, sulfate,
                    conductivity, organic_carbon, trihalomethanes, turbidity,
                    potability, status, confidence, warnings_json, recommendation,
                    source, batch_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    float(sample["ph"]),
                    float(sample["hardness"]),
                    float(sample["solids"]),
                    float(sample["chloramines"]),
                    float(sample["sulfate"]),
                    float(sample["conductivity"]),
                    float(sample["organic_carbon"]),
                    float(sample["trihalomethanes"]),
                    float(sample["turbidity"]),
                    int(rec["potability"]) if rec.get("potability") is not None else None,
                    rec["status"],
                    float(rec["confidence"]) if rec.get("confidence") is not None else None,
                    warnings_json,
                    rec["recommendation"],
                    rec.get("source", "batch"),
                    rec.get("batch_id"),
                ),
            )
            saved.append({"id": int(cursor.lastrowid)})

        conn.commit()

        if saved:
            ids = [s["id"] for s in saved]
            placeholders = ",".join("?" for _ in ids)
            rows = conn.execute(
                f"SELECT id, created_at FROM predictions WHERE id IN ({placeholders})",
                ids,
            ).fetchall()
            time_map = {row["id"]: row["created_at"] for row in rows}
            for s in saved:
                s["created_at"] = time_map.get(s["id"], "")

    return saved


def get_prediction_history(limit: int = 20) -> list[dict[str, Any]]:
    """Lấy danh sách lịch sử phân tích mới nhất trước."""
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT * FROM predictions
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    return [_row_to_prediction_dict(row) for row in rows]


def delete_prediction(prediction_id: int) -> bool:
    """Xóa một bản ghi lịch sử theo id. Trả về True nếu có dòng bị xóa."""
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM predictions WHERE id = ?",
            (prediction_id,),
        )
        conn.commit()
        return cursor.rowcount > 0


def clear_prediction_history() -> int:
    """Xóa toàn bộ lịch sử phân tích. Trả về số bản ghi đã xóa."""
    with get_connection() as conn:
        cursor = conn.execute("DELETE FROM predictions")
        conn.commit()
        return int(cursor.rowcount)


# --- ALERTS CRUD ---

def insert_alert(
    level: str,
    category: str,
    title: str,
    message: str,
    metadata: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Tạo một cảnh báo mới trong bảng alerts."""
    safe_level = level if level in ("info", "warning", "critical") else "info"
    meta_json = json.dumps(metadata or {}, ensure_ascii=False)

    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO alerts (level, category, title, message, is_read, metadata_json)
            VALUES (?, ?, ?, ?, 0, ?)
            """,
            (safe_level, category, title, message, meta_json),
        )
        new_id = int(cursor.lastrowid)
        conn.commit()
        row = conn.execute("SELECT * FROM alerts WHERE id = ?", (new_id,)).fetchone()
    return _row_to_alert_dict(row)


def get_alerts(
    level: str | None = None,
    is_read: bool | None = None,
    limit: int = 100,
) -> list[dict[str, Any]]:
    """Lấy danh sách cảnh báo mới nhất trước, hỗ trợ lọc theo mức độ và trạng thái đã đọc."""
    clauses = []
    params: list[Any] = []

    if level in ("info", "warning", "critical"):
        clauses.append("level = ?")
        params.append(level)
    if is_read is not None:
        clauses.append("is_read = ?")
        params.append(1 if is_read else 0)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    params.append(limit)

    with get_connection() as conn:
        rows = conn.execute(
            f"SELECT * FROM alerts {where_sql} ORDER BY id DESC LIMIT ?",
            params,
        ).fetchall()
    return [_row_to_alert_dict(row) for row in rows]


def get_unread_alert_count() -> int:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT COUNT(*) AS cnt FROM alerts WHERE is_read = 0"
        ).fetchone()
    return int(row["cnt"]) if row else 0


def set_alert_read_status(alert_id: int, is_read: bool = True) -> dict[str, Any] | None:
    with get_connection() as conn:
        cursor = conn.execute(
            "UPDATE alerts SET is_read = ? WHERE id = ?",
            (1 if is_read else 0, alert_id),
        )
        conn.commit()
        if cursor.rowcount == 0:
            return None
        row = conn.execute("SELECT * FROM alerts WHERE id = ?", (alert_id,)).fetchone()
    return _row_to_alert_dict(row)


def mark_all_alerts_read() -> int:
    with get_connection() as conn:
        cursor = conn.execute("UPDATE alerts SET is_read = 1 WHERE is_read = 0")
        conn.commit()
        return int(cursor.rowcount)


def delete_alert(alert_id: int) -> bool:
    with get_connection() as conn:
        cursor = conn.execute("DELETE FROM alerts WHERE id = ?", (alert_id,))
        conn.commit()
        return cursor.rowcount > 0


def clear_alerts() -> int:
    with get_connection() as conn:
        cursor = conn.execute("DELETE FROM alerts")
        conn.commit()
        return int(cursor.rowcount)
