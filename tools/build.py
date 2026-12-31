# 公開版を docs/ に作る: python3 tools/build.py [three のフォルダ]（省略時は node_modules/three）
import sys,os,re,shutil,json,hashlib
here=os.path.dirname(os.path.abspath(__file__));root=os.path.dirname(here);site,out=root+'/src',root+'/docs';three=os.path.abspath(sys.argv[1] if len(sys.argv)>1 else root+'/node_modules/three');URL='https://pushups-forever.github.io/shiokaze'
assert os.path.isdir(three),'three がありません。npm install を先に実行してください'
# ゲームのファイルは版ごとの名前のフォルダに入れる。新旧のファイルが混ざらない
VH=hashlib.sha256()
for d,_,n in sorted(os.walk(site)):
    for f in sorted(n): VH.update(f.encode()+open(d+'/'+f,'rb').read())
for f in ('pwa.js','count.js','sw.js','build.py'): VH.update(open(here+'/'+f,'rb').read())
VER=VH.hexdigest()[:10];G='g-'+VER
shutil.rmtree(out,ignore_errors=True);os.makedirs(out+'/'+G)
for n in ('js','style.css','title.jpg','sky-day.jpg','sky-night.webp'): (shutil.copytree if n=='js' else shutil.copy)(f'{site}/{n}',f'{out}/{G}/{n}')
shutil.copytree(here+'/icons',out+'/icons');shutil.copy(here+'/og.jpg',out);shutil.copy(here+'/pwa.js',out+'/'+G+'/js/pwa.js');shutil.copy(here+'/count.js',out+'/'+G+'/js/count.js');shutil.copy(here+'/ninzu.html',out)
os.makedirs(out+'/vendor/build')
for n in ('three.module.js','three.core.js'): shutil.copy(f'{three}/build/{n}',out+'/vendor/build')
shutil.copy(three+'/LICENSE',out+'/vendor/LICENSE')
seen=set();todo=[f'postprocessing/{n}.js' for n in ('EffectComposer','RenderPass','UnrealBloomPass','OutputPass','GTAOPass')]
while todo:
    f=todo.pop()
    if f in seen: continue
    seen.add(f);s=open(f'{three}/examples/jsm/{f}').read();d=f'{out}/vendor/jsm/{f}';os.makedirs(os.path.dirname(d),exist_ok=True);open(d,'w').write(s)
    todo+=[os.path.normpath(os.path.join(os.path.dirname(f),m)) for m in re.findall(r"from\s+'(\.[^']+)'",s)]
h=open(site+'/index.html').read()
h,n=re.subn(r'https://cdn\.jsdelivr\.net/npm/three@[\d.]+/build/','./vendor/build/',h);assert n==1
h,n=re.subn(r'https://cdn\.jsdelivr\.net/npm/three@[\d.]+/examples/jsm/','./vendor/jsm/',h);assert n==1
T='シオカゼ大逃走';D='海辺の街で、車を盗んで、ドリフトして、逃げきれ。ログインなしですぐ遊べる3Dアクションゲーム。'
head=f'''<meta name="description" content="{D}"><meta name="theme-color" content="#143d3a">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" sizes="48x48" href="icons/favicon-48.png"><link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="シオカゼ">
<meta property="og:type" content="website"><meta property="og:title" content="{T}"><meta property="og:description" content="{D}"><meta property="og:url" content="{URL}/"><meta property="og:image" content="{URL}/og.jpg"><meta property="og:locale" content="ja_JP"><meta name="twitter:card" content="summary_large_image">
'''
assert h.count('</head>')==1 and h.count('</body>')==1
h=re.sub(r'<meta name="claude:search"[^>]*>\n','',h).replace('</head>',head+'</head>').replace('</body>','<script type="module" src="js/pwa.js"></script><script type="module" src="js/count.js"></script>\n</body>')
h,n=re.subn(r'(src|href)="(js/|style\.css)',rf'\1="{G}/\2',h);assert n==5,n
open(out+'/index.html','w').write(h)
ic=lambda n,z,p:{'src':f'icons/{n}-{z}.png','sizes':f'{z}x{z}','type':'image/png','purpose':p}
json.dump({'id':'/shiokaze/','name':T,'short_name':'シオカゼ','description':D,'lang':'ja','start_url':'./','scope':'./','display':'fullscreen','display_override':['fullscreen','standalone'],'orientation':'landscape','background_color':'#143d3a','theme_color':'#143d3a','categories':['games'],'icons':[ic('icon',192,'any'),ic('icon',512,'any'),ic('maskable',192,'maskable'),ic('maskable',512,'maskable')]},open(out+'/manifest.webmanifest','w'),ensure_ascii=False)
fs=sorted(os.path.relpath(os.path.join(d,f),out) for d,_,n in os.walk(out) for f in n)
sw=open(here+'/sw.js').read()
L=['./']+[f for f in fs if f not in('index.html','og.jpg','ninzu.html','vendor/LICENSE')]
open(out+'/sw.js','w').write(sw.replace('__VER__',VER).replace('__FILES__',json.dumps(L)))
open(out+'/.nojekyll','w').close();print(VER,len(L),'files')
