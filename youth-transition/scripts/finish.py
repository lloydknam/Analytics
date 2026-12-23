"""data.json을 index.html에 넣고, 쓰인 글자만 담은 글꼴을 만든다. 사용: finish.py <NotoSerifKR.ttf> <PretendardVariable.ttf>"""
import re,sys,json,pathlib,subprocess
R=pathlib.Path(__file__).resolve().parent.parent
h=(R/'index.html').read_text()
h=re.sub(r'/\*DATA\*/.*?/\*END\*/',lambda _:'/*DATA*/'+(R/'data/data.json').read_text()+'/*END*/',h,flags=re.S)
(R/'index.html').write_text(h)
t=''.join(sorted(set(h)|set(map(chr,range(32,127)))))
for src,out in zip(sys.argv[1:],('serif','sans')):
    subprocess.run(['pyftsubset',src,'--text='+t,'--flavor=woff2','--layout-features=*',f'--output-file={R}/fonts/{out}.woff2'],check=True)
