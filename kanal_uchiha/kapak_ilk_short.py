from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
import numpy as np
W,H=1080,1920; RED=(255,35,50)
art=Image.open('kof_art.jpg').convert('RGB').resize((W,H),Image.LANCZOS)
art=art.filter(ImageFilter.UnsharpMask(3,120,2)); art=ImageEnhance.Contrast(art).enhance(1.15); art=ImageEnhance.Color(art).enhance(1.15)
a=np.asarray(art).astype(float); y=np.arange(H)[:,None,None]
dk=np.clip((y-720)/500,0,1)*.75
a=a*(1-dk)+np.array([12,0,6])*dk
B=Image.fromarray(a.astype('uint8')).convert('RGBA')
FB='/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
def txt(s,cy,size,fill,glow=None,rot=0):
    f=ImageFont.truetype(FB,size)
    L=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(L)
    if glow:
        d.text((W/2,cy),s,font=f,fill=glow+(255,),anchor='mm',stroke_width=size//5,stroke_fill=glow+(255,))
        B.alpha_composite(L.filter(ImageFilter.GaussianBlur(size*.25)))
    S=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(S)
    d.text((W/2+6,cy+8),s,font=f,fill=(0,0,0,200),anchor='mm',stroke_width=size//9,stroke_fill=(0,0,0,200))
    B.alpha_composite(S.filter(ImageFilter.GaussianBlur(6)))
    ImageDraw.Draw(B).text((W/2,cy),s,font=f,fill=fill,anchor='mm',stroke_width=size//12,stroke_fill=(0,0,0))
txt('HE KILLED ME',655,118,'white')
txt('AND LAUGHED…',780,118,(255,225,40))
# gameplay inset: the moment he kills me
ss=Image.open('ss_action.jpg').convert('RGB')
c=ss.crop((155,1140,1133,1629)); cw=960; ch=int(cw*c.size[1]/c.size[0])
c=c.resize((cw,ch),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,80,2))
x0=(W-cw)//2; y0=870
fr=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(fr); d.rectangle((x0-10,y0-10,x0+cw+10,y0+ch+10),fill=RED+(255,))
B.alpha_composite(fr.filter(ImageFilter.GaussianBlur(22))); B.alpha_composite(fr)
B.paste(c,(x0,y0))
# a "LOL" bubble near the inset's top-right corner
txt('BIG MISTAKE 😈'.replace(' 😈',''),y0+ch+85,128,RED,glow=(255,0,30))
B.convert('RGB').save('kapak_ilk_short.jpg',quality=93)
print(y0+ch)
p=B.convert('RGB').resize((540,960)); d=ImageDraw.Draw(p); d.line((0,230,540,230),fill=(0,255,0)); d.line((0,770,540,770),fill=(0,255,0)); p.save('/tmp/claude-0/s/418044625339/scratchpad/kp.jpg')
