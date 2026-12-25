import argparse
import json
from pathlib import Path
import joblib
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from ml.preprocess import (
    DEFAULT_DATASET_PATH,
    FEATURE_COLUMNS,
    RAW_DIR,
    TARGET_COLUMN,
    load_and_split_data,
)

BASE_DIR = Path(__file__).resolve().parent
ARTIFACTS_DIR = BASE_DIR / "artifacts"


def resolve_dataset_path(requested_path: str | None) -> Path:
    if requested_path:
        p = Path(requested_path)
        if p.exists():
            return p
        raise FileNotFoundError(f"Không tìm thấy file dữ liệu: {p}")

    for candidate in (RAW_DIR / "water_potability.csv", DEFAULT_DATASET_PATH):
        if candidate.exists():
            return candidate

    raise FileNotFoundError(
        "Không tìm thấy water_potability.csv trong backend/ml/data/raw/ hoặc D:\\water_potability.csv"
    )


def train_models(csv_path: Path):
    X_train, X_test, y_train, y_test, missing_summary = load_and_split_data(
        csv_path=csv_path,
        feature_columns=FEATURE_COLUMNS,
        target_column=TARGET_COLUMN,
        test_size=0.2,
        random_state=42,
        save_processed=True,
    )

    candidates = {
        "LogisticRegression": LogisticRegression(max_iter=1000, random_state=42),
        "RandomForest": RandomForestClassifier(
            n_estimators=200, random_state=42, n_jobs=-1
        ),
        "GradientBoosting": GradientBoostingClassifier(random_state=42),
    }

    results = {}
    best_model_name = None
    best_score_key = (-1.0, -1.0)
    best_pipeline = None

    print(f"Dataset: {csv_path} ({len(X_train) + len(X_test)} dòng)")
    print(f"Số giá trị thiếu: {missing_summary}")
    print(f"Train/Test split (80/20 stratify): {len(X_train)} / {len(X_test)}")

    for name, estimator in candidates.items():
        pipeline = Pipeline(
            steps=[
                ("imputer", SimpleImputer(strategy="median")),
                ("scaler", StandardScaler()),
                ("classifier", estimator),
            ]
        )
        pipeline.fit(X_train, y_train)
        y_pred = pipeline.predict(X_test)

        metrics = {
            "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
            "precision": round(
                float(precision_score(y_test, y_pred, zero_division=0)), 4
            ),
            "recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
            "f1": round(float(f1_score(y_test, y_pred, zero_division=0)), 4),
            "f1_macro": round(
                float(f1_score(y_test, y_pred, average="macro", zero_division=0)), 4
            ),
        }
        results[name] = metrics
        print(f"  - {name}: {metrics}")

        score_key = (metrics["f1"], metrics["accuracy"])
        if score_key > best_score_key:
            best_score_key = score_key
            best_model_name = name
            best_pipeline = pipeline

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    model_path = ARTIFACTS_DIR / "model_pipeline.joblib"
    metrics_path = ARTIFACTS_DIR / "metrics.json"

    joblib.dump(best_pipeline, model_path)

    report = {
        "best_model": best_model_name,
        "dataset": csv_path.name,
        "feature_columns": FEATURE_COLUMNS,
        "target_column": TARGET_COLUMN,
        "label_mapping": {
            "0": "Không đạt chuẩn / Không nên uống trực tiếp",
            "1": "Đạt chuẩn tham khảo / Có thể uống được",
        },
        "total_samples": int(len(X_train) + len(X_test)),
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "missing_values": missing_summary,
        "models": results,
    }
    metrics_path.write_text(
        json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    print(
        f"\nHuấn luyện xong! Mô hình tốt nhất: {best_model_name} "
        f"(F1 = {results[best_model_name]['f1']}, Accuracy = {results[best_model_name]['accuracy']})"
    )
    print(f"Đã lưu model tại: {model_path}")
    print(f"Đã lưu metrics tại: {metrics_path}")


def main():
    parser = argparse.ArgumentParser(
        description="Huấn luyện mô hình chất lượng nước với 9 chỉ số (water_potability.csv)"
    )
    parser.add_argument(
        "--data",
        type=str,
        default=None,
        help="Đường dẫn tới file CSV dữ liệu (mặc định tự tìm water_potability.csv)",
    )
    args = parser.parse_args()

    csv_path = resolve_dataset_path(args.data)
    train_models(csv_path)


if __name__ == "__main__":
    main()
