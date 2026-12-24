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

# Original wordmark and horizontal logo lockups; use Manrope Bold (OFL).
# Set MINHAOBRA_BRAND_FONT to a local Manrope Bold TTF for reproduction.
import os
from PIL import ImageFont
brand_dir = OUT.parent / 'brand'
brand_dir.mkdir(exist_ok=True)
font_path = os.environ.get('MINHAOBRA_BRAND_FONT', '/usr/share/fonts/truetype/artifacts/manrope/Manrope_700Bold.ttf')
if not Path(font_path).exists():
    raise SystemExit('Set MINHAOBRA_BRAND_FONT to a Manrope Bold TTF to generate the wordmark.')
font = ImageFont.truetype(font_path, 148)

def wordmark(dark):
    line = Image.new('RGBA',(1100,230),(0,0,0,0))
    d = ImageDraw.Draw(line)
    text = 'MinhaObra'
    x=22
    y=18
    d.text((x,y),'Minha',font=font,fill=WHITE if dark else GREEN)
    x += round(d.textlength('Minha',font=font))
    d.text((x,y),'Obra',font=font,fill=MINT if dark else '#238568')
    bbox = line.getbbox()
    return line.crop((bbox[0]-12,bbox[1]-12,bbox[2]+12,bbox[3]+12))

def horizontal(dark):
    words=wordmark(dark)
    symbol=Image.open(OUT/'minhaobra-mark.png').resize((162,162),Image.Resampling.LANCZOS)
    canvas=Image.new('RGBA',(words.width+230,206),(0,0,0,0))
    d=ImageDraw.Draw(canvas)
    d.rounded_rectangle((0,0,206,206),radius=50,fill=GREEN if not dark else '#28564A')
    canvas.alpha_composite(symbol,(22,22))
    canvas.alpha_composite(words,(230,(206-words.height)//2))
    return canvas

for dark,suffix in [(False,'light'),(True,'dark')]:
    wordmark(dark).save(brand_dir/('wordmark-'+suffix+'.png'),optimize=True)
    horizontal(dark).save(brand_dir/('logo-'+suffix+'.png'),optimize=True)

# Brand sheet for the portfolio: the real product logo and palette, not mockups.
board=Image.new('RGB',(1600,1000),'#F4F7F4')
d=ImageDraw.Draw(board)
f_big=ImageFont.truetype(font_path,66)
f_heading=ImageFont.truetype(font_path,30)
f_label=ImageFont.truetype(font_path,22)
regular_path=Path(font_path).with_name('Manrope_400Regular.ttf')
f_body=ImageFont.truetype(str(regular_path if regular_path.exists() else font_path),27)
f_small=ImageFont.truetype(str(regular_path if regular_path.exists() else font_path),20)
d.text((66,48),'MinhaObra',font=f_big,fill=GREEN)
d.text((66,133),'Identidade visual · Seu trabalho, suas contas.',font=f_body,fill='#52605A')
d.rounded_rectangle((66,208,784,540),radius=28,fill=WHITE,outline='#E1E7E3',width=2)
d.rounded_rectangle((816,208,1534,540),radius=28,fill=GREEN)
for dark,x in [(False,66),(True,816)]:
    asset=horizontal(dark)
    asset.thumbnail((610,170),Image.Resampling.LANCZOS)
    board.paste(asset,(x+(718-asset.width)//2,208+(332-asset.height)//2-12),asset)
    d.text((x+30,486),'Fundo escuro' if dark else 'Fundo claro',font=f_label,fill=MINT if dark else '#52605A')
d.text((66,586),'Paleta de cores',font=f_heading,fill=GREEN)
swatches=[('Floresta','#103C32'),('Ação','#238568'),('Menta','#A9E5C7'),('Fundo','#F4F7F4'),('Texto','#171C19')]
for i,(label,color) in enumerate(swatches):
    x=66+i*297
    d.rounded_rectangle((x,638,x+272,764),radius=20,fill=color,outline='#E1E7E3',width=2)
    d.text((x,781),label,font=f_label,fill=GREEN)
    d.text((x,814),color,font=f_small,fill='#52605A')
d.line((66,880,1534,880),fill='#DDE5E0',width=2)
d.text((66,912),'Manrope Bold · Logotipo',font=f_heading,fill=GREEN)
d.text((890,918),'Fonte nativa · Interface acessível',font=f_body,fill='#52605A')
board.save(brand_dir/'brand-sheet.png',optimize=True)
