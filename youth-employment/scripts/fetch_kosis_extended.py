"""청년 고용 관련 KOSIS 월별 표 확장 수집 (역사 구간 + 시도별 + 보정 전 시계열).

출력: youth-employment/raw/kosis_youth_extended.csv
열: table_id, prd_de, c1, c2, item, value, unit
- 기존 kosis_youth_monthly.csv(2016~)와 분리된 파일이므로 기존 뷰어 데이터에는 영향이 없다.
- 표마다 수집 연도 범위를 다르게 둔다 (보정 전 시계열은 1999.6~2017.12 까지만 존재).
- KOSIS 호출 제한(1분 200건)을 넘지 않도록 호출 간격을 두고, 제한 오류는 65초 뒤 한 번 재시도한다.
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
OUT = ROOT / "raw" / "kosis_youth_extended.csv"

DEFAULT_YEARS = (1999, 2026)

# 표 ID: (설명, 수집 연도 범위). 분류 축 수는 2개로 먼저 시도하고, 코드 21이면 1개로 재시도한다.
TABLES = {
    # 기존 표의 역사 구간 (기존 파일은 2016년부터)
    "DT_1DA7002S":  ("연령별 경제활동인구 총괄", DEFAULT_YEARS),
    "DT_1DA7300AS": ("고용보조지표(청년층, 15~29세)", DEFAULT_YEARS),
    "DT_1DA9002S":  ("연령별 계절조정", DEFAULT_YEARS),
    "DT_1DA9008S":  ("고용보조지표 계절조정(청년)", DEFAULT_YEARS),
    # 보정 전 청년 시계열 (1999.6~2017.12)
    "DT_1DA7300A":  ("고용보조지표(청년층 15~29세, 시계열 보정 前)", (1999, 2017)),
    # 시도 × 연령 교차표
    "DT_1DA7015S":  ("행정구역(시도)/연령별 경제활동인구", DEFAULT_YEARS),
    "DT_1DA7031S":  ("행정구역(시도)/연령별 취업자", DEFAULT_YEARS),
    "DT_1DA7095S":  ("행정구역(시도)/연령별 실업자", DEFAULT_YEARS),
    "DT_1DA7107S":  ("행정구역(시도)/연령별 실업률", DEFAULT_YEARS),
    # 연령 × 활동상태 (쉬었음) 계절조정
    "DT_1DA9011S":  ("연령/활동상태별(쉬었음) 비경제활동인구 계절조정", DEFAULT_YEARS),
}


def call(key, tbl, start, end, two_dim):
    q = {"method": "getList", "apiKey": key, "orgId": "101", "tblId": tbl,
         "format": "json", "jsonVD": "Y", "prdSe": "M",
         "startPrdDe": start, "endPrdDe": end,
         "itmId": "ALL", "objL1": "ALL"}
    if two_dim:
        q["objL2"] = "ALL"
    url = BASE + "?" + urllib.parse.urlencode(q)
    last = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=90) as r:
                data = json.loads(r.read().decode("utf-8"))
            if isinstance(data, dict) and str(data.get("err")) == "40":
                time.sleep(65)  # 1분당 호출 한도 초과 → 한 번 기다렸다 재시도
                continue
            return data
        except Exception as e:
            last = e
            time.sleep(2 * (attempt + 1))
    return {"err": "network", "errMsg": str(last)}


def call_auto(key, tbl, start, end):
    """분류 축 2개로 먼저 호출하고, 잘못된 요청 변수(21)이면 축 1개로 다시 호출한다."""
    data = call(key, tbl, start, end, True)
    if isinstance(data, dict) and str(data.get("err")) == "21":
        data = call(key, tbl, start, end, False)
    return data


def main():
    key = os.environ.get("KOSIS_API_KEY")
    if not key:
        raise SystemExit("KOSIS_API_KEY 환경변수가 필요합니다.")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    total, errors = 0, []
    with open(OUT, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["table_id", "prd_de", "c1", "c2", "item", "value", "unit"])
        for tbl, (label, (y0, y1)) in TABLES.items():
            n = 0
            for year in range(y0, y1 + 1):
                data = call_auto(key, tbl, f"{year}01", f"{year}12")
                if isinstance(data, dict):
                    errors.append((tbl, year, str(data)[:160]))
                    continue
                for r in data:
                    item, unit = r.get("ITM_NM"), r.get("UNIT_NM")
                    if item and item.startswith("고용보조지표"):
                        unit = "%"
                    w.writerow([tbl, r.get("PRD_DE"), r.get("C1_NM"), r.get("C2_NM"),
                                item, r.get("DT"), unit])
                    n += 1
                time.sleep(0.4)
            total += n
            print(f"{tbl} ({label}): {n}행")
    print(f"총 {total}행 저장: {OUT}, 오류 {len(errors)}건")
    for e in errors[:30]:
        print("ERR", e)


if __name__ == "__main__":
    main()
