"""KOSIS Open API로 월별 청년 고용 통계를 받아 raw CSV로 저장.

사용:
  export KOSIS_API_KEY=...            # KOSIS 오픈API에서 발급
  python3 fetch_kosis.py --meta       # 항목(ITM)·연령(OBJ_L1) 코드 목록 출력
  python3 fetch_kosis.py --itm T10... --obj 0 1 ...   # 지정 코드로 월별 데이터 저장

출력: youth-employment/raw/kosis_monthly.csv
  prd_de(YYYYMM), age, item, value, unit

주의: 응답 필드명(PRD_DE, C1_NM, ITM_NM, DT, UNIT_NM)과 엔드포인트는
KOSIS 오픈API 문서 기준으로 작성했으며, 실제 실행으로 한 번 검증해야 한다.
"""
import argparse
import csv
import json
import os
import pathlib
import urllib.parse
import urllib.request

BASE = "https://kosis.kr/openapi/Param/statisticsParameterData.do"
ORG_ID = "101"
TBL_ID = "DT_1DA7002S"
OUT = pathlib.Path(__file__).resolve().parent.parent / "raw" / "kosis_monthly.csv"


def call(params):
    key = os.environ.get("KOSIS_API_KEY")
    if not key:
        raise SystemExit("KOSIS_API_KEY 환경변수가 필요합니다.")
    q = {"apiKey": key, "orgId": ORG_ID, "tblId": TBL_ID, "format": "json", "jsonVD": "Y", **params}
    url = BASE + "?" + urllib.parse.urlencode(q)
    with urllib.request.urlopen(url, timeout=60) as r:
        data = json.loads(r.read().decode("utf-8"))
    if isinstance(data, dict) and data.get("err"):
        raise SystemExit(f"KOSIS 오류: {data}")
    return data


def meta(kind):
    return call({"method": "getMeta", "type": kind})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--meta", action="store_true", help="항목·연령 코드 목록 출력")
    ap.add_argument("--itm", nargs="*", default=[], help="항목 코드 목록")
    ap.add_argument("--obj", nargs="*", default=[], help="연령(OBJ_L1) 코드 목록")
    ap.add_argument("--start", default="201601")
    ap.add_argument("--end", default="202610")
    a = ap.parse_args()

    if a.meta:
        # 엔드포인트 후보를 모두 시도해서 응답을 그대로 출력 (어떤 주소가 맞는지 확인용)
        for base in ["https://kosis.kr/openapi/statisticsData.do",
                     "https://kosis.kr/openapi/Param/statisticsParameterData.do"]:
            for kind in ["ITM", "OBJ_L1"]:
                q = {"method": "getMeta", "type": kind, "apiKey": os.environ.get("KOSIS_API_KEY", ""),
                     "orgId": ORG_ID, "tblId": TBL_ID, "format": "json", "jsonVD": "Y"}
                url = base + "?" + urllib.parse.urlencode(q)
                print("==", base.split("/")[-1], kind)
                try:
                    with urllib.request.urlopen(url, timeout=60) as r:
                        print(r.read().decode("utf-8")[:6000])
                except Exception as e:  # noqa: BLE001
                    print("ERROR", e)
        return
    if not a.itm:
        raise SystemExit("--itm 을 지정하세요 (먼저 --meta로 코드 확인).")

    params = {"method": "getList", "itmId": " ".join(a.itm), "prdSe": "M",
              "startPrdDe": a.start, "endPrdDe": a.end}
    for i, code in enumerate(a.obj, start=1):
        params[f"objL{i}"] = code
    rows = call(params)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["prd_de", "age", "item", "value", "unit"])
        for r in rows:
            w.writerow([r.get("PRD_DE"), r.get("C1_NM"), r.get("ITM_NM"), r.get("DT"), r.get("UNIT_NM")])
    print(f"{len(rows)}행 저장: {OUT}")


if __name__ == "__main__":
    main()
