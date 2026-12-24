# python3 sheet.py name [first] [count] [columns]: contact sheet of tools/out/name_NN.png as out/name_sheet.png
import sys,os,glob
from PIL import Image
d=os.path.dirname(os.path.abspath(__file__))+'/out/';n=sys.argv[1];a=int(sys.argv[2]) if len(sys.argv)>2 else 0;c=int(sys.argv[3]) if len(sys.argv)>3 else 16
fs=sorted(glob.glob(d+n+'_[0-9][0-9].png'))[a:a+c];im=[Image.open(f).convert('RGB') for f in fs];p=im[0].height>im[0].width;cols=int(sys.argv[4]) if len(sys.argv)>4 else (8 if p else 4)
W=2000//cols;H=W*im[0].height//im[0].width;o=Image.new('RGB',(W*cols,H*((len(im)+cols-1)//cols)))
for i,q in enumerate(im):o.paste(q.resize((W,H),Image.LANCZOS),((i%cols)*W,(i//cols)*H))
o.save(d+n+'_sheet.png')
