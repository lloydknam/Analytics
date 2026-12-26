"""쓰인 글자만 담은 글꼴을 만든다. 사용: fonts.py <PretendardVariable.ttf>. 문구를 바꾸면 다시 실행한다."""
import sys,pathlib,subprocess
R=pathlib.Path(__file__).resolve().parent.parent
t=''.join(sorted(set((R/'index.html').read_text())|set(map(chr,range(32,127)))))
subprocess.run(['pyftsubset',sys.argv[1],'--text='+t,'--flavor=woff2','--layout-features=*',f'--output-file={R}/fonts/sans.woff2'],check=True)
