# python3 sheet.py name [columns]: every out/nameNN.png on one sheet, out/name_s.png
import sys,glob,os,re
from PIL import Image
d=os.path.dirname(os.path.abspath(__file__))+'/out/';n=sys.argv[1];f=sorted(q for q in glob.glob(d+n+'*.png') if re.fullmatch(re.escape(n)+r'\d+\.png',os.path.basename(q)))
im=[Image.open(q).convert('RGB') for q in f];w,h=im[0].size;c=int(sys.argv[2]) if len(sys.argv)>2 else (2 if w>h else 4);s=min(1,2000/(w*c));W,H=int(w*s),int(h*s);o=Image.new('RGB',(W*c,H*((len(im)+c-1)//c)))
for i,q in enumerate(im):o.paste(q.resize((W,H)),((i%c)*W,(i//c)*H))
o.save(d+n+'_s.png');print(len(im),d+n+'_s.png')
