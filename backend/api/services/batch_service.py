import csv
import io
import math
import zipfile
from datetime import datetime
from typing import Any
from xml.sax.saxutils import escape as xml_escape

from api.schemas import (
    BatchRowError,
    BatchRowResult,
    WaterSampleInput,
)
from api.services.rules_service import evaluate_parameter_warnings

REQUIRED_FIELDS = [
    "ph",
    "hardness",
    "solids",
    "chloramines",
    "sulfate",
    "conductivity",
    "organic_carbon",
    "trihalomethanes",
    "turbidity",
]

FIELD_LABELS = {
    "ph": "Độ pH",
    "hardness": "Hardness (Độ cứng)",
    "solids": "Solids / TDS",
    "chloramines": "Chloramines (Clo)",
    "sulfate": "Sulfate",
    "conductivity": "Conductivity (Độ dẫn điện)",
    "organic_carbon": "Organic Carbon (TOC)",
    "trihalomethanes": "Trihalomethanes (THMs)",
    "turbidity": "Turbidity (Độ đục)",
}

# Ánh xạ tên cột linh hoạt (chữ thường, đã bỏ khoảng trắng thừa) -> tên trường chuẩn
HEADER_ALIASES: dict[str, str] = {
    "ph": "ph",
    "độ ph": "ph",
    "do ph": "ph",
    "hardness": "hardness",
    "độ cứng": "hardness",
    "do cung": "hardness",
    "solids": "solids",
    "tds": "solids",
    "solids (tds)": "solids",
    "chất rắn tds": "solids",
    "chat ran tds": "solids",
    "chloramines": "chloramines",
    "clo": "chloramines",
    "clo / chloramines": "chloramines",
    "sulfate": "sulfate",
    "so4": "sulfate",
    "conductivity": "conductivity",
    "độ dẫn điện": "conductivity",
    "do dan dien": "conductivity",
    "organic_carbon": "organic_carbon",
    "organic carbon": "organic_carbon",
    "organic carbon (toc)": "organic_carbon",
    "toc": "organic_carbon",
    "trihalomethanes": "trihalomethanes",
    "thms": "trihalomethanes",
    "thm": "trihalomethanes",
    "turbidity": "turbidity",
    "độ đục": "turbidity",
    "do duc": "turbidity",
}

LABEL_COLUMN_ALIASES = {
    "sample_id",
    "sample",
    "id",
    "ma_mau",
    "mã mẫu",
    "ten_mau",
    "tên mẫu",
    "location",
    "name",
}

SAMPLE_CSV_ROWS = [
    ["Sample_ID", "ph", "Hardness", "Solids", "Chloramines", "Sulfate", "Conductivity", "Organic_carbon", "Trihalomethanes", "Turbidity"],
    ["MAU-01", 7.2, 130, 280, 0.8, 140, 320, 1.5, 25, 1.2],
    ["MAU-02", 6.8, 185, 14200, 6.8, 320, 410, 12.4, 65.2, 2.8],
    ["MAU-03", 7.4, 160, 9800, 5.2, 280, 340, 8.5, 45.0, 1.2],
    ["MAU-04", 5.8, 290, 28500, 8.9, 410, 520, 19.2, 92.5, 6.4],
    ["MAU-05", 7.1, 210, 19500, 7.3, 335, 395, 13.8, 68.0, 3.6],
    ["MAU-06", 8.1, 145, 720, 0.5, 190, 460, 2.6, 38.0, 0.9],
    ["MAU-07", 4.9, 340, 35000, 10.2, 490, 680, 24.1, 110.2, 8.9],
    ["MAU-08", 7.6, 175, 11200, 4.8, 240, 295, 10.1, 52.3, 2.1],
]


def build_sample_csv_bytes() -> bytes:
    """Tạo file CSV mẫu gồm đúng 9 chỉ số (UTF-8 kèm BOM để mở chuẩn trên Excel)."""
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerows(SAMPLE_CSV_ROWS)
    return ("\ufeff" + buf.getvalue()).encode("utf-8")


def _detect_delimiter(text: str) -> str:
    first_line = ""
    for line in text.splitlines():
        if line.strip():
            first_line = line
            break
    if first_line.count(";") > first_line.count(","):
        return ";"
    return ","


def _normalize_header(raw: str) -> str:
    return " ".join(raw.replace("\ufeff", "").strip().lower().split())


def parse_and_validate_csv(
    csv_content: str,
) -> tuple[list[dict[str, Any]], list[BatchRowError], int]:
    """
    Đọc văn bản CSV, kiểm tra các cột bắt buộc và từng dòng dữ liệu.
    Trả về: (valid_entries, row_errors, total_data_rows).
    Ném ValueError nếu file trống hoặc thiếu cột bắt buộc.
    """
    cleaned = csv_content.replace("\ufeff", "").strip()
    if not cleaned:
        raise ValueError("File CSV trống, không có dữ liệu để phân tích.")

    delimiter = _detect_delimiter(cleaned)
    reader = csv.reader(io.StringIO(cleaned), delimiter=delimiter)
    raw_rows = [row for row in reader if any(cell.strip() for cell in row)]

    if len(raw_rows) < 2:
        raise ValueError("File CSV cần ít nhất 1 dòng tiêu đề và 1 dòng dữ liệu.")

    header_row = raw_rows[0]
    field_to_idx: dict[str, int] = {}
    label_idx: int | None = None

    for idx, col_name in enumerate(header_row):
        norm = _normalize_header(col_name)
        if norm in HEADER_ALIASES and HEADER_ALIASES[norm] not in field_to_idx:
            field_to_idx[HEADER_ALIASES[norm]] = idx
        elif label_idx is None and norm in LABEL_COLUMN_ALIASES:
            label_idx = idx

    missing_fields = [f for f in REQUIRED_FIELDS if f not in field_to_idx]
    if missing_fields:
        missing_names = ", ".join(FIELD_LABELS[f] for f in missing_fields)
        raise ValueError(
            f"File CSV thiếu {len(missing_fields)} cột bắt buộc: {missing_names}. "
            "Vui lòng tải file CSV mẫu để xem đúng cấu trúc."
        )

    valid_entries: list[dict[str, Any]] = []
    row_errors: list[BatchRowError] = []

    data_rows = raw_rows[1:]
    for offset, row in enumerate(data_rows):
        row_number = offset + 2  # dòng 1 là header
        sample_label = None
        if label_idx is not None and label_idx < len(row):
            val_label = row[label_idx].strip()
            sample_label = val_label if val_label else None

        parsed_sample: dict[str, float] = {}
        errs: list[str] = []

        for field in REQUIRED_FIELDS:
            col_idx = field_to_idx[field]
            label = FIELD_LABELS[field]
            raw_val = row[col_idx].strip() if col_idx < len(row) else ""

            if raw_val == "":
                errs.append(f"Thiếu giá trị {label}")
                continue

            # Chấp nhận dấu phẩy thập phân khi dùng delimiter ';'
            num_str = raw_val.replace(",", ".") if delimiter == ";" else raw_val
            try:
                num = float(num_str)
            except ValueError:
                errs.append(f"{label} không phải số hợp lệ ('{raw_val}')")
                continue

            if not math.isfinite(num):
                errs.append(f"{label} không hợp lệ (NaN/Infinity)")
                continue

            if field == "ph" and (num < 0 or num > 14):
                errs.append(f"{label} = {num} nằm ngoài phạm vi hợp lệ (0 – 14)")
                continue

            if num < 0:
                errs.append(f"{label} = {num} không được là số âm")
                continue

            parsed_sample[field] = num

        if errs:
            row_errors.append(
                BatchRowError(
                    row_number=row_number,
                    sample_label=sample_label,
                    errors=errs,
                )
            )
        else:
            valid_entries.append(
                {
                    "row_number": row_number,
                    "sample_label": sample_label,
                    "sample": parsed_sample,
                }
            )

    return valid_entries, row_errors, len(data_rows)


def evaluate_prediction_outcome(
    sample_dict: dict[str, float], pred_label: int
) -> dict[str, Any]:
    """Tách biệt rõ kết quả ML và kết quả đối chiếu ngưỡng QCVN."""
    sample_obj = WaterSampleInput(**sample_dict)
    warnings = evaluate_parameter_warnings(sample_obj)
    qcvn_passed = len(warnings) == 0

    ml_label = (
        "Đạt chuẩn (ML: Potability = 1)"
        if pred_label == 1
        else "Không đạt chuẩn (ML: Potability = 0)"
    )

    if pred_label == 1 and qcvn_passed:
        status = "Đạt chuẩn tham khảo"
        recommendation = (
            "Mô hình ML dự đoán có khả năng uống được (Potability = 1) và cả 9 chỉ số "
            "đều nằm trong ngưỡng tham chiếu QCVN 01-1:2018/BYT."
        )
    elif pred_label == 1 and not qcvn_passed:
        status = "ML đạt / Vượt QCVN"
        recommendation = (
            "Mô hình ML dự đoán Potability = 1 nhưng phát hiện chỉ số vượt ngưỡng QCVN. "
            "Cần kiểm tra kỹ các thông số cảnh báo trước khi sử dụng."
        )
    else:
        status = "Không đạt chuẩn / Cần xử lý"
        recommendation = (
            "Mô hình ML dự đoán nguồn nước chưa đạt chuẩn an toàn để uống trực tiếp (Potability = 0). "
            "Cần xử lý phù hợp và đối chiếu quy chuẩn QCVN 01-1:2018/BYT."
        )

    return {
        "warnings": warnings,
        "qcvn_passed": qcvn_passed,
        "ml_label": ml_label,
        "status": status,
        "recommendation": recommendation,
    }


def make_batch_id() -> str:
    return f"BATCH-{datetime.now().strftime('%Y%m%d-%H%M%S')}"


# --- PURE PYTHON .XLSX GENERATOR (ZERO EXTERNAL DEPENDENCIES) ---

def _excel_col_name(col_index_zero_based: int) -> str:
    name = ""
    n = col_index_zero_based + 1
    while n > 0:
        n, rem = divmod(n - 1, 26)
        name = chr(65 + rem) + name
    return name


def build_xlsx_bytes(rows: list[BatchRowResult]) -> bytes:
    """Xuất danh sách kết quả Batch ra file Excel .xlsx chuẩn OOXML bằng thư viện chuẩn Python."""
    headers = [
        "STT",
        "Mã mẫu",
        "pH",
        "Hardness (mg/L)",
        "Solids / TDS (ppm)",
        "Chloramines (ppm)",
        "Sulfate (mg/L)",
        "Conductivity (µS/cm)",
        "Organic Carbon (ppm)",
        "Trihalomethanes (µg/L)",
        "Turbidity (NTU)",
        "Kết quả ML (Potability)",
        "Nhãn ML",
        "Độ tin cậy (%)",
        "Kết quả QCVN",
        "Số chỉ số vượt QCVN",
        "Chi tiết cảnh báo QCVN",
    ]

    table_data: list[list[Any]] = [headers]
    for r in rows:
        conf_pct = (
            round(r.confidence * 100, 1)
            if r.confidence is not None and r.confidence <= 1
            else (round(r.confidence, 1) if r.confidence is not None else "")
        )
        warn_text = "; ".join(f"{w.parameter}: {w.message}" for w in r.warnings)
        table_data.append(
            [
                r.stt,
                r.sample_label or f"Dòng {r.row_number}",
                r.ph,
                r.hardness,
                r.solids,
                r.chloramines,
                r.sulfate,
                r.conductivity,
                r.organic_carbon,
                r.trihalomethanes,
                r.turbidity,
                r.potability,
                r.ml_label,
                conf_pct,
                "Đạt QCVN" if r.qcvn_passed else "Vượt ngưỡng QCVN",
                r.qcvn_warning_count,
                warn_text,
            ]
        )

    sheet_rows_xml = []
    for r_idx, row in enumerate(table_data, start=1):
        cells_xml = []
        style_attr = ' s="1"' if r_idx == 1 else ""
        for c_idx, val in enumerate(row):
            ref = f"{_excel_col_name(c_idx)}{r_idx}"
            if isinstance(val, (int, float)) and not isinstance(val, bool) and math.isfinite(val):
                cells_xml.append(f'<c r="{ref}"{style_attr}><v>{val}</v></c>')
            else:
                text = xml_escape(str(val))
                cells_xml.append(
                    f'<c r="{ref}" t="inlineStr"{style_attr}><is><t>{text}</t></is></c>'
                )
        sheet_rows_xml.append(f'<row r="{r_idx}">{"".join(cells_xml)}</row>')

    col_widths = [6, 16, 8, 15, 17, 16, 14, 18, 18, 20, 15, 20, 30, 14, 18, 18, 45]
    cols_xml = "".join(
        f'<col min="{i}" max="{i}" width="{w}" customWidth="1"/>'
        for i, w in enumerate(col_widths, start=1)
    )

    sheet_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        f'<cols>{cols_xml}</cols>'
        f'<sheetData>{"".join(sheet_rows_xml)}</sheetData>'
        '</worksheet>'
    )

    styles_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        '<fonts count="2">'
        '<font><sz val="11"/><name val="Calibri"/></font>'
        '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'
        '</fonts>'
        '<fills count="3">'
        '<fill><patternFill patternType="none"/></fill>'
        '<fill><patternFill patternType="gray125"/></fill>'
        '<fill><patternFill patternType="solid"><fgColor rgb="FF0284C7"/></patternFill></fill>'
        '</fills>'
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        '<cellXfs count="2">'
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
        '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
        '</cellXfs>'
        '</styleSheet>'
    )

    workbook_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        '<sheets><sheet name="KetQuaBatch" sheetId="1" r:id="rId1"/></sheets>'
        '</workbook>'
    )

    workbook_rels_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
        '</Relationships>'
    )

    root_rels_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        '</Relationships>'
    )

    content_types_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
        '</Types>'
    )

    output = io.BytesIO()
    with zipfile.ZipFile(output, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types_xml)
        zf.writestr("_rels/.rels", root_rels_xml)
        zf.writestr("xl/workbook.xml", workbook_xml)
        zf.writestr("xl/_rels/workbook.xml.rels", workbook_rels_xml)
        zf.writestr("xl/styles.xml", styles_xml)
        zf.writestr("xl/worksheets/sheet1.xml", sheet_xml)

    return output.getvalue()
