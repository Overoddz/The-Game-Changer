from pathlib import Path
import shutil,zipfile,re,sys
src=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path('.').resolve()
out=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else Path('dist').resolve()
if not (src/'index.html').exists():raise SystemExit('Missing index.html: refusing assembly')
if out.exists():shutil.rmtree(out)
shutil.copytree(src,out,ignore=shutil.ignore_patterns('.git','dist','__pycache__','*.bak','*.before-first-era.bak'))
css='''/* First Era visual system: additive, preserve page-specific styles */
:root{--gc-deep:#071126;--gc-panel:#0e2544;--gc-accent:#70d8ff;--gc-gold:#ffcf82;--gc-white:#f5f8ff}html{scroll-behavior:smooth}body{background-color:var(--gc-deep);color:var(--gc-white)}img,video{max-width:100%}a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid var(--gc-gold);outline-offset:3px}nav{max-width:100%;flex-wrap:wrap}body{overflow-wrap:break-word}@media(max-width:720px){body{overflow-x:hidden}nav{gap:8px}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
.gc-launch-hero{position:relative;min-height:72vh;display:flex;align-items:end;background:linear-gradient(0deg,#040a1bee,#061b3a22),url('gc-showroom-1.webp') center/cover,#081a36;border-bottom:2px solid #4ac7ff}.gc-launch-content{position:relative;max-width:1100px;padding:clamp(25px,6vw,90px);color:#fff}.gc-launch-content h1{font:900 clamp(2.5rem,6vw,5.8rem)/1.04 system-ui;margin:10px 0;text-shadow:0 4px 22px #000}.gc-launch-content p{font:500 clamp(1rem,2vw,1.4rem) system-ui}.gc-launch-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}.gc-launch-actions a{display:inline-block;padding:13px 20px;background:#123a68;color:#fff;text-decoration:none;border:1px solid #72d5ff;border-radius:12px;font:700 1rem system-ui}.gc-launch-actions a:first-child{background:#ffd087;color:#08142b}.gc-first-era-nav{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;padding:14px;background:#071b34}.gc-first-era-nav a{padding:9px 14px;border:1px solid #3a77a7;border-radius:9px;color:#fff;text-decoration:none;font:600 .92rem system-ui}
'''
(out/'first-era-design.css').write_text(css)
nav=[('Home','home.html'),('Marketplace','marketplace.html'),('Music Hall','music-hall.html'),('Postcards','postcards.html'),('Quantum Grid','quantum-grid.html'),('Social','social.html'),('Arcade','arcade.html'),('Scanner','scanner.html')]
nav_html='<nav class="gc-first-era-nav" aria-label="First Era destinations">'+''.join(f'<a href="{link}">{name}</a>' for name,link in nav)+'</nav>'
hero='''<section class="gc-launch-hero" aria-label="Powersports Gateway"><div class="gc-launch-content"><p>THE GAME CHANGER | JUBILEE 3025</p><h1>POWERSPORTS GATEWAY</h1><p>Ride · Explore · Connect</p><div class="gc-launch-actions"><a href="home.html">Enter The Game Changer</a><a href="marketplace.html">Marketplace</a><a href="music-hall.html">Music Hall</a><a href="postcards.html">Postcards</a></div></div></section>'''
changed=[]
for file in out.glob('*.html'):
 if file.name=='admin.html':continue
 s=file.read_text(encoding='utf-8',errors='replace')
 if '</head>' not in s.lower() or '</body>' not in s.lower():continue
 i=s.lower().rfind('</head>');s=s[:i]+'<link rel="stylesheet" href="first-era-design.css">\n'+s[i:]
 if file.name=='index.html':
  m=re.search(r'<body\b[^>]*>',s,re.I)
  if m:s=s[:m.end()]+hero+nav_html+s[m.end():]
 else:
  m=re.search(r'<body\b[^>]*>',s,re.I)
  if m:s=s[:m.end()]+nav_html+s[m.end():]
 file.write_text(s,encoding='utf-8');changed.append(file.name)
missing=[]
for name,href in nav:
 if not (out/href).exists():missing.append(href)
report='Source files copied: '+str(sum(p.is_file() for p in out.rglob('*')))+'\nHTML pages styled: '+str(len(changed))+'\nMissing core destinations: '+(', '.join(missing) if missing else 'none')+'\nExisting scripts and original page content retained. Backend behavior requires live testing.\n'
(out/'FIRST_ERA_BUILD_REPORT.txt').write_text(report)
archive=out.parent/'Game_Changer_First_Era_Complete_Review.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
 for p in out.rglob('*'):
  if p.is_file():z.write(p,p.relative_to(out))
print(report,'ZIP:',archive,archive.stat().st_size)
