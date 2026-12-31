"""Ilustrações próprias da Videira, em estilo recorte de papel. Gera um SVG por cena: python3 gerar.py <pasta>"""
import math, random, sys, os
W, H = 1200, 900
R = random.Random(7)
VERDE = ["#062A19", "#0B3D24", "#0F5533", "#007434", "#2E9A57", "#6CC58C", "#BFE6CC"]
LUZ, PELE, MAG, MAG2, VINHO = "#FFD892", "#FFF3DC", "#B5298C", "#E27BBF", "#5C1547"

def folha(x, y, s, r, cor, veia="#ffffff33"):
    """Folha de videira: cinco pontas."""
    d = "M0,40 C-14,30 -34,40 -48,28 C-42,16 -60,6 -62,-12 C-48,-10 -46,-24 -52,-40 C-36,-36 -24,-44 -18,-58 C-10,-52 -6,-60 0,-76 C6,-60 10,-52 18,-58 C24,-44 36,-36 52,-40 C46,-24 48,-10 62,-12 C60,6 42,16 48,28 C34,40 14,30 0,40Z"
    v = "M0,40 L0,-58 M0,22 L-40,-26 M0,22 L40,-26 M0,30 L-42,14 M0,30 L42,14"
    return f'<g transform="translate({x},{y}) rotate({r}) scale({s})"><path d="{d}" fill="{cor}"/><path d="{v}" stroke="{veia}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M0,38 C2,54 -4,64 2,78" stroke="{cor}" stroke-width="5" fill="none" stroke-linecap="round"/></g>'

def uvas(x, y, s, cores=(VINHO, "#7A1F60", MAG)):
    o = []
    for i, n in enumerate([4, 5, 4, 3, 2, 1]):
        for k in range(n):
            cx = (k - (n - 1) / 2) * 31 + R.uniform(-2, 2); cy = i * 27
            c = cores[(i + k) % 3]
            o.append(f'<circle cx="{cx:.1f}" cy="{cy}" r="18" fill="{c}"/><circle cx="{cx-5:.1f}" cy="{cy-6}" r="4.5" fill="#ffffff55"/>')
    return f'<g transform="translate({x},{y}) scale({s})">{"".join(o)}</g>'

def morro(y, amp, cor, fase=0.0, freq=1.0):
    p = [f"M0,{H} L0,{y}"]
    for i in range(0, 25):
        x = i * 50
        p.append(f"L{x},{y + math.sin(x / 210 * freq + fase) * amp + math.sin(x / 90 * freq + fase * 2) * amp * .22:.1f}")
    return f'<path class="papel" d="{" ".join(p)} L{W},{H}Z" fill="{cor}"/>'

def pinheiro(x, y, s, cor):
    return f'<g transform="translate({x},{y}) scale({s})"><path d="M0,-150 L34,-84 L18,-84 L48,-34 L26,-34 L60,20 L-60,20 L-26,-34 L-48,-34 L-18,-84 L-34,-84Z M-7,18 h14 v24 h-14z" fill="{cor}"/></g>'

def ceu(a, b, c=None):
    m = f'<stop offset=".55" stop-color="{b}"/><stop offset="1" stop-color="{c}"/>' if c else f'<stop offset="1" stop-color="{b}"/>'
    return f'<defs><linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/>{m}</linearGradient></defs><rect width="{W}" height="{H}" fill="url(#ceu)"/>'

def estrelas(n, ymax, cor="#fff"):
    return "".join(f'<circle cx="{R.uniform(0,W):.0f}" cy="{R.uniform(0,ymax):.0f}" r="{R.choice([1.5,2,2.4,3.4])}" fill="{cor}" opacity="{R.uniform(.35,.95):.2f}"/>' for _ in range(n))

def brilho(x, y, r, cor=LUZ, o=.8):
    i = f"b{int(x)}{int(y)}{int(r)}"
    return f'<defs><radialGradient id="{i}"><stop offset="0" stop-color="{cor}" stop-opacity="{o}"/><stop offset="1" stop-color="{cor}" stop-opacity="0"/></radialGradient></defs><circle cx="{x}" cy="{y}" r="{r}" fill="url(#{i})"/>'

def ramo(pontos, cor, w=9):
    d = f"M{pontos[0][0]},{pontos[0][1]}" + "".join(f" S{a},{b} {c},{e}" for a, b, c, e in pontos[1:])
    return f'<path d="{d}" fill="none" stroke="{cor}" stroke-width="{w}" stroke-linecap="round"/>'

def gavinha(x, y, s, r, cor):
    return f'<path transform="translate({x},{y}) rotate({r}) scale({s})" d="M0,0 C30,-10 50,-50 30,-66 C12,-78 -6,-58 8,-46 C18,-38 28,-50 20,-56" fill="none" stroke="{cor}" stroke-width="5" stroke-linecap="round"/>'

def acampamento():
    o = [ceu("#0E2C4A", "#4B4C82", "#F2A98B"), estrelas(110, 430), brilho(910, 190, 230, "#FFF1CF", .5), '<path d="M926,134 A58,58 0 1 0 966,206 A46,46 0 1 1 926,134Z" fill="#FFF1CF"/>']
    o += [morro(520, 60, "#3C5B78", .4), morro(590, 46, "#1F5A55", 1.7), "".join(pinheiro(x, 640 + R.uniform(-14, 18), R.uniform(.75, 1.15), "#0F4636") for x in range(-10, 1240, 74) if not 390 < x < 800), morro(668, 30, VERDE[2], 2.4)]
    o.append(brilho(600, 690, 330, "#FFC36B", .75))
    o.append(f'<g class="papel"><path d="M600,452 L842,748 L358,748Z" fill="{MAG}"/><path d="M600,452 L842,748 L690,748Z" fill="#8E1C6C"/><path d="M600,500 L690,748 L510,748Z" fill="{LUZ}"/><path d="M600,500 C590,590 566,680 510,748 L548,748 C584,680 598,590 600,500Z M600,500 C610,590 634,680 690,748 L652,748 C616,680 602,590 600,500Z" fill="{MAG2}"/><path d="M600,452 L588,430 M600,452 L614,430" stroke="#5a103f" stroke-width="8" stroke-linecap="round"/></g>')
    o += [morro(775, 16, VERDE[1], .9), "".join(pinheiro(x, y, s, VERDE[0]) for x, y, s in [(60, 860, 2.1), (190, 900, 1.5), (1130, 850, 2.2), (1000, 905, 1.4)])]
    return o

def batismo():
    o = [ceu("#0C5E6E", "#1B8C96", "#7CCDC6")]
    o.append(brilho(600, 430, 620, "#E9FFF6", .55))
    for i in range(11, 0, -1):
        rx = 62 * i; o.append(f'<ellipse class="papel" cx="600" cy="450" rx="{rx}" ry="{rx*.62:.0f}" fill="{["#2FA3A6","#58BDB8","#8AD6CC"][i%3]}" opacity="{.92 - i*.045:.2f}"/>')
    o.append('<ellipse cx="600" cy="450" rx="40" ry="25" fill="#F4FFFA"/>')
    for x, y, s, r, c in [(300, 250, 1.25, -30, VERDE[3]), (900, 660, 1.5, 140, VERDE[4]), (960, 250, .85, 60, VERDE[5]), (250, 690, .95, 200, VERDE[4])]:
        o.append(f'<g opacity=".25" transform="translate(16,22)">{folha(x,y,s,r,"#063a44","none")}</g>'); o.append(folha(x, y, s, r, c))
    o += [f'<path d="M{x},{y} q60,-18 120,0" stroke="#ffffff" stroke-opacity=".55" stroke-width="6" fill="none" stroke-linecap="round"/>' for x, y in [(80, 120), (980, 90), (1010, 480), (60, 480), (520, 820), (420, 60)]]
    return o

def ceia():
    o = [ceu("#6B1A50", "#8E2A6B", "#D98BB0"), brilho(600, 380, 560, "#FFE2B0", .75)]
    o.append(f'<path class="papel" d="M0,640 C300,600 900,600 1200,640 L1200,900 L0,900Z" fill="{PELE}"/><path d="M0,700 C300,664 900,664 1200,700" stroke="#E7CFA2" stroke-width="7" fill="none"/>')
    o.append(f'<ellipse cx="455" cy="716" rx="270" ry="34" fill="#C9AF83" opacity=".5"/><g class="papel"><path d="M210,650 C200,540 320,480 460,486 C610,492 700,560 690,650 C686,712 600,726 450,726 C300,726 214,712 210,650Z" fill="#C9803F"/><path d="M236,628 C250,546 350,510 456,514 C580,518 660,570 664,632 C600,600 520,590 446,590 C366,590 292,600 236,628Z" fill="#E4A565"/></g>' + "".join(f'<path d="M{x},{y} q34,26 30,72" stroke="#FFE3B8" stroke-width="13" fill="none" stroke-linecap="round"/>' for x, y in [(330, 536), (424, 520), (520, 528), (600, 552)]))
    o.append(f'<ellipse cx="856" cy="738" rx="130" ry="22" fill="#C9AF83" opacity=".55"/><g class="papel"><path d="M756,360 H956 C960,486 930,556 874,570 V690 C900,700 936,704 940,730 H772 C776,704 812,700 838,690 V570 C782,556 752,486 756,360Z" fill="#E8B64C"/><path d="M756,360 H956 C957,392 956,420 952,444 C890,462 820,462 760,444 C756,420 755,392 756,360Z" fill="#F7D98A"/><ellipse cx="856" cy="360" rx="100" ry="22" fill="{VINHO}"/><ellipse cx="856" cy="360" rx="100" ry="22" fill="none" stroke="#FBE7B0" stroke-width="8"/></g>')
    o += [uvas(1040, 636, .82), folha(1064, 620, .9, 30, VERDE[4]), folha(1118, 700, .7, 100, VERDE[3])]
    return o

def culto():
    o = [ceu("#0B2A3A", "#0F5533", "#2E9A57")]
    for a, c in [(-34, "#FFE9B8"), (-17, "#FFF7DF"), (0, "#FFE9B8"), (17, "#FFF7DF"), (34, "#FFE9B8")]:
        o.append(f'<path d="M590,250 L{600+a*32-130},900 L{600+a*32+130},900 L610,250Z" fill="{c}" opacity=".17"/>')
    o.append(brilho(600, 330, 430, "#FFE7AE", .95))
    o.append(f'<path class="papel" d="M380,620 V360 C380,230 480,150 600,150 C720,150 820,230 820,360 V620Z" fill="#FFF0CB"/><path d="M430,620 V368 C430,260 510,198 600,198 C690,198 770,260 770,368 V620Z" fill="#FFDB91"/><path d="M584,270 h32 v84 h70 v32 h-70 v190 h-32 v-190 h-70 v-32 h70z" fill="{VERDE[3]}"/>')
    def gente(y, s, cor, n, off):
        g = []
        for i in range(n):
            x = off + i * W / (n - 1) + R.uniform(-16, 16); h = R.uniform(-16, 20)
            b = R.random()
            br = f'<path d="M-46,44 C-66,0 -62,-60 -50,-108" /><path d="M46,44 C66,0 62,-60 50,-108"/>' if b < .45 else (f'<path d="M44,46 C68,4 66,-56 58,-112"/>' if b < .7 else "")
            g.append(f'<g transform="translate({x:.0f},{y+h:.0f}) scale({s})"><g fill="none" stroke="{cor}" stroke-width="25" stroke-linecap="round">{br}</g><circle r="38" cy="-28" fill="{cor}"/><path d="M-72,220 C-76,70 -56,26 0,24 C56,26 76,70 72,220Z" fill="{cor}"/></g>')
        return '<g class="papel">' + "".join(g) + "</g>"
    o += [gente(660, .78, "#1B7A48", 13, 0), gente(740, 1.0, VERDE[2], 10, -20), gente(850, 1.32, VERDE[0], 8, 10)]
    return o

def celula():
    o = [ceu("#16305A", "#5B5B92", "#F4B79A"), estrelas(46, 300), morro(560, 40, "#3A5D73", 1.1), "".join(pinheiro(x, 612, .8, "#1C5550") for x in (60, 140, 1050, 1140, 1210)), morro(650, 18, VERDE[2], 2)]
    o.append(brilho(600, 560, 470, "#FFC977", .65))
    o.append(f'<g class="papel"><path d="M300,440 L600,240 L900,440 V760 H300Z" fill="{PELE}"/><circle cx="600" cy="390" r="34" fill="#FFCB6B" stroke="#D9C09A" stroke-width="8"/><path d="M250,440 L600,210 L950,440 L918,474 L600,268 L282,474Z" fill="{MAG}"/><path d="M750,240 h62 v100 l-62,-42z" fill="#8E1C6C"/></g>')
    jan = lambda x: f'<rect x="{x}" y="500" width="150" height="150" rx="8" fill="#FFCB6B"/>'
    pess = lambda x, c, s=1: f'<g transform="translate({x},650) scale({s})"><circle cy="-66" r="21" fill="{c}"/><path d="M-36,0 C-36,-34 -20,-46 0,-46 C20,-46 36,-34 36,0Z" fill="{c}"/></g>'
    o += [jan(350), jan(700), pess(392, "#7A3B1E"), pess(456, VERDE[2], .9), pess(742, VERDE[1]), pess(812, "#7A1F60", .92)]
    o.append("".join(f'<path d="M{x+75},500 v150 M{x},572 h150" stroke="{PELE}" stroke-width="9"/><rect x="{x}" y="500" width="150" height="150" rx="8" fill="none" stroke="#D9C09A" stroke-width="8"/>' for x in (350, 700)))
    o.append(f'<path d="M548,760 V590 C548,552 570,534 600,534 C630,534 652,552 652,590 V760Z" fill="{VERDE[3]}"/><circle cx="634" cy="664" r="7" fill="{LUZ}"/><path d="M540,760 h120 l70,140 h-260z" fill="#F0CF9A"/>')
    o.append(f'<path class="papel" d="M0,760 H545 L475,900 H0Z M655,760 H1200 V900 H725Z" fill="{VERDE[1]}"/>')
    for x, y, s, r, c in [(300, 760, .8, -20, VERDE[4]), (250, 800, 1, 30, VERDE[3]), (926, 760, .8, 20, VERDE[4]), (975, 806, 1, -30, VERDE[3]), (190, 770, .6, 10, VERDE[5]), (1040, 772, .6, -10, VERDE[5])]:
        o.append(folha(x, y, s, r, c))
    return o

def casais():
    o = [ceu("#2B1030", "#6B1A50", "#C95B8F"), estrelas(40, 260, "#FFE9C4")]
    for k, (y0, q) in enumerate([(70, 210), (40, 330)]):
        o.append(f'<path d="M0,{y0} Q600,{y0+q} 1200,{y0}" stroke="#2A0F2C" stroke-width="5" fill="none"/>')
        for i in range(1, 12):
            t = i / 12; x = 1200 * t; y = y0 + q * 2 * t * (1 - t)
            o.append(brilho(x + k, y + 24, 62, "#FFD27A", .7) + f'<circle cx="{x}" cy="{y+22:.0f}" r="13" fill="#FFF0C4"/>')
    o.append(brilho(600, 500, 420, "#FFC36B", .6)); o.append(morro(700, 10, "#3D1236", 1))
    cad = lambda x, m: f'<g class="papel" transform="translate({x},0) scale({m},1)"><path d="M0,430 C-6,400 26,392 32,420 L48,600 H150 V628 H138 L148,800 H126 L114,628 H44 L30,800 H6 L18,620Z" fill="#F3D9B4"/></g>'
    o += [cad(268, 1), cad(932, -1)]
    o.append(f'<ellipse cx="600" cy="800" rx="250" ry="24" fill="#1d0a1e" opacity=".45"/><g class="papel"><path d="M392,560 C392,534 808,534 808,560 L846,770 C800,796 760,764 720,786 C680,806 640,772 600,790 C560,806 520,770 480,788 C440,804 400,776 354,770Z" fill="{PELE}"/><ellipse cx="600" cy="558" rx="208" ry="27" fill="#FFFBF1"/></g>')
    o.append(brilho(600, 430, 190, "#FFE39B", 1) + f'<path d="M584,470 h32 v84 h-32z" fill="#fff"/><path d="M600,406 C620,434 618,462 600,466 C582,462 580,434 600,406Z" fill="#FFB93E"/>')
    for x in (486, 714): o.append(f'<path d="M{x-24},478 h48 c2,32 -8,44 -20,46 v28 h14 v6 h-36 v-6 h14 v-28 c-12,-2 -22,-14 -20,-46z" fill="#ffffffaa"/><path d="M{x-22},494 h44 c0,20 -8,28 -22,28 c-14,0 -22,-8 -22,-28z" fill="{MAG}"/>')
    return o

def mulheres():
    o = [ceu("#F7D3E4", "#F2B3D2", "#E27BBF")]
    def flor(x, y, s, c1, c2, n=8):
        p = "".join(f'<ellipse cx="0" cy="-58" rx="27" ry="50" transform="rotate({360/n*i})" fill="{c1}"/>' for i in range(n)); q = "".join(f'<ellipse cx="0" cy="-32" rx="17" ry="32" transform="rotate({360/n*i+22})" fill="{c2}"/>' for i in range(n))
        return f'<g class="papel" transform="translate({x},{y}) scale({s})">{p}{q}<circle r="20" fill="{LUZ}"/></g>'
    for x, a in [(170, -8), (380, 6), (600, -3), (820, 7), (1030, -6)]: o.append(f'<path d="M{x},900 C{x+a*5},700 {x-a*6},560 {x+a*3},380" stroke="{VERDE[3]}" stroke-width="12" fill="none"/>')
    for x, y, s, r, c in [(110, 700, 1.4, -50, VERDE[3]), (300, 760, 1.6, 40, VERDE[4]), (500, 730, 1.5, -40, VERDE[2]), (700, 770, 1.7, 40, VERDE[3]), (930, 720, 1.5, -45, VERDE[4]), (1110, 760, 1.6, 40, VERDE[2])]: o.append(f'<g class="papel">{folha(x,y,s,r,c)}</g>')
    o += [flor(180, 400, 1.35, MAG, "#7A1F60"), flor(400, 270, 1.1, "#FFF3F8", MAG2), flor(610, 410, 1.75, "#D6469F", VINHO, 9), flor(830, 260, 1.2, "#FFF3F8", "#F4A9CF"), flor(1030, 410, 1.4, MAG, "#7A1F60"), flor(600, 130, .7, "#FFF3F8", MAG2), flor(300, 600, .85, "#FFE3A8", "#E8A53A"), flor(910, 600, .9, "#FFE3A8", "#E8A53A")]
    return o

def chuva():
    o = [ceu("#22465C", "#3F7488", "#8FB9BE")]
    for _ in range(120):
        x, y, l = R.uniform(-40, W), R.uniform(-40, H), R.uniform(26, 62); o.append(f'<path d="M{x:.0f},{y:.0f} l{-l*.28:.0f},{l:.0f}" stroke="#D7F0F2" stroke-opacity="{R.uniform(.25,.65):.2f}" stroke-width="5" stroke-linecap="round"/>')
    o.append(morro(760, 14, "#1E4A56", 1.2) + '<ellipse cx="600" cy="800" rx="330" ry="26" fill="#6FA9B2" opacity=".5"/>')
    def guarda(x, y, s, a, b, r):
        return f'<g class="papel" transform="translate({x},{y}) rotate({r}) scale({s})"><path d="M0,-10 V250 c0,46 62,46 62,4" stroke="#F3E3C6" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M-230,30 C-226,-110 -110,-190 0,-190 C110,-190 226,-110 230,30 C200,2 170,2 150,30 C122,-2 84,-2 62,30 C40,2 -40,2 -62,30 C-84,-2 -122,-2 -150,30 C-170,2 -200,2 -230,30Z" fill="{a}"/><path d="M0,-190 C-50,-120 -66,-40 -62,30 C-40,2 40,2 62,30 C66,-40 50,-120 0,-190Z" fill="{b}"/><path d="M0,-190 V-214" stroke="{a}" stroke-width="12" stroke-linecap="round"/></g>'
    o += [guarda(350, 520, .8, VERDE[3], VERDE[4], -9), guarda(866, 540, .74, "#E8A53A", "#FFD27A", 9), guarda(606, 470, 1.18, MAG, MAG2, 0)]
    return o

def palavra():
    o = [ceu("#0F5533", "#2E9A57", "#BFE6CC"), brilho(600, 420, 620, "#FFF6D8", .85)]
    for x, y, s, r, c in [(110, 150, 2.1, 130, VERDE[2]), (300, 60, 1.6, 170, VERDE[3]), (1090, 150, 2.1, 220, VERDE[2]), (900, 60, 1.6, 190, VERDE[3]), (60, 420, 1.5, 90, VERDE[3]), (1150, 420, 1.5, 270, VERDE[3])]: o.append(f'<g class="papel">{folha(x,y,s,r,c)}</g>')
    o.append(f'<ellipse cx="600" cy="800" rx="440" ry="34" fill="{VERDE[1]}" opacity=".35"/><g class="papel"><path d="M150,740 L200,360 C340,320 500,330 600,392 C700,330 860,320 1000,360 L1050,740 C900,700 720,704 600,776 C480,704 300,700 150,740Z" fill="{VINHO}"/><path d="M182,712 L226,344 C350,306 510,318 600,384 C690,318 850,306 974,344 L1018,712 C880,676 710,684 600,748 C490,684 320,676 182,712Z" fill="#FFFBF0"/><path d="M600,384 V748 C500,690 330,676 182,712 L190,650 C340,620 510,636 600,700Z" fill="#EFE3C8" opacity=".6"/></g><path d="M600,384 V748" stroke="#D8C7A0" stroke-width="7"/>')
    for i in range(7):
        y = 410 + i * 37; e = i * 4.6
        o.append(f'<path d="M{262-e},{y} C360,{y-26} 480,{y-16} 556,{y+30}" stroke="#B9AB8A" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M{938+e},{y} C840,{y-26} 720,{y-16} 644,{y+30}" stroke="{"#B9AB8A" if i!=2 else MAG2}" stroke-width="7" fill="none" stroke-linecap="round"/>')
    o.append(f'<path class="papel" d="M704,340 l54,-12 v176 l-28,-24 l-26,34z" fill="{MAG}"/>')
    return o

def videira(claro=False):
    o = [ceu(VERDE[0], VERDE[1], VERDE[2]), brilho(840, 210, 620, "#2E9A57", .5)]
    o.append(ramo([(-20, 170), (240, 40, 460, 150), (760, 330, 1220, 60)], "#7A5A34", 17))
    o.append(ramo([(330, 118), (420, 330, 360, 480)], "#6B4F2E", 9) + ramo([(800, 214), (900, 380, 850, 520)], "#6B4F2E", 9))
    for x, y, s, r, c in [(60, 230, 1.7, 160, VERDE[2]), (190, 90, 1.5, 20, VERDE[3]), (300, 260, 1.9, 170, VERDE[3]), (470, 90, 1.3, -10, VERDE[4]), (500, 300, 1.7, 190, VERDE[2]), (660, 200, 1.5, 30, VERDE[3]), (740, 380, 1.6, 170, VERDE[4]), (930, 120, 1.7, -15, VERDE[4]), (1000, 330, 1.9, 185, VERDE[3]), (1130, 200, 1.6, 150, VERDE[2]), (390, 470, 1.1, 150, VERDE[4]), (170, 420, 1.0, 200, VERDE[4])]:
        o.append(f'<g class="papel">{folha(x,y,s,r,c)}</g>')
    o += ['<g class="papel">' + uvas(420, 420, 1.35) + "</g>", '<g class="papel">' + uvas(880, 470, 1.55) + "</g>", gavinha(600, 330, 1.3, 120, VERDE[5]), gavinha(1080, 430, 1.4, 160, VERDE[5]), gavinha(120, 330, 1.2, 170, VERDE[5])]
    return o

def folhas():
    o = [ceu("#E8F5EC", "#CDEBD7", "#9CD6B0")]
    for i in range(34):
        x = (i % 7) * 200 + (100 if (i // 7) % 2 else 0) + R.uniform(-30, 30); y = (i // 7) * 200 + R.uniform(-30, 30)
        o.append(f'<g class="papel">{folha(round(x),round(y),round(R.uniform(1.0,1.6),2),round(R.uniform(0,360)),R.choice(VERDE[2:6]))}</g>')
    o += ['<g class="papel">' + uvas(600, 330, 1.7) + "</g>"]
    return o

CENAS = {f.__name__: f for f in (acampamento, batismo, ceia, culto, celula, casais, mulheres, chuva, palavra, videira, folhas)}
if __name__ == "__main__":
    pasta = sys.argv[1]; os.makedirs(pasta, exist_ok=True)
    for nome, f in CENAS.items():
        R.seed(nome)
        corpo = "".join(f())
        open(f"{pasta}/{nome}.svg", "w").write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs>
<filter id="papel" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="9" stdDeviation="9" flood-color="#04140c" flood-opacity=".32"/></filter>
<filter id="grao" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .9 -.28"/></filter></defs><style>.papel{{filter:url(#papel)}}</style>
{corpo}<rect width="{W}" height="{H}" filter="url(#grao)" opacity=".2" style="mix-blend-mode:overlay"/></svg>''')
