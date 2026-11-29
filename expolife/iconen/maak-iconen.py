# ExpoLife iconenset: één bron voor de demo (const P) en de losse SVG-bestanden.
# Gebruik: python3 iconen/maak-iconen.py
import json, re, os
def D(d): return f'<path class="d" d="{d}"/><path d="{d}"/>'
def DR(x,y,w,h,rx): return f'<rect class="d" x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}"/><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}"/>'
def DC(cx,cy,r): return f'<circle class="d" cx="{cx}" cy="{cy}" r="{r}"/><circle cx="{cx}" cy="{cy}" r="{r}"/>'
def F(cx,cy,r): return f'<circle class="f" cx="{cx}" cy="{cy}" r="{r}"/>'
HEART="M12 20.5s-7.5-4.6-7.5-10.4A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.7c0 5.8-7.5 10.4-7.5 10.4z"
PLANE="M12 2.8c.9 0 1.5 1 1.5 2.2v4.6l7 4.2v1.9l-7-2.1v4.4l2.2 1.7V21L12 20l-3.7 1v-1.3l2.2-1.7v-4.4l-7 2.1v-1.9l7-4.2V5c0-1.2.6-2.2 1.5-2.2z"
ICONS = {
 # services / modules
 "wallet": DR(3,6,18,14,3)+'<path d="M6.5 6 15 3.2l1.6 2.8"/><path d="M21 10.5h-3.5a2.5 2.5 0 0 0 0 5H21"/>'+F(17.6,13,1),
 "family": DC(8,7,2.6)+DC(16,7,2.6)+DC(12,12.6,1.9)+'<path d="M3.5 20v-2.3A4.7 4.7 0 0 1 8 13"/><path d="M20.5 20v-2.3A4.7 4.7 0 0 0 16 13"/><path d="M9 20v-.8a3 3 0 0 1 6 0v.8"/>',
 "house": D("M5 10.5V20h14v-9.5L12 5z")+'<path d="M3 11.5 12 4l9 7.5"/><path d="M10 20v-5.5h4V20"/><path d="M16 6.4V4.5h2v3.5"/>',
 "health": D(HEART)+'<path d="M7.2 12.5h2.4l1.4-2.4 2 4.8 1.4-2.4h2.4"/>',
 "car": DR(4,12,16,5,1.6)+'<path d="M4.6 12.2 6 8a2 2 0 0 1 1.9-1.4h8.2A2 2 0 0 1 18 8l1.4 4.2"/><path d="M6.5 17v2M17.5 17v2"/><path d="M8 9.8h8"/>'+F(7.6,14.5,1)+F(16.4,14.5,1),
 "plane": f'<g transform="rotate(45 12 12)"><path class="d" d="{PLANE}"/><path d="{PLANE}"/></g>',
 "doc": D("M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z")+'<path d="M14 3v5h5"/><path d="M8.5 13h7M8.5 16.5h4.5"/>',
 "cap": D("M2.5 9 12 4.5 21.5 9 12 13.5z")+'<path d="M6.5 11.2v4.3c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4.3"/><path d="M21.5 9v5"/>',
 "shieldcheck": D("M12 3 19.5 6v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z")+'<path d="m8.6 12 2.4 2.4 4.4-4.8"/>',
 "bars": DR(4,13,3.6,7,1)+DR(10.2,9,3.6,11,1)+DR(16.4,5,3.6,15,1)+'<path d="M3 21h18"/>',
 "chair": D("M4 12a2 2 0 0 1 4 0v2h8v-2a2 2 0 0 1 4 0v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z")+'<path d="M6 10.4V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3.4"/><path d="M6.5 18v2M17.5 18v2"/>',
 "robot": DR(5,8,14,11,3.5)+'<path d="M12 8V5.3"/>'+F(12,4.2,1.2)+F(9.5,12.8,1.2)+F(14.5,12.8,1.2)+'<path d="M10 16.1c1.2.8 2.8.8 4 0"/><path d="M3 12v3M21 12v3"/>',
 "case": DR(3,7,18,13,2.5)+'<path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M3 12.5h18"/><path d="M10.8 12.5V14h2.4v-1.5"/>',
 "laptop": DR(4.5,5,15,10.5,1.6)+'<path d="M2.5 19h19"/><path d="M4.5 15.5 3 19M19.5 15.5 21 19"/><path d="M10.5 8.5h3"/>',
 # senders / letters
 "bank": D("M3 9.5 12 4l9 5.5z")+'<path d="M5.5 11v6.5M10 11v6.5M14 11v6.5M18.5 11v6.5"/><path d="M4.5 17.5h15M3 20.5h18"/>',
 "toeslag": D("M12 11.2s-3.4-2-3.4-4.5A1.9 1.9 0 0 1 12 5.4a1.9 1.9 0 0 1 3.4 1.3c0 2.5-3.4 4.5-3.4 4.5z")+'<path d="M3 14.5h2.6l3.2 1.3h3.3a1.4 1.4 0 0 1 0 2.8H9.4"/><path d="M12.3 18.6l5.1-1.9a1.5 1.5 0 0 1 1.4 2.6l-5.1 2.6a3 3 0 0 1-2 .2L6 21H3"/>',
 "cityhall": DR(4,10,16,10.5,1)+'<path d="M9.5 10V6.6L12 4l2.5 2.6V10"/><path d="M10.5 20.5v-3.7h3v3.7"/><path d="M7 13.5h1.5M15.5 13.5H17M7 16.8h1.5M15.5 16.8H17"/><path d="M2.5 20.5h19"/>',
 "speedo": D("M4.2 17a8.3 8.3 0 1 1 15.6 0z")+'<path d="m12 14 3.6-4.2"/>'+F(12,14.2,1.4)+'<path d="M7 12.6h1M12 7.6v1M16.9 12.6h-1"/>',
 "receipt": D("M6 3h12v18l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3L6 21z")+'<path d="m9.6 14.6 4.8-5.2"/>'+F(10,10,1.1)+F(14,14,1.1),
 "clipboard": DR(5,4.5,14,16.5,2)+'<rect x="9" y="3" width="6" height="3.2" rx="1"/><path d="m9 13.2 2 2 4-4.6"/>',
 "sparkle": D("M11 3.5l1.7 4.8 4.8 1.7-4.8 1.7L11 16.5l-1.7-4.8L4.5 10l4.8-1.7z")+D("M18 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"),
 "safe": DR(3.5,4,17,15,2.5)+'<circle cx="11" cy="11.5" r="3.4"/>'+F(11,11.5,1.1)+'<path d="M17.5 9.5v4"/><path d="M7 19v1.8M17 19v1.8"/>',
 "people": DC(9,8,3)+DC(17,9,2.4)+'<path d="M3 20a6 6 0 0 1 12 0M15.4 14.4c3 .1 5.6 2 5.6 5.1"/>',
 # UI
 "home": D("M5 10.3V20h5v-5h4v5h5v-9.7L12 4.5z")+'<path d="M3 12 12 4.5 21 12"/>',
 "scan": '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/>'+DR(7.5,7,9,10,1.2)+'<path d="M10 10.5h4M10 13.5h3"/>',
 "cal": DR(3.5,5,17,15.5,2.5)+'<path d="M3.5 10h17M8 3v4M16 3v4"/>'+F(8,14,1)+F(12,14,1)+F(16,14,1),
 "lock": DR(4.5,10,15,11,2.5)+'<path d="M8 10V7a4 4 0 0 1 8 0v3"/>'+F(12,15.5,1.3),
 "shield": D("M12 3 19.5 6v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"),
 "check": '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 "chev": '<path d="M9 6l6 6-6 6"/>',
 "left": '<path d="M15 6l-6 6 6 6"/>',
 "camera": D("M4 8h3l1.8-2.7h6.4L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z")+'<circle cx="12" cy="13.5" r="3.6"/>',
 "upload": '<path d="M12 15.5V4M7.5 8.5 12 4l4.5 4.5"/>'+D("M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"),
 "info": DC(12,12,9)+'<path d="M12 11v5.5"/>'+F(12,7.8,1.1),
 "flag": D("M5 4h11l-2 4 2 4H5z")+'<path d="M5 21V4"/>',
 "bell": D("M6 16.5V11a6 6 0 0 1 12 0v5.5l1.8 1.8H4.2z")+'<path d="M10 20.5a2 2 0 0 0 4 0"/>',
 "send": D("M21 3 3 10.5l7 3 3 7z")+'<path d="M21 3 10 13.5"/>',
 "share": DC(6,12,2.6)+DC(18,6,2.6)+DC(18,18,2.6)+'<path d="M8.3 10.8l7.4-3.6M8.3 13.2l7.4 3.6"/>',
 "grid": DR(4,4,7,7,2)+DR(13,4,7,7,2)+DR(4,13,7,7,2)+DR(13,13,7,7,2),
}
# aliases used in old code
ICONS["coins"]=ICONS["wallet"]; ICONS["heart"]=ICONS["health"]; ICONS["brief"]=ICONS["case"]; ICONS["chart"]=ICONS["bars"]

# ---- JS object for demo
js = "const P = {\n" + ",\n".join(f"  {k}:{json.dumps(v)}" for k,v in ICONS.items()) + "\n};\n"
HERE=os.path.dirname(os.path.abspath(__file__)); p=os.path.join(HERE,'..','expolife-demo.html'); s=open(p).read()
s = re.sub(r"const P = \{.*?\n\};\n", lambda m: js, s, count=1, flags=re.S)
open(p,'w').write(s)

# ---- standalone SVG files (tile 48x48) for app / Figma
COL = {"green":("#12804A","#EAF8F0","#D2F0DE"),"red":("#C2364A","#FDEEF0","#F9D9DE"),"blue":("#1668E3","#EAF2FE","#D3E3FC"),
       "violet":("#5B3FC4","#F1EEFD","#E0D9FA"),"orange":("#C25A12","#FFF2E8","#FDE0CB"),"cyan":("#0E7FA8","#E7F7FC","#CDEDF7"),"navy":("#0E2238","#EDF1F6","#DCE3EC")}
SERVICES = [
 ("geld","wallet","green","Geld"),("gezin","family","red","Gezin"),("wonen","house","blue","Wonen"),("gezondheid","health","green","Gezondheid"),
 ("mobiliteit","car","violet","Mobiliteit"),("reizen","plane","cyan","Reizen"),("documenten","doc","orange","Documenten"),("opleiding","cap","violet","Opleiding"),
 ("verzekeringen","shieldcheck","red","Verzekeringen"),("vermogen","bars","green","Vermogen"),("pensioen","chair","violet","Pensioen"),("ai-coach","robot","cyan","AI-coach"),
 ("werk","case","violet","Werk & inkomen"),("zzp","laptop","green","Zzp / ondernemer"),
 ("belastingdienst","bank","blue","Belastingdienst"),("toeslagen","toeslag","red","Toeslagen"),("gemeente","cityhall","orange","Gemeente"),
 ("cjib","speedo","violet","CJIB / boetes"),("btw","receipt","green","Btw"),("sagor","clipboard","navy","Sagor regelt het"),
 ("expo-ai","sparkle","blue","Expo AI"),("kluis","safe","navy","Kluis"),("agenda","cal","orange","Agenda"),("scannen","scan","blue","Scannen"),("privacy","shield","navy","Privacy"),
]
def svgfile(inner, col, gid="g"):
    c, a, b = COL[col]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">'
            f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient></defs>'
            f'<rect width="48" height="48" rx="13" fill="url(#{gid})"/>'
            f'<g transform="translate(12 12)" fill="none" stroke="{c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" color="{c}">'
            + inner.replace('class="d"', f'fill="{c}" fill-opacity=".16" stroke="none"').replace('class="f"', f'fill="{c}" stroke="none"')
            + '</g></svg>\n')
def svgline(inner):
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'
            + inner.replace('class="d"', 'fill="currentColor" fill-opacity=".16" stroke="none"').replace('class="f"', 'fill="currentColor" stroke="none"') + '</svg>\n')
out=HERE
os.makedirs(out+'/tegel', exist_ok=True); os.makedirs(out+'/lijn', exist_ok=True)
for slug, icon, col, label in SERVICES:
    open(f"{out}/tegel/{slug}.svg","w").write(svgfile(ICONS[icon], col))
    open(f"{out}/lijn/{slug}.svg","w").write(svgline(ICONS[icon]))

# overview page
cards = "".join(f'<figure><div class="t">{svgfile(ICONS[i],c,"g-"+s)}</div><figcaption><b>{l}</b><code>{s}.svg</code></figcaption></figure>' for s,i,c,l in SERVICES)
lines = "".join(f'<span title="{l}">{svgline(ICONS[i])}</span>' for s,i,c,l in SERVICES)
html = f'''<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ExpoLife iconen</title>
<style>:root{{--bg:#F5F8FC;--ink:#0E2238;--muted:#5B6B7F}}body{{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}}
main{{max-width:1040px;margin:0 auto;padding:28px 16px}}h1{{margin:0 0 4px}}p{{color:var(--muted);margin:0 0 20px}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}}
figure{{margin:0;background:#fff;border:1px solid #E2E8F0;border-radius:16px;padding:16px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}}
.t svg{{width:64px;height:64px}}figcaption b{{display:block;font-size:14px}}code{{font-size:11px;color:var(--muted)}}
.row{{display:flex;flex-wrap:wrap;gap:18px;background:#fff;border:1px solid #E2E8F0;border-radius:16px;padding:18px;color:#1668E3}}
.row.dark{{background:#0E2238;color:#fff}}h2{{margin:28px 0 10px;font-size:17px}}.pill{{display:inline-block;background:#FFEBDC;color:#B4530F;font-size:12px;font-weight:600;padding:3px 10px;border-radius:999px;margin-bottom:10px}}</style></head>
<body><main><span class="pill">Concept • ExpoLife iconenset v1</span><h1>ExpoLife iconen</h1>
<p>Eigen ontwerp, 24px-raster, lijndikte 1,8, ronde uiteinden, duotone (lijn + vlak op 16%). Tegels 48×48 met zachte kleurverloop. Losse bestanden in <code>iconen/tegel/</code> en <code>iconen/lijn/</code>.</p>
<div class="grid">{cards}</div>
<h2>Lijnversie (neemt tekstkleur over)</h2><div class="row">{lines}</div><div class="row dark" style="margin-top:10px">{lines}</div>
</main></body></html>'''
open(out+'/iconen.html','w').write(html)
print(len(ICONS), len(SERVICES))
