# python3 pics.py name [columns] : all pictures out/name0.png... on one sheet, out/nameg.png
import sys,os
from PIL import Image
n=sys.argv[1];c=int(sys.argv[2]) if len(sys.argv)>2 else 4
fs=[f'out/{n}{i}.png' for i in range(40) if os.path.exists(f'out/{n}{i}.png')]
a=Image.open(fs[0]);w=2000//c;h=w*a.height//a.width
o=Image.new('RGB',(2000,h*((len(fs)+c-1)//c)))
for i,f in enumerate(fs):o.paste(Image.open(f).convert('RGB').resize((w,h)),((i%c)*w,(i//c)*h))
o.save(f'out/{n}g.png')
