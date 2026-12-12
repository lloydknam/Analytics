"""데이터 무결성 검사. 실행: python3 -I scripts/validate.py"""
import csv
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent / "data"
errors = []


def load(name):
    with open(ROOT / name, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


metrics = {r["metric_id"]: r for r in load("metrics.csv")}
groups = {r["group_id"] for r in load("groups.csv")}
sources = {r["source_id"] for r in load("sources.csv")}
rows = load("youth_employment.csv")
seen = set()

for i, r in enumerate(rows, start=2):
    where = f"youth_employment.csv:{i}"
    if not r["year"].isdigit():
        errors.append(f"{where} year 형식 오류: {r['year']}")
    try:
        float(r["value"])
    except ValueError:
        errors.append(f"{where} value 숫자 아님: {r['value']}")
    if r["metric_id"] not in metrics:
        errors.append(f"{where} 미등록 metric_id: {r['metric_id']}")
    if r["group"] not in groups:
        errors.append(f"{where} 미등록 group: {r['group']}")
    if r["source_id"] not in sources:
        errors.append(f"{where} 미등록 source_id: {r['source_id']}")
    key = (r["year"], r["period"], r["group"], r["metric_id"])
    if key in seen:
        errors.append(f"{where} 중복 키: {key}")
    seen.add(key)

print(f"행 {len(rows)}개 검사")
if errors:
    print("\n".join(errors))
    sys.exit(1)
print("OK")
