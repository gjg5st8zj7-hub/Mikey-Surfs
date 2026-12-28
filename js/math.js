// Small vector / quaternion / matrix helpers. Vectors are plain arrays; matrices are column-major Float32Array(16).
const V = {
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
  mad:(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], len:a=>Math.hypot(a[0],a[1],a[2]),
  norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}, lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],
  dist:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
};
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}, DEG=Math.PI/180;
const damp=(x,target,rate,dt)=>target+(x-target)*Math.exp(-rate*dt);
// quaternions [x,y,z,w]
const Q = {
  id:()=>[0,0,0,1],
  mul:(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],
  conj:a=>[-a[0],-a[1],-a[2],a[3]], norm:a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l,a[3]/l]},
  rot:(q,v)=>{const[x,y,z,w]=q,tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx]},
  axis:(ax,a)=>{const s=Math.sin(a/2);return[ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(a/2)]},
  slerp:(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];if(d<0){b=[-b[0],-b[1],-b[2],-b[3]];d=-d}if(d>.9995)return Q.norm([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t]);const h=Math.acos(d),s=Math.sin(h),u=Math.sin((1-t)*h)/s,v=Math.sin(t*h)/s;return[a[0]*u+b[0]*v,a[1]*u+b[1]*v,a[2]*u+b[2]*v,a[3]*u+b[3]*v]},
  // from three orthonormal column axes
  fromAxes:(X,Y,Z)=>{const m00=X[0],m10=X[1],m20=X[2],m01=Y[0],m11=Y[1],m21=Y[2],m02=Z[0],m12=Z[1],m22=Z[2],t=m00+m11+m22;let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(m21-m12)/s,(m02-m20)/s,(m10-m01)/s,s/4]}else if(m00>m11&&m00>m22){const s=Math.sqrt(1+m00-m11-m22)*2;q=[s/4,(m01+m10)/s,(m02+m20)/s,(m21-m12)/s]}else if(m11>m22){const s=Math.sqrt(1+m11-m00-m22)*2;q=[(m01+m10)/s,s/4,(m12+m21)/s,(m02-m20)/s]}else{const s=Math.sqrt(1+m22-m00-m11)*2;q=[(m02+m20)/s,(m12+m21)/s,s/4,(m10-m01)/s]}return Q.norm(q)},
  toVec:q=>{let w=q[3],s=1;if(w<0){w=-w;s=-1}const l=Math.hypot(q[0],q[1],q[2]);if(l<1e-7)return[0,0,0];const a=2*Math.atan2(l,w)*s/l;return[q[0]*a,q[1]*a,q[2]*a]},
  fromVec:v=>{const a=Math.hypot(v[0],v[1],v[2]);if(a<1e-7)return[0,0,0,1];const s=Math.sin(a/2)/a;return[v[0]*s,v[1]*s,v[2]*s,Math.cos(a/2)]},
  between:(a,b)=>{const d=V.dot(a,b);if(d<-.9999){let p=V.cross(a,[1,0,0]);if(V.len(p)<.01)p=V.cross(a,[0,1,0]);p=V.norm(p);return[p[0],p[1],p[2],0]}const c=V.cross(a,b);return Q.norm([c[0],c[1],c[2],1+d])}
};
const M = {
  persp:(fovy,asp,n,f)=>{const t=1/Math.tan(fovy/2),m=new Float32Array(16);m[0]=t/asp;m[5]=t;m[10]=(f+n)/(n-f);m[11]=-1;m[14]=2*f*n/(n-f);return m},
  look:(e,c,u)=>{const z=V.norm(V.sub(e,c)),x=V.norm(V.cross(u,z)),y=V.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])},
  mul:(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
  fromQT:(q,p)=>{const X=Q.rot(q,[1,0,0]),Y=Q.rot(q,[0,1,0]),Z=Q.rot(q,[0,0,1]);return new Float32Array([...X,0,...Y,0,...Z,0,...p,1])}
};
// cheap repeatable noise, matched in GLSL where both sides need it
const hash1=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)}, noise1=x=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return lerp(hash1(i),hash1(i+1),u)*2-1};
