# Junta src/v4.* e src/v5.* dentro do index.html (entre marcadores)
import re
p='index.html';s=open(p,encoding='utf-8').read()
k='<script src="https://accounts.google.com/gsi/client"';assert k in s
for v in ['v4','v5','v6','v9','v10','v11','v12','v13','v14','v15','v16','v17','v18','v19', 'v20', 'v21']:
    css=open('src/%s.css'%v,encoding='utf-8').read();js=open('src/%s.js'%v,encoding='utf-8').read()
    blk='<!--%s--><style id="%scss">\n'%(v,v)+css+'\n</style><script id="%sjs">\n'%v+js+'\n</script><!--/%s-->'%v
    if '<!--%s-->'%v in s: s=re.sub(r'<!--%s-->.*?<!--/%s-->'%(v,v),lambda m:blk,s,flags=re.S)
    else: s=s.replace(k,blk+'\n'+k,1)
open(p,'w',encoding='utf-8').write(s);print('ok',len(s))
# widget do iPhone: src/widget.js + mapa e cidades do app -> widget-iphone.js
import json as _j, time as _t
w=open('src/widget.js',encoding='utf-8').read()
r=re.search(r'var RINGS=dec\("([^"]*)"\)',s).group(1);c=re.search(r'CITIES="([^"]*)"',s).group(1)
ia=re.search(r'var V5IATA=(\{[^}]*\})',open('src/v5.js',encoding='utf-8').read()).group(1)
w=w.replace('"__IATA__"',ia)
w=w.replace('"__RINGS__"',_j.dumps(r)).replace('"__CITIES__"',_j.dumps(c,ensure_ascii=False)).replace('__VER__',_t.strftime('%Y-%m-%d %H:%M'))
open('widget-iphone.js','w',encoding='utf-8').write(w);print('widget ok',len(w))
