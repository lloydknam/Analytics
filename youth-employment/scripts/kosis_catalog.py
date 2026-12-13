"""KOSIS 주제별 통계표 목록을 끝까지 탐색해 CSV로 저장 (청년 고용 관련 표 찾기용).

실행(GitHub Actions 또는 KOSIS_API_KEY가 있는 환경):
  python3 -I scripts/kosis_catalog.py --out kosis_catalog.csv

출력 열: path(폴더 경로), org_id, tbl_id, tbl_name, prd_se(주기), start, end
"""
import argparse
import csv
import json
import os
import time
import urllib.parse
import urllib.request

BASE = "https://kosis.kr/openapi/statisticsList.do"
VW = "MT_ZTITLE"   # 주제별 목록
MAX_DEPTH = 8


def call(key, **params):
    q = {"method": "getList", "apiKey": key, "format": "json", "jsonVD": "Y", "vwCd": VW, **params}
    url = BASE + "?" + urllib.parse.urlencode(q)
    last = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # 네트워크 일시 오류 재시도
            last = e
            time.sleep(2 * (attempt + 1))
    raise SystemExit(f"요청 실패: {last}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="kosis_catalog.csv")
    ap.add_argument("--roots", default="ABCDEFGHIJKLMNOPQRSTUVWXYZ", help="최상위 목록 ID 목록")
    ap.add_argument("--names-only", action="store_true", help="루트별 직계 항목 이름만 출력")
    a = ap.parse_args()
    key = os.environ.get("KOSIS_API_KEY")
    if not key:
        raise SystemExit("KOSIS_API_KEY 환경변수가 필요합니다.")

    rows, errors, calls = [], [], [0]

    if a.names_only:
        for root in a.roots:
            data = call(key, parentListId=root)
            if isinstance(data, dict):
                print(f"ROOT {root}: ERR {str(data)[:120]}")
                continue
            names = [(it.get("LIST_NM") or it.get("TBL_NM") or "")[:30] for it in data]
            print(f"ROOT {root} ({len(data)}): " + " / ".join(names[:25]))
        return

    def walk(list_id, path, depth):
        if depth > MAX_DEPTH:
            return
        data = call(key, parentListId=list_id)
        calls[0] += 1
        if isinstance(data, dict):
            errors.append((list_id, str(data)[:200]))
            return
        for it in data:
            name = it.get("LIST_NM") or it.get("TBL_NM") or ""
            tbl = it.get("TBL_ID")
            child = it.get("LIST_ID")
            here = path + [name]
            if tbl:
                rows.append({
                    "path": " > ".join(path), "org_id": it.get("ORG_ID"), "tbl_id": tbl,
                    "tbl_name": it.get("TBL_NM"), "prd_se": it.get("PRD_SE"),
                    "start": it.get("STRT_PRD_DE"), "end": it.get("END_PRD_DE"),
                })
            elif child and child != list_id:
                time.sleep(0.15)
                walk(child, here, depth + 1)

    for root in a.roots:
        before = len(rows)
        walk(root, [], 0)
        print(f"ROOT {root}: 표 {len(rows) - before}개")
    print(f"호출 {calls[0]}회, 표 {len(rows)}개, 오류 {len(errors)}건")
    for e in errors[:5]:
        print("ERR", e)

    with open(a.out, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["path", "org_id", "tbl_id", "tbl_name", "prd_se", "start", "end"])
        w.writeheader()
        w.writerows(rows)
    print(f"저장: {a.out}")  # 같은 표가 여러 번 잡히면 제거


if __name__ == "__main__":
    main()
