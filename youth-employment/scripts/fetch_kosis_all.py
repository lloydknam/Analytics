"""KOSIS 청년 고용 월별 데이터를 전체 기간·전체 항목으로 받아 raw CSV로 저장.

사용:
  export KOSIS_API_KEY=...                 # KOSIS 오픈API에서 발급
  python3 -I scripts/fetch_kosis_all.py                  # 2016-01 ~ 최근월, 전체 항목·연령
  python3 -I scripts/fetch_kosis_all.py --start 200001 --end 202612 --years-per-call 5

동작:
  - 한 번의 호출이 KOSIS 셀 수 제한을 넘지 않도록 기간을 N년 단위로 나눠 요청
  - 항목(itmId)과 연령(objL1)은 ALL로 요청 (--itm/--obj로 직접 지정도 가능)
  - 응답을 중복 없이 모아 output/raw/kosis_monthly_all.csv 에 저장

주의: 엔드포인트·파라미터(ALL 지정, 응답 필드명 PRD_DE, C1_NM, ITM_NM, DT, UNIT_NM)는
KOSIS 오픈API 문서 기준으로 작성했고, 실제 호출로 아직 검증하지 않았다.
첫 실행에서 오류가 나면 --meta 출력과 응답 키를 확인할 것.
"""
import argparse
import csv
import json
import os
import pathlib
import time
import urllib.parse
import urllib.request

BASE = "https://kosis.kr/openapi/Param/statisticsParameterData.do"
ORG_ID = "101"
TBL_ID = "DT_1DA7002S"
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "raw" / "kosis_monthly_all.csv"
FIELDS = ["prd_de", "age", "item", "value", "unit"]


def call(params, retries=3):
    key = os.environ.get("KOSIS_API_KEY")
    if not key:
        raise SystemExit("KOSIS_API_KEY 환경변수가 필요합니다.")
    q = {"apiKey": key, "orgId": ORG_ID, "tblId": TBL_ID,
         "format": "json", "jsonVD": "Y", "prdSe": "M", **params}
    url = BASE + "?" + urllib.parse.urlencode(q)
    last = None
    for attempt in range(1, retries + 1):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                data = json.loads(r.read().decode("utf-8"))
            if isinstance(data, dict) and data.get("err"):
                raise SystemExit(f"KOSIS 오류: {data}")
            return data
        except (urllib.error.URLError, TimeoutError) as e:
            last = e
            time.sleep(2 * attempt)
    raise SystemExit(f"요청 실패({retries}회): {last}")


def year_chunks(start, end, years):
    """YYYYMM 문자열 범위를 years년 단위 구간으로 쪼갠다."""
    y0, y1 = int(start[:4]), int(end[:4])
    m0, m1 = int(start[4:]), int(end[4:])
    y = y0
    while y <= y1:
        ys, ye = y, min(y + years - 1, y1)
        s = f"{ys}{m0:02d}" if ys == y0 else f"{ys}01"
        e = f"{ye}{m1:02d}" if ye == y1 else f"{ye}12"
        yield s, e
        y = ye + 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--start", default="201601", help="YYYYMM")
    ap.add_argument("--end", default="202612", help="YYYYMM")
    ap.add_argument("--years-per-call", type=int, default=5)
    ap.add_argument("--itm", nargs="*", default=["ALL"], help="항목 코드 (기본 ALL)")
    ap.add_argument("--obj", nargs="*", default=["ALL"], help="연령 코드 (기본 ALL)")
    a = ap.parse_args()

    itm = " ".join(a.itm)
    seen = set()
    rows_out = []
    for s, e in year_chunks(a.start, a.end, a.years_per_call):
        params = {"method": "getList", "itmId": itm, "startPrdDe": s, "endPrdDe": e}
        for i, code in enumerate(a.obj, start=1):
            params[f"objL{i}"] = code
        rows = call(params)
        for r in rows:
            rec = (r.get("PRD_DE"), r.get("C1_NM"), r.get("ITM_NM"), r.get("DT"), r.get("UNIT_NM"))
            if rec in seen:
                continue
            seen.add(rec)
            rows_out.append(rec)
        print(f"{s}~{e}: {len(rows)}행 수신 (누적 {len(rows_out)})")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(FIELDS)
        w.writerows(sorted(rows_out, key=lambda t: (str(t[0]), str(t[1]), str(t[2]))))
    print(f"저장 완료: {OUT} ({len(rows_out)}행)")


if __name__ == "__main__":
    main()
