from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
p=Path('public');p.mkdir(exist_ok=True)
mark='<circle cx="20" cy="20" r="18" fill="none" stroke="#F7931A" stroke-width="2"/><path d="M17 10v20m5-20v20M13 14h10c7 0 7 7 0 7H13m0 0h11c7 0 7 7 0 7H13" fill="none" stroke="#F7931A" stroke-width="2.3"/>'
(p/'favicon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">'+mark+'</svg>')
(p/'monogram.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" role="img"><title>BrangeCycle</title>'+mark+'</svg>')
logo='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 44" role="img"><title>BrangeCycle</title>'+mark+'<text x="52" y="29" font-family="sans-serif" font-size="27" fill="#F8F7F3">Brange<tspan fill="#F7931A">Cycle</tspan></text></svg>'
(p/'logo.svg').write_text(logo)
(p/'logo-mono.svg').write_text(logo.replace('#F7931A','#F8F7F3'))
im=Image.new('RGB',(1200,630),'#0E0F11');d=ImageDraw.Draw(im)
fonts='/usr/share/fonts/truetype/dejavu/'
head=ImageFont.truetype(fonts+'DejaVuSans.ttf',76);body=ImageFont.truetype(fonts+'DejaVuSans.ttf',27);small=ImageFont.truetype(fonts+'DejaVuSans.ttf',18)
d.ellipse((72,80,142,150),outline='#F7931A',width=3);d.text((90,94),'B',font=body,fill='#F7931A');d.line((103,88,103,144),fill='#F7931A',width=2)
d.text((168,78),'BrangeCycle',font=head,fill='#F8F7F3');d.line((74,210,1126,210),fill='#34404D',width=1)
d.text((74,270),'Understand the cycle.',font=ImageFont.truetype(fonts+'DejaVuSans.ttf',48),fill='#F8F7F3')
d.text((74,338),'Question the narrative.',font=ImageFont.truetype(fonts+'DejaVuSans.ttf',48),fill='#F7931A')
d.text((74,464),'Bitcoin & macro cycles through an Austrian lens.',font=body,fill='#AEBBC8')
d.text((74,551),'JIMBLOGIC  /  INDEPENDENT RESEARCH  /  VERIFIABLE OBSERVATIONS',font=small,fill='#AEBBC8')
im.save(p/'og-brand.png',optimize=True)
