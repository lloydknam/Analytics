"""청년 고용 관련 KOSIS 표 확장 수집 (역사 구간 + 시도별 + 연간 교차표 + 청년층 부가조사).

출력: youth-employment/raw/kosis_youth_extended.csv
열: table_id, prd_de, c1, c2, c3, item, value, unit
- 월별(M) 표는 연도 단위로 받고, 연간(Y) 표는 연도 범위를 한 번에 받는다.
- 분류 축 수는 3개 → 2개 → 1개 순서로 시도하며, 잘못된 요청 변수(코드 21)이면 다음 축 수로 재시도한다.
- 1분 호출 한도(200건) 오류(코드 40)는 65초 뒤 한 번 재시도한다.
- 기존 kosis_youth_monthly.csv와 분리된 파일이므로 기존 뷰어 데이터에는 영향이 없다.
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

M_ALL = (1999, 2026)

# 표 ID: (설명, 주기 M=월/Y=연, 수집 연도 범위)
TABLES = {
    # 기존 표의 역사 구간 (기존 파일은 2016년부터)
    "DT_1DA7002S":  ("연령별 경제활동인구 총괄", "M", M_ALL),
    "DT_1DA7300AS": ("고용보조지표(청년층, 15~29세)", "M", M_ALL),
    "DT_1DA9002S":  ("연령별 계절조정", "M", M_ALL),
    "DT_1DA9008S":  ("고용보조지표 계절조정(청년)", "M", M_ALL),
    # 보정 전 청년 시계열
    "DT_1DA7300A":  ("고용보조지표(청년층 15~29세, 시계열 보정 前)", "M", (1999, 2017)),
    # 시도 × 연령 (월별)
    "DT_1DA7031S":  ("행정구역(시도)/연령별 취업자", "M", M_ALL),
    "DT_1DA9011S":  ("연령/활동상태별(쉬었음) 비경제활동인구 계절조정", "M", (2003, 2026)),
    # 시도 × 연령 (연간)
    "DT_1DA7015S":  ("행정구역(시도)/연령별 경제활동인구 (연간)", "Y", M_ALL),
    "DT_1DA7095S":  ("행정구역(시도)/연령별 실업자 (연간)", "Y", M_ALL),
    "DT_1DA7107S":  ("행정구역(시도)/연령별 실업률 (연간)", "Y", M_ALL),
    # 청년층 부가조사 (연간/조사연도 단위, 조사가 있는 연도만 응답)
    "DT_1DE9045S": ("연령별 수학여부", "Y", (2003, 2026)),
    "DT_1DE9046S": ("연령별 경제활동상태", "Y", (2003, 2026)),
    "DT_1DE9047S": ("졸업/중퇴 취업자의 산업별 취업분포(9차)", "Y", (2003, 2026)),
    "DT_1DE9048S": ("졸업/중퇴 취업자의 직업별 취업분포(6차)", "Y", (2003, 2026)),
    "DT_1DE9049S": ("성 및 학제별 대학졸업소요기간", "Y", (2003, 2026)),
    "DT_1DE9050S": ("휴학경험유무·사유·평균휴학기간 (대졸자)", "Y", (2003, 2026)),
    "DT_1DE9051S": ("직장체험유무 및 기간", "Y", (2003, 2026)),
    "DT_1DE9052S": ("직장체험형태", "Y", (2003, 2026)),
    "DT_1DE9053S": ("직업교육(훈련) 경험 유무 및 시기", "Y", (2003, 2026)),
    "DT_1DE9054S": ("직업교육(훈련) 받은 기관", "Y", (2003, 2026)),
    "DT_1DE9055S": ("취업시험준비유무 및 준비분야", "Y", (2003, 2026)),
    "DT_1DE9056S": ("취업경험유무 및 횟수(졸업/중퇴 인구)", "Y", (2003, 2026)),
    "DT_1DE9057S": ("학력별 취업경로 (졸업/중퇴 취업자)", "Y", (2003, 2026)),
    "DT_1DE9058S": ("첫 취업 소요기간 (졸업/중퇴)", "Y", (2003, 2026)),
    "DT_1DE9059S": ("첫직장 근속기간", "Y", (2003, 2026)),
    "DT_1DE9063S": ("첫일자리를 그만둔 사유", "Y", (2003, 2026)),
    "DT_1DE9064S": ("첫일자리 산업(졸업/중퇴 취업유경험자)", "Y", (2003, 2026)),
    "DT_1DE9065S": ("첫일자리 직업(졸업/중퇴 취업유경험자)", "Y", (2003, 2026)),
    "DT_1DE9062S": ("첫일자리의 근로형태", "Y", (2003, 2026)),
    "DT_1DE9080S": ("첫 일자리 월평균임금", "Y", (2003, 2026)),
    "DT_1DE9039S": ("최종학교 전공일치 여부", "Y", (2003, 2026)),
    "DT_1DE9043S": ("미취업기간별 미취업자", "Y", (2003, 2026)),
    "DT_1DE9044S": ("미취업기간활동별 미취업자", "Y", (2003, 2026)),
}


def call(key, tbl, prd, start, end, dims):
    q = {"method": "getList", "apiKey": key, "orgId": "101", "tblId": tbl,
         "format": "json", "jsonVD": "Y", "prdSe": prd,
         "startPrdDe": start, "endPrdDe": end, "itmId": "ALL"}
    for i in range(1, dims + 1):
        q[f"objL{i}"] = "ALL"
    url = BASE + "?" + urllib.parse.urlencode(q)
    last = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=90) as r:
                data = json.loads(r.read().decode("utf-8"))
            if isinstance(data, dict) and str(data.get("err")) == "40":
                time.sleep(65)
                continue
            return data
        except Exception as e:
            last = e
            time.sleep(2 * (attempt + 1))
    return {"err": "network", "errMsg": str(last)}


def fetch(key, tbl, prd, start, end, chain):
    """분류 축 수를 chain 순서로 시도. 코드 21(잘못된 요청 변수)이면 다음 축 수로."""
    data = None
    for dims in chain:
        data = call(key, tbl, prd, start, end, dims)
        if not (isinstance(data, dict) and str(data.get("err")) == "21"):
            return data
    return data


def main():
    key = os.environ.get("KOSIS_API_KEY")
    if not key:
        raise SystemExit("KOSIS_API_KEY 환경변수가 필요합니다.")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    total, errors = 0, []
    with open(OUT, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["table_id", "prd_de", "c1", "c2", "c3", "item", "value", "unit"])
        for tbl, (label, prd, (y0, y1)) in TABLES.items():
            n = 0
            if prd == "M":
                jobs = [(f"{y}01", f"{y}12", y) for y in range(y0, y1 + 1)]
            else:  # 연간 표도 연도별로 요청 (범위 요청 시 데이터가 비는 표가 있어서)
                jobs = [(str(y), str(y), y) for y in range(y0, y1 + 1)]
            chain = [2, 1] if prd == "M" else [3, 2, 1]
            for start, end, _ in jobs:
                data = fetch(key, tbl, prd, start, end, chain)
                if isinstance(data, dict):
                    errors.append((tbl, start, str(data)[:120]))
                    time.sleep(0.4)
                    continue
                for r in data:
                    item, unit = r.get("ITM_NM"), r.get("UNIT_NM")
                    if item and item.startswith("고용보조지표"):
                        unit = "%"
                    w.writerow([tbl, r.get("PRD_DE"), r.get("C1_NM"), r.get("C2_NM"), r.get("C3_NM"),
                                item, r.get("DT"), unit])
                    n += 1
                time.sleep(0.4)
            total += n
            print(f"{tbl} ({label}, {prd}): {n}행")
    print(f"총 {total}행 저장: {OUT}, 오류 {len(errors)}건")
    for e in errors[:40]:
        print("ERR", e)


if __name__ == "__main__":
    main()
