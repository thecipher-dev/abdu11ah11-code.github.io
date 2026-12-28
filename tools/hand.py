# MakeHuman base mesh (CC0) -> right hand only, palm towards the viewer, Catmull-Clark smoothed -> handmesh.js
import json,base64,sys,numpy as np
D=sys.argv[1].rstrip('/')+'/'   # folder with MakeHuman's base.obj, default.mhskel, default_weights.mhw and the .target files
V=[];Q=[];grp=None
for l in open(D+'base.obj'):
    if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '):grp=l.split()[1]
    elif l.startswith('f ') and grp=='body':Q.append([int(t.split('/')[0])-1 for t in l.split()[1:]])
V=np.array(V)
def target(n,k):
    for l in open(D+n+'.target'):
        if l[0]!='#' and l.strip():
            t=l.split();V[int(t[0])]+=k*np.array([float(x) for x in t[1:4]])
target('caucasian-male-young',1.0);target('universal-male-young-maxmuscle-averageweight',.35)
s=json.load(open(D+'default.mhskel'));W=json.load(open(D+'default_weights.mhw'))['weights']
jt=lambda b,e:V[s['joints'][s['bones'][b][e]]].mean(0)
F=[[f'finger{i}-{k}.R' for k in(1,2,3)] for i in(1,2,3,4,5)]
bones=['wrist.R']+[b for f in F for b in f];idx={b:i for i,b in enumerate(bones)}
S=np.zeros((len(V),len(bones)));keep=np.zeros(len(V))
for b,l in W.items():
    if not b.endswith('.R'):continue
    if b in idx:t=idx[b]
    elif b.startswith('metacarpal') or b in('lowerarm02.R','lowerarm01.R'):t=0
    else:continue
    for v,w in l:
        S[v,t]+=w
        keep[v]+=w
# canonical frame: y along the hand, z out of the palm, x to the thumb
wr=jt('wrist.R','head');m2=jt('finger2-1.R','head');m3=jt('finger3-1.R','head');m5=jt('finger5-1.R','head')
Y=m3-wr;Y/=np.linalg.norm(Y);X=m2-m5;X-=X@Y*Y;X/=np.linalg.norm(X);Z=np.cross(X,Y)
tip=jt('finger1-3.R','tail');curl=jt('finger3-3.R','tail')-m3
print('palm check (fingers and thumb should lean +z):',curl@Z,(tip-wr)@Z)
R=np.stack([X,Y,Z]);sc=1.32/np.linalg.norm(m3-wr)
f=lambda p:(p-wr)@R.T*sc
P=f(V)
ok=(keep>.6)&(P[:,1]>-1.75)
Q=[q for q in Q if all(ok[i] for i in q)]
used=sorted({i for q in Q for i in q});re={v:i for i,v in enumerate(used)};Q=np.array([[re[i] for i in q] for q in Q]);P=P[used];S=S[used];S/=np.maximum(S.sum(1,keepdims=True),1e-9)
print('hand quads',len(Q),'verts',len(P),P.min(0),P.max(0))
def cc(X,Q):
    n=len(X);fp=X[Q].mean(1);E={}
    for a,q in enumerate(Q):
        for k in range(4):
            i,j=q[k],q[(k+1)%4];E.setdefault((min(i,j),max(i,j)),[]).append(a)
    ek=list(E);ei={e:n+len(Q)+i for i,e in enumerate(ek)};ep=np.zeros((len(ek),X.shape[1]))
    vf=[[] for _ in range(n)];ve=[[] for _ in range(n)];vb=[[] for _ in range(n)]
    for a,q in enumerate(Q):
        for i in q:vf[i].append(a)
    for t,(e,a) in enumerate(E.items()):
        i,j=e;mid=(X[i]+X[j])/2;ep[t]=(mid+(fp[a[0]]+fp[a[1]])/2)/2 if len(a)==2 else mid
        ve[i].append(mid);ve[j].append(mid)
        if len(a)==1:vb[i].append(j);vb[j].append(i)
    vp=np.zeros_like(X)
    for i in range(n):
        if len(vb[i])>=2:vp[i]=.75*X[i]+.125*(X[vb[i][0]]+X[vb[i][1]])
        else:k=len(vf[i]);vp[i]=(fp[vf[i]].mean(0)+2*np.mean(ve[i],0)+(k-3)*X[i])/k
    G=[]
    for a,q in enumerate(Q):
        c=n+a;e=[ei[(min(q[k],q[(k+1)%4]),max(q[k],q[(k+1)%4]))] for k in range(4)]
        for k in range(4):G.append([q[k],e[k],c,e[k-1]])
    return np.vstack([vp,fp,ep]),np.array(G)
A=np.hstack([P,S])
for _ in range(2):A,Q=cc(A,Q)
P,S=A[:,:3],A[:,3:]
T=np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]])
o=np.argsort(-S,1)[:,:4];w=np.take_along_axis(S,o,1);w/=w.sum(1,keepdims=True)
J=[[np.round(f(jt(b,'head')),4).tolist() for b in fg]+[np.round(f(jt(fg[2],'tail')),4).tolist()] for fg in F]
ax=[]
for fg in F:
    pl=s['planes'][s['bones'][fg[1]]['rotation_plane']];a,b,c=[f(V[s['joints'][q]].mean(0)) for q in pl];nn=np.cross(b-a,c-b);ax.append((nn/np.linalg.norm(nn)).round(4).tolist())
print('smoothed',len(P),len(T));print(J);print('axes',ax)
lo,hi=P.min(0),P.max(0);q=np.round((P-lo)/(hi-lo)*65535).astype(np.uint16);b64=lambda a:base64.b64encode(a.tobytes()).decode()
assert len(P)<65536
out=dict(lo=lo.round(5).tolist(),size=(hi-lo).round(5).tolist(),fingers=J,axes=ax,pos=b64(q),joint=b64(o.astype(np.uint8)),weight=b64(np.round(w*255).astype(np.uint8)),index=b64(T.astype(np.uint16)))
t='/* Right hand from the MakeHuman base mesh, released as CC0. Extracted, smoothed and repacked by tools/hand.py. */\nconst HANDMESH='+json.dumps(out)+';\n'
open('./handmesh.js','w').write(t);print(len(t))
