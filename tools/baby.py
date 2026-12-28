# MakeHuman base mesh (CC0) -> baby proportions, eyes closed, curled into the fetal position -> babymesh.js
import json,base64,sys,numpy as np
D=sys.argv[1].rstrip('/')+'/'   # folder with MakeHuman's base.obj, default.mhskel, default_weights.mhw and the .target files
V=[];Q=[];g=None
for l in open(D+'base.obj'):
    if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '):g=l.split()[1]
    elif l.startswith('f ') and g=='body':Q.append([int(t.split('/')[0])-1 for t in l.split()[1:]])
V=np.array(V);Q=np.array(Q)
def target(n,k):
    for l in open(D+n+'.target'):
        if l[0]!='#' and l.strip():
            t=l.split();V[int(t[0])]+=k*np.array([float(x) for x in t[1:4]])
for n,k in (('caucasian-male-baby',.5),('asian-male-baby',.5),('universal-male-baby-averagemuscle-maxweight',.7),('male-baby-averagemuscle-averageweight-minheight',.5),('eye-left-closure',1),('eye-right-closure',1)):target(n,k)
s=json.load(open(D+'default.mhskel'));B=s['bones'];W=json.load(open(D+'default_weights.mhw'))['weights']
J=lambda b,e:V[s['joints'][B[b][e]]].mean(0)
order=[];todo=[b for b in B if not B[b]['parent']]
while todo:
    b=todo.pop(0);order.append(b);todo+=[k for k in B if B[k]['parent']==b]
ix={b:i for i,b in enumerate(order)};H={b:J(b,'head') for b in order};Tl={b:J(b,'tail') for b in order}
w=np.zeros((len(V),len(order)))
for b,l in W.items():
    if b in ix:
        for v,k in l:w[v,ix[b]]+=k
w/=np.maximum(w.sum(1,keepdims=True),1e-9)
un=lambda v:v/np.linalg.norm(v)
# unborn proportions: bigger head, shorter and fuller limbs. Done on the open pose, mesh and joints alike
def share(*k):return w[:,[ix[b] for b in order if any(x in b for x in k)]].sum(1)
def grow(keys,pivot,M,extra):
    m=share(*keys);X=(V-pivot)@M.T+pivot;N=V+(X-V)*m[:,None]
    for b in order:
        if any(x in b for x in keys):
            for v in s['joints'][B[b]['head']]+s['joints'][B[b]['tail']]:N[v]=X[v]
    V[:]=N
HEADB=('head','jaw','eye','orbic','tongue','levator','oris','risor','tempor','special','ocul')
grow(HEADB,J('head','head'),np.diag([1.13,1.10,1.15]),0)
for S,sg in (('.L',1),('.R',-1)):
    grow([b for b in order if b.endswith(S) and any(x in b for x in('leg','foot','toe'))],J('upperleg01'+S,'head'),np.diag([1.08,.74,1.08]),0)
    p0=J('upperarm01'+S,'head');d=un(J('wrist'+S,'head')-p0);grow([b for b in order if b.endswith(S) and any(x in b for x in('upperarm','lowerarm','wrist','finger','metac'))],p0,np.eye(3)*1.06+(.80-1.06)*np.outer(d,d),0)
H={b:J(b,'head') for b in order};Tl={b:J(b,'tail') for b in order}
def rot(a,t):
    a=un(np.array(a,float));K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);t=np.radians(t);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def fr(d,a):
    d=un(d);a=un(a-(a@d)*d);return np.stack([d,a,np.cross(d,a)],1)
def pose(p):
    G={}
    for b in order:
        P=B[b]['parent'];G[b]=G[P] if P else np.eye(3)
        if b in p['pitch']:G[b]=G[b]@rot([1,0,0],p['pitch'][b])
        if b in p['turn']:G[b]=G[b]@rot([0,1,0],p['turn'][b])
        for S,sg in (('L',1),('R',-1)):
            q=p[S]
            if b==f'upperleg01.{S}':
                d1=un(np.array([sg*q['thigh'][0],q['thigh'][1],q['thigh'][2]]));d0=un(Tl[f'upperleg02.{S}']-H[b])
                f1=un(np.array([sg*q['shin'][0],q['shin'][1],q['shin'][2]]));a1=np.cross(d1,f1);q['_k']=(un(a1),np.degrees(np.arccos(np.clip(d1@f1,-1,1))));G[b]=fr(d1,a1)@fr(d0,np.array([1.,0,0])).T
            elif b==f'lowerleg01.{S}':a,t=q['_k'];G[b]=rot(a,t)@G[P]
            elif b==f'foot.{S}':G[b]=G[P]@rot([1,0,0],q['foot'])
            elif b==f'upperarm01.{S}':
                C=G['spine01'];d0=un(Tl[f'upperarm02.{S}']-H[b]);a0=np.cross(d0,[0,0,1.]);d1=C@un(np.array([sg*q['arm'][0],q['arm'][1],q['arm'][2]]));f1=C@un(np.array([sg*q['fore'][0],q['fore'][1],q['fore'][2]]))
                a1=np.cross(d1,f1);G[b]=fr(d1,a1)@fr(d0,a0).T;p[S]['_a']=(un(a1),np.degrees(np.arccos(np.clip(d1@f1,-1,1))))
            elif b==f'lowerarm01.{S}':a,t=q['_a'];d0=un(Tl[f'lowerarm02.{S}']-H[b]);cur=np.degrees(np.arccos(np.clip(un(G[P]@d0)@(G[P]@un(Tl[f'upperarm02.{S}']-H[f'upperarm01.{S}'])),-1,1)));G[b]=rot(a,t-cur)@G[P]
            elif b==f'lowerarm02.{S}':G[b]=G[P]@rot(Tl[b]-H[b],sg*q.get('twist',0))
            elif b==f'wrist.{S}':G[b]=G[P]@rot(np.cross(Tl[b]-H[b],[0,0,1.]),q.get('wrist',20))
            elif b.startswith('finger') and b.endswith('.'+S) and not b.startswith('finger1'):
                pl=s['planes'][B[b]['rotation_plane']];x,y,z=[V[s['joints'][k]].mean(0) for k in pl];n=np.cross(y-x,z-y)
                if np.linalg.norm(n)>1e-6:G[b]=G[P]@rot(n,q.get('curl',48))
    # positions
    T={}
    for b in order:
        P=B[b]['parent'];T[b]=(T[P]+G[P]@(H[b]-H[P])) if P else H[b]
    # dual quaternion skinning keeps the knees and elbows full
    def quat(R):
        t=np.trace(R)
        if t>0:r=np.sqrt(1+t)*2;return np.array([r/4,(R[2,1]-R[1,2])/r,(R[0,2]-R[2,0])/r,(R[1,0]-R[0,1])/r])
        i=np.argmax(np.diag(R));j,k=(i+1)%3,(i+2)%3;r=np.sqrt(1+R[i,i]-R[j,j]-R[k,k])*2;q=np.zeros(4);q[0]=(R[k,j]-R[j,k])/r;q[i+1]=r/4;q[j+1]=(R[j,i]+R[i,j])/r;q[k+1]=(R[k,i]+R[i,k])/r;return q
    mul=lambda a,b:np.array([a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]])
    qr=np.zeros((len(order),4));qd=np.zeros((len(order),4))
    for b in order:
        i=ix[b];q=quat(G[b]);P=B[b]['parent']
        if P and q@qr[ix[P]]<0:q=-q
        t=T[b]-G[b]@H[b];qr[i]=q;qd[i]=.5*mul(np.array([0,*t]),q)
    R=w@qr;E=w@qd;n=np.linalg.norm(R,axis=1,keepdims=True);n[n==0]=1;R/=n;E/=n
    r0,rv=R[:,:1],R[:,1:];d0,dv=E[:,:1],E[:,1:]
    out=V+2*np.cross(rv,np.cross(rv,V)+r0*V)+2*(r0*dv-d0*rv+np.cross(rv,dv))
    joint=lambda b,p:T[b]+G[b]@(p-H[b])
    return out,G,joint
base=dict(pitch={'spine05':10,'spine04':11,'spine03':11,'spine02':9,'spine01':7,'neck01':4,'neck02':5,'neck03':5,'head':9},turn={'head':0},
 L=dict(thigh=(.20,.60,.80),shin=(-.46,-.86,.10),foot=30,arm=(.26,-.88,.42),fore=(-.50,.50,.82),wrist=26,curl=44,twist=0),
 R=dict(thigh=(.16,.70,.72),shin=(-.38,-.80,.34),foot=22,arm=(.28,-.92,.30),fore=(-.40,.62,.76),wrist=30,curl=50,twist=0))
import copy
if __name__=='__main__':
    kick=copy.deepcopy(base);kick['L'].update(thigh=(.20,.48,.87),shin=(-.40,-.80,.42),foot=12);kick['R'].update(arm=(.30,-.88,.42),fore=(-.42,.52,.84));kick['pitch'].update(head=6,neck02=4)
    A,G,jf=pose(base);K,_,_=pose(kick)
    # welded, used vertices only
    used=np.unique(Q);re=-np.ones(len(V),int);re[used]=np.arange(len(used));q=re[Q];A0=A;A=A[used];K=K[used]
    # relax creases a little where skin folds over itself
    nb=[set() for _ in used]
    for f in q:
        for a in range(4):nb[f[a]].add(f[(a+1)%4]);nb[f[(a+1)%4]].add(f[a])
    limb=w[used][:,[ix[b] for b in order if any(k in b for k in('leg','arm','clav','should','spine','pelvis','foot'))]].sum(1)
    def relax(X,n=4):
        for _ in range(n):
            M=np.array([X[list(k)].mean(0) if k else X[i] for i,k in enumerate(nb)]);X=X+(M-X)*(.5*np.clip(limb,0,1))[:,None]
        return X
    # neutral, doll-like hips
    cr=(jf('upperleg01.L',H['upperleg01.L'])+jf('upperleg01.R',H['upperleg01.R']))/2;R0=V[used];mid=(H['upperleg01.L']+H['upperleg01.R'])/2;hw=abs(H['upperleg01.L'][0]-mid[0])
    k=(np.linalg.norm((R0-mid-[0,-hw*1.1,hw*.2])/[hw*.42,hw*1.0,hw*1.9],axis=1)<1).astype(float)
    def calm(X,n=400):     # with its rim held still, the patch settles into a flat membrane
        X=X.copy();idx=np.where(k>0)[0]
        for t in range(n):X[idx]+=(np.array([X[list(nb[i])].mean(0) for i in idx])-X[idx])*.9
        return X
    ds=np.linalg.norm((R0-mid-[0,-hw*1.1,hw*.2])/[hw*.95,hw*1.5,hw*2.4],axis=1);k2=np.clip(2-2*ds,0,1)[:,None]
    def blend(X,n=30):     # ease the rim of the patch into the skin around it
        for _ in range(n):X=X+(np.array([X[list(p)].mean(0) if p else X[i] for i,p in enumerate(nb)])-X)*.55*k2
        return X
    k3=np.clip(1.7-1.7*np.linalg.norm((R0-mid-[0,-hw*1.15,hw*.2])/[hw*.62,hw*1.25,hw*2.2],axis=1),0,1);k3=(k3*k3*(3-2*k3))[:,None]
    core=cr+np.array([0,hw*.35,-hw*.1])
    def tuck(X):           # draw the patch in towards the hips, so only the two legs show
        return X+(core-X)*.62*k3
    A,K=blend(tuck(calm(relax(A))),6),blend(tuck(calm(relax(K))),6)
    chest=G['spine01']@np.array([0,0,1.]);hp=jf('spine02',(H['spine01']+H['spine02'])/2);nv=jf('spine04',H['spine04'])
    c=(A.min(0)+A.max(0))/2;sc=4/np.ptp(A,axis=0).max()
    f=lambda p:(p-c)*sc
    A,K=f(A),f(K);T=np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]])
    # belly button: the front-most torso point near the waist
    up=G['spine04']@np.array([0,1.,0]);fw=G['spine04']@np.array([0,0,1.])
    m=w[used][:,[ix[b] for b in('spine05','spine04','spine03')]].sum(1)>.6;rel=(A-f(nv));cand=np.where(m&(np.abs(rel@up)<.12)&(np.abs(A[:,0]-f(nv)[0])<.08))[0];na=A[cand[np.argmax(rel[cand]@fw)]]
    lo,hi=np.minimum(A.min(0),K.min(0)),np.maximum(A.max(0),K.max(0));u=lambda X:np.round((X-lo)/(hi-lo)*65535).astype(np.uint16);b64=lambda a:base64.b64encode(a.tobytes()).decode()
    r=lambda v:np.round(v,4).tolist()
    out=dict(lo=r(lo),size=r(hi-lo),pos=b64(u(A)),kick=b64(u(K)),quads=b64(q.astype(np.uint16)),heart=r(f(hp)),up=r(G['spine02']@np.array([0,1.,0])),front=r(G['spine02']@np.array([0,0,1.])),navel=r(na),navelOut=r(fw))
    print({k:v for k,v in out.items() if k not in('pos','kick','quads')},len(A),len(T))
    open('./babymesh.js','w').write('/* Baby from the MakeHuman base mesh, released as CC0. Posed and repacked by tools/baby.py. */\nconst BABYMESH='+json.dumps(out)+';\n')
