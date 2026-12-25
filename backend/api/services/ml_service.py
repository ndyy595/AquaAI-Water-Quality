import json
from pathlib import Path
import joblib
import pandas as pd

BASE_DIR = Path(__file__).resolve().parents[2]  # trỏ tới thư mục backend/
ARTIFACTS_DIR = BASE_DIR / "ml" / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "model_pipeline.joblib"
METRICS_PATH = ARTIFACTS_DIR / "metrics.json"

DEFAULT_FEATURE_COLUMNS = [
    "ph",
    "Hardness",
    "Solids",
    "Chloramines",
    "Sulfate",
    "Conductivity",
    "Organic_carbon",
    "Trihalomethanes",
    "Turbidity",
]

# Ánh xạ khóa JSON (lowercase) -> tên cột chuẩn trong model_pipeline.joblib
INPUT_FIELD_TO_FEATURE = {
    "ph": "ph",
    "hardness": "Hardness",
    "solids": "Solids",
    "chloramines": "Chloramines",
    "sulfate": "Sulfate",
    "conductivity": "Conductivity",
    "organic_carbon": "Organic_carbon",
    "trihalomethanes": "Trihalomethanes",
    "turbidity": "Turbidity",
}


class WaterQualityMLService:
    def __init__(self):
        self.pipeline = None
        self.metrics = None
        self.load_artifacts()

    def load_artifacts(self):
        if MODEL_PATH.exists():
            self.pipeline = joblib.load(MODEL_PATH)
        if METRICS_PATH.exists():
            self.metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))

    @property
    def is_ready(self) -> bool:
        return self.pipeline is not None

    @property
    def feature_columns(self) -> list[str]:
        if self.metrics and self.metrics.get("feature_columns"):
            return list(self.metrics["feature_columns"])
        if self.pipeline is not None and hasattr(self.pipeline, "feature_names_in_"):
            return list(self.pipeline.feature_names_in_)
        return list(DEFAULT_FEATURE_COLUMNS)

    def _build_dataframe(self, samples: list[dict]) -> pd.DataFrame:
        feature_cols = self.feature_columns
        rows = []
        for sample_dict in samples:
            lower_sample = {str(k).lower(): v for k, v in sample_dict.items()}
            row = {}
            for col in feature_cols:
                if col in sample_dict:
                    row[col] = sample_dict[col]
                else:
                    row[col] = lower_sample.get(col.lower())
            rows.append(row)
        return pd.DataFrame(rows, columns=feature_cols)

    def predict(self, sample_dict: dict) -> tuple[int, float | None]:
        results = self.predict_batch([sample_dict])
        return results[0]

    def predict_batch(self, samples: list[dict]) -> list[tuple[int, float | None]]:
        if not self.is_ready:
            raise RuntimeError(
                f"Chưa tìm thấy mô hình tại {MODEL_PATH}. Hãy chạy: python -m ml.train"
            )
        if not samples:
            return []

        df = self._build_dataframe(samples)
        preds = self.pipeline.predict(df)

        probs = None
        if hasattr(self.pipeline, "predict_proba"):
            probs = self.pipeline.predict_proba(df)

        results: list[tuple[int, float | None]] = []
        for idx, pred in enumerate(preds):
            label = int(pred)
            conf = round(float(max(probs[idx])), 4) if probs is not None else None
            results.append((label, conf))
        return results


ml_service = WaterQualityMLService()
