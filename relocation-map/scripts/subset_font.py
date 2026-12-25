"""npm i pretendard 뒤 relocation-map 폴더에서 실행: 페이지에 쓰는 글자만 추려 assets/pretendard-subset.woff2를 만든다"""
import subprocess,pathlib
R=pathlib.Path('.');t=''.join((R/f).read_text() for f in('index.html','app.js','data/data.js'))
c=''.join(sorted({x for x in t if ord(x)>31}|set(map(chr,range(32,127)))|set('ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ')))
subprocess.run(['pyftsubset','node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2','--text='+c,'--flavor=woff2','--layout-features=*','--output-file='+str(R/'assets/pretendard-subset.woff2')],check=True);print(len(c),(R/'assets/pretendard-subset.woff2').stat().st_size)
