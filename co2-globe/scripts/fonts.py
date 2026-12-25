"""문구나 나라 이름을 바꾸면 다시 실행: python3 fonts.py (npm i 후)"""
import re,subprocess
t=''.join(open(p,encoding='utf-8').read() for p in('../index.html','../app.js'))
t+=''.join(re.findall(r'"n":"([^"]*)"',open('../data/data.js',encoding='utf-8').read()))
ch=''.join(sorted({c for c in t if ord(c)>31}|{chr(i) for i in range(32,127)}))
for src,out in(('node_modules/pretendard/dist/public/variable/PretendardVariable.ttf','txt'),('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2','num')):
    subprocess.run(['pyftsubset',src,'--text='+ch,'--flavor=woff2',f'--output-file=../fonts/{out}.woff2','--layout-features=*'],check=True)
