"""KOSIS 표 구조 탐색 (분류 축·주기 확인용). 결과는 GitHub Actions 로그에 출력한다.

출력: 표별·주기별 응답 여부, 행 수, 분류 값 예시
"""
import json
import os
import time
import urllib.parse
import urllib.request

BASE = "https://kosis.kr/openapi/Param/statisticsParameterData.do"
TABLES = ["DT_1DA7015S", "DT_1DA7095S", "DT_1DA7107S", "DT_1DA9011S",
          "DT_1DE9045S", "DT_1DE9046S", "DT_1DE9072_11", "DT_1DE9080S", "DT_1DE9049S"]
ATTEMPTS = [
    ("M", "2024", "2024", {"objL1": "ALL", "objL2": "ALL"}),
    ("M", "2024", "2024", {"objL1": "ALL", "objL2": "ALL", "objL3": "ALL"}),
    ("M", "2024", "2024", {"objL1": "ALL"}),
    ("Y", "2024", "2024", {"objL1": "ALL", "objL2": "ALL"}),
    ("Y", "2024", "2024", {"objL1": "ALL"}),
    ("Y", "2024", "2024", {"objL1": "ALL", "objL2": "ALL", "objL3": "ALL"}),
]


def call(key, tbl, prd_se, start, end, extra):
    q = {"method": "getList", "apiKey": key, "orgId": "101", "tblId": tbl, "format": "json",
         "jsonVD": "Y", "prdSe": prd_se, "startPrdDe": start, "endPrdDe": end, "itmId": "ALL", **extra}
    with urllib.request.urlopen(BASE + "?" + urllib.parse.urlencode(q), timeout=90) as r:
        return json.loads(r.read().decode("utf-8"))


def main():
    key = os.environ["KOSIS_API_KEY"]
    for tbl in TABLES:
        print(f"=== {tbl}")
        for prd, s, e, extra in ATTEMPTS:
            try:
                d = call(key, tbl, prd, s, e, extra)
            except Exception as ex:
                print(f"  {prd} {list(extra)}: EXC {ex}")
                time.sleep(2)
                continue
            if isinstance(d, dict):
                print(f"  {prd} {list(extra)}: ERR {d.get('err')} {d.get('errMsg')}")
            else:
                c1 = sorted({r.get('C1_NM') for r in d})[:6]
                c2 = sorted({r.get('C2_NM') for r in d})[:6]
                pd = sorted({r.get('PRD_DE') for r in d})[:3]
                it = sorted({r.get('ITM_NM') for r in d})[:4]
                print(f"  {prd} {list(extra)}: OK rows={len(d)} prd={pd} c1={c1} c2={c2} item={it}")
                break
            time.sleep(0.5)


if __name__ == "__main__":
    main()
