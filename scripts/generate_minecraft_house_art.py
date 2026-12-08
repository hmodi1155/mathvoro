from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "assets"
SCENES = {
    1: ("starter cabin", "oak", "stone", "grass"), 2: ("survival cottage", "spruce", "cobble", "grass"),
    3: ("modern glass house", "white", "glass", "grass"), 4: ("flower cottage", "oak", "stone", "flowers"),
    5: ("medieval house", "darkoak", "stone", "grass"), 6: ("treehouse", "oak", "wood", "forest"),
    7: ("mountain house", "spruce", "stone", "mountain"), 8: ("beach house", "birch", "wood", "beach"),
    9: ("farmhouse", "oak", "stone", "farm"), 10: ("japanese house", "darkoak", "stone", "bamboo"),
    11: ("underground base", "stone", "glass", "grass"), 12: ("floating island house", "oak", "stone", "sky"),
    13: ("desert courtyard", "sandstone", "sandstone", "desert"), 14: ("snow cabin", "spruce", "stone", "snow"),
    15: ("castle home", "stone", "cobble", "grass"), 16: ("mushroom house", "mushroom", "wood", "forest"),
    17: ("lakeside home", "oak", "stone", "lake"), 18: ("luxury mansion", "white", "glass", "grass"),
    19: ("tower house", "stone", "darkoak", "grass"), 20: ("village house", "oak", "cobble", "village"),
}
COLORS = {
    "oak": ("#9a641f", "#c28a3d"), "spruce": ("#4b3525", "#705036"), "darkoak": ("#38271e", "#5d4030"),
    "birch": ("#d6c38b", "#f0e5bc"), "white": ("#e6edf1", "#ffffff"), "stone": ("#737b82", "#9ca3a8"),
    "cobble": ("#505860", "#737c84"), "sandstone": ("#d9b36a", "#f1d28f"), "mushroom": ("#a94343", "#d86a5b"),
    "glass": ("#70c5d8", "#b6f0f4"), "wood": ("#8a5a2b", "#b57b3b"),
}

def block(x, y, w, h, fill, stroke="#263238", sw=5):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'

def pixel_tree(x, y, scale=1):
    return ''.join([block(x+18*scale,y+80*scale,24*scale,80*scale,"#70452b", "#3b2a22", 3),
                    block(x,y+35*scale,60*scale,55*scale,"#2f7d42", "#20552e", 4),
                    block(x+12*scale,y,42*scale,48*scale,"#3b9950", "#20552e", 4)])

def scene(num, label, wall, roof, biome):
    a,b = COLORS[wall]; ra,rb = COLORS[roof]
    sky = "#8bd5f5" if biome not in ("snow", "desert", "beach") else ("#cfeeff" if biome == "snow" else "#f6d98c")
    ground = "#6b9d3a" if biome not in ("desert", "snow", "beach", "sky") else ({"desert":"#d5b269","snow":"#eef7fb","beach":"#e3c477","sky":"#83b9e8"}[biome])
    if biome == "lake": ground = "#3d9bc0"
    if biome == "mountain": ground = "#68737a"
    if biome == "forest": ground = "#4e843c"
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-label="Minecraft voxel {label} build illustration">',
             '<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+sky+'"/><stop offset="1" stop-color="#dff5ff"/></linearGradient></defs>',
             '<rect width="1200" height="675" fill="url(#sky)"/>', block(940,70,72,72,"#ffe78a","#d4a735",4),
             block(120,105,120,25,"#fff" ,"none",0), block(190,120,100,22,"#fff","none",0),
             block(0,405,1200,270,ground,"#3f5d2c",5), block(0,520,1200,155,"#8a5a30" if biome not in ("snow","beach","desert","lake") else ground,"#4b3b2a",5)]
    if biome == "lake": parts += [block(0,470,1200,205,"#3d9bc0","#24677e",5)]
    if biome in ("forest","grass","farm","flowers","village"): parts += [pixel_tree(95,300,.9), pixel_tree(1020,310,1.0)]
    if biome == "bamboo":
        for x in (90,145,1020,1075): parts += [block(x,260,14,190,"#3f8f42","#245b31",3), block(x-14,300,42,12,"#4cae50","none",0), block(x-18,365,50,12,"#4cae50","none",0)]
    if biome == "desert": parts += [block(105,365,45,100,"#4e9b45","#2d6532",4), block(80,350,95,28,"#53ae4a","none",0)]
    if biome == "snow": parts += [block(70,345,190,28,"#fff","none",0), block(940,350,180,28,"#fff","none",0)]
    if biome == "mountain": parts += [f'<path d="M0 430 190 250 340 430 530 180 760 430 960 220 1200 430V675H0Z" fill="#59636a" stroke="#39434a" stroke-width="8"/>']
    # house footprint and block texture
    hx, hy, hw, hh = 365, 300, 470, 235
    if num in (6,12): hy = 255
    parts += [block(hx,hy,hw,hh,a,"#2f241d",8), block(hx+18,hy+18,hw-36,hh-36,b,"#2f241d",4)]
    # roof silhouettes
    if num in (3,8,18): parts += [f'<path d="M{hx-30} {hy+15} L{hx+80} {hy-85} L{hx+hw-80} {hy-85} L{hx+hw+30} {hy+15} Z" fill="{ra}" stroke="#252b30" stroke-width="10"/>']
    elif num == 16: parts += [f'<path d="M{hx-55} {hy+50} Q{hx+hw/2} {hy-170} {hx+hw+55} {hy+50} Z" fill="{ra}" stroke="#542b2b" stroke-width="10"/>']
    else: parts += [f'<path d="M{hx-45} {hy+20} L{hx+70} {hy-105} L{hx+hw-70} {hy-105} L{hx+hw+45} {hy+20} Z" fill="{ra}" stroke="#252b30" stroke-width="10"/>']
    # windows, door, block seams
    for wx in (hx+55, hx+hw-145):
        parts += [block(wx,hy+70,82,72,"#73cbd9","#263238",7), block(wx+36,hy+70,8,72,"#d6f8f4","none",0), block(wx,hy+102,82,8,"#d6f8f4","none",0)]
    parts += [block(hx+hw/2-42,hy+hh-122,84,122,"#4d301d","#241a15",7), block(hx+hw/2+24,hy+hh-62,10,10,"#ffd65a","none",0)]
    if num in (6,12): parts += [block(hx+hw/2-18,hy+hh,36,90,"#6e452c","#302118",5), block(hx+hw/2-70,hy+hh+72,140,18,"#6e452c","#302118",5)]
    if num in (9,20): parts += [block(170,420,150,95,"#9a641f","#3d2a1b",6), block(180,390,130,35,"#705036","#3d2a1b",6)]
    if num == 11: parts += [block(hx+95,hy+hh-45,280,45,"#202b31","#101820",5), block(hx+150,hy+hh-95,170,45,"#2f3c43","#101820",5)]
    if num == 15 or num == 19: parts += [block(hx-80,hy-55,100,290,ra,"#252b30",8), block(hx+hw-20,hy-55,100,290,ra,"#252b30",8)]
    # pixel grass/details
    for x in (300, 875): parts += [block(x,555,35,18,"#4c8b35","none",0), block(x+15,535,14,25,"#78b94a","none",0)]
    parts += ['</svg>']
    return ''.join(parts)

for num, (label, wall, roof, biome) in SCENES.items():
    (ROOT / f"minecraft-house-{num:02d}.svg").write_text(scene(num, label, wall, roof, biome), encoding="utf-8")
# Hero uses the same visual language and a wider showcase scene.
(ROOT / "minecraft-house-ideas-hero.svg").write_text(scene(18, "Minecraft house ideas showcase", "oak", "glass", "grass"), encoding="utf-8")
print(f"generated {len(SCENES)+1} Minecraft voxel SVG assets")
