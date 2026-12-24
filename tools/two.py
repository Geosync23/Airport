# python3 two.py out.png a.png b.png ... : pictures side by side, halved
import sys,os
from PIL import Image
d=os.path.dirname(os.path.abspath(__file__))+'/out/'
im=[Image.open(d+f).convert('RGB') for f in sys.argv[2:] if os.path.exists(d+f)]
im=[q.resize((q.width*7//10,q.height*7//10)) for q in im];n=2 if im[0].width>im[0].height else 4
w,h=im[0].size;o=Image.new('RGB',(w*n,h*((len(im)+n-1)//n)))
for i,q in enumerate(im):o.paste(q,((i%n)*w,(i//n)*h))
o.save(d+sys.argv[1])
