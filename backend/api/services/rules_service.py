from api.schemas import ParameterWarning, WaterSampleInput


def evaluate_parameter_warnings(sample: WaterSampleInput) -> list[ParameterWarning]:
    """Đối chiếu 9 chỉ số với ngưỡng tham chiếu QCVN 01-1:2018/BYT."""
    warnings: list[ParameterWarning] = []

    if sample.ph < 6.5 or sample.ph > 8.5:
        warnings.append(
            ParameterWarning(
                parameter="ph",
                value=sample.ph,
                message="Độ pH nằm ngoài ngưỡng an toàn (6.5 - 8.5)",
            )
        )
    if sample.turbidity > 2.0:
        warnings.append(
            ParameterWarning(
                parameter="turbidity",
                value=sample.turbidity,
                message="Độ đục cao hơn ngưỡng an toàn (≤ 2.0 NTU)",
            )
        )
    if sample.solids > 1000.0:
        warnings.append(
            ParameterWarning(
                parameter="solids",
                value=sample.solids,
                message="TDS cao hơn ngưỡng an toàn (≤ 1000 ppm)",
            )
        )
    if sample.chloramines < 0.2 or sample.chloramines > 2.0:
        warnings.append(
            ParameterWarning(
                parameter="chloramines",
                value=sample.chloramines,
                message="Clo / Chloramines nằm ngoài ngưỡng an toàn (0.2 - 2.0 ppm)",
            )
        )
    if sample.hardness < 100.0 or sample.hardness > 300.0:
        warnings.append(
            ParameterWarning(
                parameter="hardness",
                value=sample.hardness,
                message="Độ cứng nằm ngoài ngưỡng an toàn (100 - 300 mg/L CaCO3)",
            )
        )
    if sample.sulfate > 250.0:
        warnings.append(
            ParameterWarning(
                parameter="sulfate",
                value=sample.sulfate,
                message="Sulfate cao hơn ngưỡng an toàn (≤ 250 mg/L)",
            )
        )
    if sample.conductivity > 800.0:
        warnings.append(
            ParameterWarning(
                parameter="conductivity",
                value=sample.conductivity,
                message="Độ dẫn điện cao hơn ngưỡng an toàn (≤ 800 µS/cm)",
            )
        )
    if sample.organic_carbon > 4.0:
        warnings.append(
            ParameterWarning(
                parameter="organic_carbon",
                value=sample.organic_carbon,
                message="Carbon hữu cơ TOC cao hơn ngưỡng an toàn (≤ 4.0 ppm)",
            )
        )
    if sample.trihalomethanes > 80.0:
        warnings.append(
            ParameterWarning(
                parameter="trihalomethanes",
                value=sample.trihalomethanes,
                message="Trihalomethanes THMs cao hơn ngưỡng an toàn (≤ 80 µg/L)",
            )
        )

    return warnings
