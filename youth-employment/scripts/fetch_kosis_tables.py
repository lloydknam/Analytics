"""청년 고용 관련 KOSIS 월별 표를 연도 단위로 전부 받아 long CSV로 저장.

출력: youth-employment/raw/kosis_youth_monthly.csv
열: table_id, prd_de, c1, c2, item, value, unit
- 모든 항목(itmId=ALL), 모든 분류(objL1/objL2=ALL)
- 연도 단위 호출로 셀 수 제한을 피함
"""
import csv
import json
import os
import pathlib
import time
import urllib.parse
import urllib.request

BASE = "https://kosis.kr/openapi/Param/statisticsParameterData.do"
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "raw" / "kosis_youth_monthly.csv"

# 경제활동인구조사 월별 표 중 연령 분류가 있는 표
TABLES = [
    "DT_1DA7002S",   # 연령별 경제활동인구 총괄 (기준)
    "DT_1DA7012S",   # 성/연령별 경제활동인구
    "DT_1DA7024S",   # 성/연령별 취업자
    "DT_1DA7086S",   # 성/연령별 실업자
    "DT_1DA7102S",   # 성/연령별 실업률
    "DT_1DA7147S",   # 연령/활동상태별(쉬었음) 비경제활동인구
    "DT_1DA7179S",   # 연령별 비경제활동인구
    "DT_1DA7300AS",  # 고용보조지표(청년층, 15~29세)
    "DT_1DA9002S",   # 연령별 계절조정
    "DT_1DA9008S",   # 고용보조지표 계절조정(청년)
]


# 분류 축이 2개인 표 (성 × 연령 등). 나머지는 objL1만 사용해야 오류가 없다.
TWO_DIM = {"DT_1DA7012S", "DT_1DA7024S", "DT_1DA7086S", "DT_1DA7102S", "DT_1DA7147S"}


def call(key, tbl, start, end):
    q = {"method": "getList", "apiKey": key, "orgId": "101", "tblId": tbl,
         "format": "json", "jsonVD": "Y", "prdSe": "M",
         "startPrdDe": start, "endPrdDe": end,
         "itmId": "ALL", "objL1": "ALL"}
    if tbl in TWO_DIM:
        q["objL2"] = "ALL"
    url = BASE + "?" + urllib.parse.urlencode(q)
    last = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=90) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:
            last = e
            time.sleep(2 * (attempt + 1))
    return {"err": "network", "errMsg": str(last)}


def main():
    key = os.environ.get("KOSIS_API_KEY")
    if not key:
        raise SystemExit("KOSIS_API_KEY 환경변수가 필요합니다.")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    total, errors = 0, []
    with open(OUT, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["table_id", "prd_de", "c1", "c2", "item", "value", "unit"])
        for tbl in TABLES:
            n = 0
            for year in range(2016, 2027):
                data = call(key, tbl, f"{year}01", f"{year}12")
                if isinstance(data, dict):
                    errors.append((tbl, year, str(data)[:160]))
                    continue
                for r in data:
                    item, unit = r.get("ITM_NM"), r.get("UNIT_NM")
                    # 고용보조지표 행은 API가 단위를 '천명'으로 주므로 %로 정리 (지표 번호는 C1_NM에 있음)
                    if item and item.startswith("고용보조지표"):
                        unit = "%"
                    w.writerow([tbl, r.get("PRD_DE"), r.get("C1_NM"), r.get("C2_NM"),
                                item, r.get("DT"), unit])
                    n += 1
                time.sleep(0.2)
            total += n
            print(f"{tbl}: {n}행")
    print(f"총 {total}행 저장: {OUT}, 오류 {len(errors)}건")
    for e in errors[:20]:
        print("ERR", e)


if __name__ == "__main__":
    main()
