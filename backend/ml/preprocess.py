from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

BASE_DIR = Path(__file__).resolve().parent
RAW_DIR = BASE_DIR / "data" / "raw"
PROCESSED_DIR = BASE_DIR / "data" / "processed"
DEFAULT_DATASET_PATH = Path(r"D:\water_potability.csv")

# Đúng 9 cột đặc trưng đầu vào và cột nhãn mục tiêu từ water_potability.csv
FEATURE_COLUMNS = [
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
TARGET_COLUMN = "Potability"


def _normalize_dataset_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Chuẩn hóa tên cột (không phân biệt hoa thường) và ép kiểu số cho 9 đặc trưng."""
    df = df.copy()
    lower_to_actual = {col.strip().lower(): col for col in df.columns}
    rename_map = {}

    for expected in FEATURE_COLUMNS + [TARGET_COLUMN]:
        actual = lower_to_actual.get(expected.lower())
        if actual and actual != expected:
            rename_map[actual] = expected

    if rename_map:
        df = df.rename(columns=rename_map)

    for col in FEATURE_COLUMNS:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce")

    if TARGET_COLUMN in df.columns:
        df[TARGET_COLUMN] = pd.to_numeric(df[TARGET_COLUMN], errors="coerce")

    return df


def build_preprocessor() -> Pipeline:
    """Pipeline tiền xử lý: điền thiếu bằng median và chuẩn hóa StandardScaler."""
    return Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )


def load_and_split_data(
    csv_path: Path,
    feature_columns: list[str] = FEATURE_COLUMNS,
    target_column: str = TARGET_COLUMN,
    test_size: float = 0.2,
    random_state: int = 42,
    save_processed: bool = True,
):
    df = pd.read_csv(csv_path)
    df = _normalize_dataset_columns(df)

    required_cols = feature_columns + [target_column]
    missing_cols = [col for col in required_cols if col not in df.columns]
    if missing_cols:
        raise ValueError(f"Thiếu các cột trong file CSV: {missing_cols}")

    df = df.dropna(subset=[target_column]).copy()
    df[target_column] = df[target_column].astype(int)

    missing_summary = {
        col: int(df[col].isna().sum())
        for col in feature_columns
        if int(df[col].isna().sum()) > 0
    }

    X = df[feature_columns].copy()
    y = df[target_column].copy()

    stratify_arg = y if y.nunique() > 1 and y.value_counts().min() >= 2 else None

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=test_size,
        random_state=random_state,
        stratify=stratify_arg,
    )

    if save_processed:
        PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
        X_train.assign(**{target_column: y_train}).to_csv(
            PROCESSED_DIR / "train.csv", index=False
        )
        X_test.assign(**{target_column: y_test}).to_csv(
            PROCESSED_DIR / "test.csv", index=False
        )

    return X_train, X_test, y_train, y_test, missing_summary
