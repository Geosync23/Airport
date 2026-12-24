import sys
from PIL import Image
for n in sys.argv[1:]:
    import glob
    fs=sorted(glob.glob(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/out/'+n+'[0-9].png'));im=[Image.open(f).convert('RGB') for f in fs];im=im[1:] if len(im)%2 else im
    w,h=im[0].size;o=Image.new('RGB',(w*2,h*((len(im)+1)//2)))
    for i,q in enumerate(im):o.paste(q,((i%2)*w,(i//2)*h))
    o.save(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/out/'+n+'g.png')
