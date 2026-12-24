"""Generate original MinhaObra app graphics. Requires Pillow, not an app dependency."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / 'assets' / 'images'
GREEN = '#103C32'
MINT = '#A9E5C7'
WHITE = '#FFFFFF'
S = 3
SIZE = 1024

def shape(monochrome=False):
    canvas = Image.new('RGBA', (SIZE*S, SIZE*S), (0,0,0,0))
    draw = ImageDraw.Draw(canvas)
    wall = '#000000' if monochrome else WHITE
    check = '#000000' if monochrome else MINT
    def stroke(points, color, width):
        xy=[(round(x*S),round(y*S)) for x,y in points]
        w=round(width*S)
        draw.line(xy, fill=color, width=w, joint='curve')
        for x,y in xy:
            r=w//2
            draw.ellipse((x-r,y-r,x+r,y+r),fill=color)
    # Roof, open internal space, and a check: a completed job.
    # Bounds are centered inside the Android adaptive icon safety region.
    stroke([(277,470),(512,280),(747,470)],wall,50)
    stroke([(328,427),(328,704),(696,704),(696,427)],wall,50)
    stroke([(416,535),(486,605),(615,474)],check,50)
    return canvas.resize((SIZE,SIZE),Image.Resampling.LANCZOS)

foreground = shape()
foreground.save(OUT/'minhaobra-adaptive.png',optimize=True)
shape(True).save(OUT/'minhaobra-monochrome.png',optimize=True)

icon=Image.new('RGBA',(SIZE,SIZE),GREEN)
icon.alpha_composite(foreground)
icon=icon.convert('RGB')
icon.save(OUT/'minhaobra-icon.png',optimize=True)
icon.resize((64,64),Image.Resampling.LANCZOS).save(OUT/'minhaobra-favicon.png',optimize=True)

# A tightly framed transparent version for the splash and in-app onboarding.
bbox=foreground.getbbox()
left,top,right,bottom=bbox
side=max(right-left,bottom-top)+64
x=(left+right-side)//2
y=(top+bottom-side)//2
foreground.crop((x,y,x+side,y+side)).resize((512,512),Image.Resampling.LANCZOS).save(OUT/'minhaobra-mark.png',optimize=True)
