#!/usr/bin/env python3
"""Safe shared edit. usage: edit.py FILE <<< JSON list of [old,new] pairs, or: edit.py FILE --py SCRIPT.py (script defines E=[(old,new),...])
Takes a lock, needs every old text exactly once, checks syntax with node, and leaves the file alone if anything is wrong."""
import sys,json,fcntl,subprocess,os,runpy
f=os.path.abspath(sys.argv[1]);E=runpy.run_path(sys.argv[3])['E'] if len(sys.argv)>3 else json.load(sys.stdin)
with open('/tmp/pb_edit.lock','w') as l:
    fcntl.flock(l,fcntl.LOCK_EX);s=open(f).read();bad=0
    for i,(a,b) in enumerate(E):
        n=s.count(a)
        if n!=1: print(f'edit {i}: found {n} times: {a[:90]!r}');bad=1;continue
        s=s.replace(a,b)
    if bad: sys.exit('nothing written')
    t='/tmp/pb_chk_%d.js'%os.getpid();open(t,'w').write(s)
    if f.endswith('.js'):
        r=subprocess.run(['node','--check',t],capture_output=True,text=True)
        if r.returncode: os.remove(t);sys.exit('syntax error, nothing written\n'+r.stderr[:600])
    os.remove(t);open(f+'.new','w').write(s);os.replace(f+'.new',f);print('ok',len(E))
