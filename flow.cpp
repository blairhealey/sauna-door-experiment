#include <string>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <random>
using namespace std;
struct Cell{double v[3]{},u[3]{},w[3]{},p=0,t=0,c=0,a=0,b=0,x,y,z;bool room=false,fluid=false;};
struct Point{float x,y,z,t,c,u,v,w;};
int main(int argc,char**argv){
if(argc<3 || argc>19){fprintf(stderr,"Usage: flow output_stem direction [parameters]\n");return 1;}
// stem direction grid start ambient open hold close angle width height sensorZ offset kW ACH draft slope gap
double arg[]={0,0,1,15,150,72,1,3,1,90,32,80,60,6,6,0,0,6,0};
for(int i=2;i<argc;i++)arg[i]=atof(argv[i]);
if((arg[3]!=15 && arg[3]!=20) || arg[6]<=0 || arg[8]<=0 || arg[10]<26 || arg[10]>40 || arg[11]<70 || arg[11]>88 || arg[13]<1 || arg[13]>16)return 1;
int n=arg[3],m=round(.8*n),X=n+2,Y=2*n+2,S=X*Y,N=S*(m+2),d[]={1,X,S};
double h=3.048/n,V=h*h*h,A=h*h,dir=arg[2],T=(arg[4]-32)/1.8,B=(arg[5]-32)/1.8,
op=arg[6],hold=arg[7],cl=arg[8],end=op+hold+cl,angle=arg[9]*M_PI/180,W=arg[10]*.0254,H=arg[11]*.0254,Z=arg[12]*.0254,
L=.4064,R=L+W,probe=R+arg[13]*.0254,power=arg[14]*1000,ach=arg[15],draft=arg[16],slope=arg[17]/1.8,gap=arg[18]*.0254;
vector<Cell> f(N);vector<int> ids,room;vector<pair<int,int>> faces;
double init=0;int sensor=0;double dist=100;
for(int k=1;k<=m;k++)for(int j=1;j<=2*n;j++)for(int i=1;i<=n;i++){
 int q=i+j*X+k*S;auto &e=f[q];double x=e.x=(i-.5)*h,y=e.y=(j-n-.5)*h,z=e.z=(k-.5)*h;
 e.room=y>0;double edge=max(x,y);
 if(e.room&&((edge>2.46&&fabs(z-.92)<=.501*h)||(edge>1.96&&edge<=2.46&&fabs(z-.46)<=.501*h)))continue;
 e.fluid=true;ids.push_back(q);e.t=B;
 if(e.room){room.push_back(q);e.c=1;init+=e.t=T+slope*(z-Z);double r=hypot(x-probe,z-Z)+y;if(r<dist)dist=r,sensor=q;}
}
double vol=room.size()*V;init/=room.size();
for(int q:ids)for(int l=0;l<3;l++){
 auto&e=f[q];auto&o=f[q+d[l]];
 if(!o.fluid)continue;
 if(e.room!=o.room&&(e.x<L||e.x>R||e.z>H))continue;
 e.w[l]=1;faces.push_back({q,l});
}
auto idx=[&](double x,double y,double z){return 1+int(x/h)+(1+n+int(floor(y/h)))*X+(1+int(z/h))*S;};
mt19937 rng(42);uniform_real_distribution<double> rnd(0,1);
vector<Point> pts(argc>1&&argv[1][0]!='_'?3000:0);
auto seed=[&](Point&p){do{p.x=3.048*rnd(rng);p.y=4.6*rnd(rng)-1.56;p.z=m*h*rnd(rng);}while(!f[idx(p.x,p.y,p.z)].fluid);};
for(auto &p:pts)seed(p);
string stem=argv[1];FILE*csv=fopen((stem+".csv").c_str(),"w"),*bin=fopen((stem+".bin").c_str(),"wb");
if(!csv || !bin)return 1;
fprintf(csv,"seconds,angle_deg,mean_F,max_drop_F,replaced_pct,local_F,sensor_F,sensor_drop_F,in_ft3,out_ft3,net_Btu,peak_fps,upper_F,lower_F,foot_F,out_Btu,return_Btu,heater_Btu,surface_Btu,vent_Btu,energy_error_Btu,tracer_error_ft3,CFL,div_max_s,original_out_ft3\n");
double prev=1,time=0,next=0,read=T,low=init,ls=T,in=0,out=0,eo=0,ei=0,es=0,eh=0,ev=0,tr=0,tv=0,peak=0,cfl=0,div=0;
double wall=T+(B==T?0:3),glass=(T+B)*.5,bench=T,panel=T+(B==T?0:18),cap=101325/(287.05*(273.15+(B+init)/2))*1005,bt=1055.056;
auto F=[](double t){return 32+1.8*t;};
auto motion=[&](double t){if(dir==2)return angle;double a=clamp(min(t/op,(end-t)/cl),0.,1.);return dir*angle*.5*(1-cos(a*M_PI));};
auto vel=[&](int q,int l){return .5*(f[q].v[l]+f[q-d[l]].v[l]);};
for(int step=0;;step++){
 double mean=0,c=0,seat[3]={},count[3]={},heights[]={1.78,1.31,.21};
 for(int q:room){auto&e=f[q];mean+=e.t;c+=e.c;
 if(e.y>2.08&&e.y<2.94&&e.x<1.95)for(int l=0;l<3;l++)if(abs(e.z-heights[l])<=h*.51)seat[l]+=e.t,count[l]++;}
 mean/=room.size();low=min(low,mean);ls=min(ls,read);
 int za=clamp(int(Z/h-.5),0,m-2),qa=idx(probe,h*.5,(za+.5)*h);
 double local=f[qa].t+(Z/h-.5-za)*(f[qa+S].t-f[qa].t);
 if(!isfinite(mean)||!isfinite(c)||abs(mean)>300)return 2;
 if(time>=next-1e-7){
 fprintf(csv,"%.5f,%.4f,%.6f,%.6f,%.6f,%.5f,%.5f,%.5f,%.6f,%.6f,%.6f,%.5f,%.4f,%.4f,%.4f,%.6f,%.6f,%.6f,%.6f,%.6f,%.7f,%.7f,%.5f,%.6f,%.5f\n",time,motion(time)*180/M_PI,F(mean),1.8*(init-low),100*(1-c/room.size()),F(local),F(read),1.8*(T-ls),in*35.3147,out*35.3147,(eo-ei)/bt,peak/.3048,F(seat[0]/count[0]),F(seat[1]/count[1]),F(seat[2]/count[2]),eo/bt,ei/bt,eh/bt,es/bt,ev/bt,((mean-init)*cap*vol+eo-ei-es-ev)/bt,((room.size()-c)*V-tr-tv)*35.3147,cfl,div,tr*35.3147);
 for(auto&p:pts){int q=idx(p.x,p.y,p.z);p.t=F(f[q].t);p.c=f[q].c;p.u=vel(q,0);p.v=vel(q,1);p.w=vel(q,2);}
 fwrite(pts.data(),sizeof(Point),pts.size(),bin);
 for(int k=1;k<=m&&pts.size();k++)for(int j=n/2+1;j<=2*n;j++)for(int i=1;i<=n;i++){auto&e=f[i+j*X+k*S];unsigned char b=e.fluid?clamp(int(round(F(e.t))),1,255):0;fwrite(&b,1,1,bin);}
 if(time>=end+60-1e-6)break;
 next=min(end+60,time+(time<end-1e-6?.05:.5));if(time<end-1e-6)next=min(end,next);
 }
 double speed=0;for(int q:ids){auto&e=f[q];double s=0;for(int l=0;l<3;l++)s+=max(abs(e.v[l]),abs(f[q-d[l]].v[l]));speed=max(speed,s);}
 double D=.0015,dt=min({next-time,.08,.62*h/(speed+6*D/h+(time<end?W*angle*1.6/min(op,cl):.1))});
 if(!(dt>1e-8)||!isfinite(mean)||step>100000)return 2;
 cfl=max(cfl,speed*dt/h);double a=motion(time+dt*.5),omega=(motion(time+dt)-motion(time))/dt,co=cos(a),si=sin(a);
 for(int q:ids){auto&e=f[q];e.a=e.t;e.b=e.c;
 for(int l=0;l<3;l++){
 double u=vel(q,l),du=0;
 for(int r=0;r<3;r++){double v=vel(q,r);int b=q-(v>0?1:-1)*d[r];
 if(f[b].fluid&&(v>0?f[b].w[r]:e.w[r])>0)du+=abs(v)*(vel(b,l)-u)/h;
 for(int sign:{-1,1}){int j=q+sign*d[r];du+=D*((f[j].fluid&&(sign<0?f[j].w[r]:e.w[r])>0?vel(j,l):0)-u)/(h*h);}
 }
 // advective increment at cell, averaged to faces below
 e.u[l]=dt*(du+(l==2?9.81*(e.t-B)/(273.15+(B+init)*.5):0)+(!e.room&&l==0?(draft-u)*.65:0));
 }}
 for(auto [q,l]:faces){auto&e=f[q];auto&o=f[q+d[l]];e.w[l]=1;e.v[l]+=.5*(e.u[l]+o.u[l]);
 if(e.room!=o.room&&abs(a)<1e-8){e.w[l]=e.v[l]=0;continue;}
 if(l<2&&e.z<H&&abs(e.y)<W+h&&abs(e.x-L)<W+h){
 double x=e.x-L+(l==0?h*.5:0),y=e.y+(l==1?h*.5:0),along=x*co+y*si;
 if(along>=0&&along<W&&abs(y*co-x*si)<.500001*h*abs(l==0?si:co)){
 e.w[l]=.025;e.v[l]=.975*omega*(l==0?-y:x)+.025*e.v[l];}
 }}
 // pressure impulse projection, remote front open to ambient
 for(int q:ids){auto&e=f[q];double sum=0,b=0;if(e.y<-3.048+h)sum=1;
 for(int l=0;l<3;l++){auto&o=f[q-d[l]];sum+=o.w[l]+e.w[l];b+=o.v[l]-e.v[l];}
 e.u[0]=1/max(.001,sum);e.u[1]=b;e.p*=dt/prev;}
 prev=dt;for(int it=0;it<(time<end?305:55);it++){for(int q:ids){auto&e=f[q];double s=e.u[1];
 for(int l=0;l<3;l++)s+=e.w[l]*f[q+d[l]].p+f[q-d[l]].w[l]*f[q-d[l]].p;
 e.p+=1.72*(s*e.u[0]-e.p);}
 if(time<end&&a!=0&&it%5==4){
 double flux=0,g=0;
 for(int k=1;k<=m;k++)for(int i=1;i<=n;i++){int q=i+n*X+k*S;auto&e=f[q];flux+=e.v[1]+e.w[1]*(e.p-f[q+X].p);g+=e.w[1];}
 for(int q:room)f[q].p+=flux/g;
 }}
 for(auto [q,l]:faces){auto&e=f[q];auto&o=f[q+d[l]];double v=e.v[l]+=e.w[l]*(e.p-o.p);peak=max(peak,abs(v));
 double t=v>0?e.t:o.t,c0=v>0?e.c:o.c;
 double heat=dt/h*(v*(t-B)+D*e.w[l]*(e.t-o.t)/h),mass=dt/h*(v*c0+D*e.w[l]*(e.c-o.c)/h);
 e.a-=heat;o.a+=heat;e.b-=mass;o.b+=mass;
 if(e.room!=o.room){tr-=mass*V;if(v>0)in+=v*A*dt;else out-=v*A*dt;
 if(heat>0)ei+=heat*V*cap;else eo-=heat*V*cap;}
 }
 for(int q:ids){auto&e=f[q];double s=0;for(int l=0;l<3;l++)s+=e.v[l]-f[q-d[l]].v[l];
 if(e.room)div=max(div,abs(s)/h);
 // remove projection residual from material transport
 if(!e.room){e.a+=s*dt/h*(e.t-B);e.b+=s*dt/h*e.c;}
 }
 double qw=0,qg=0,qb=0,qp=0;
 for(int q:room){auto&e=f[q];for(int l=0;l<3;l++)for(int sign:{-1,1}){
 auto&o=f[q+sign*d[l]];if(o.room&&o.fluid)continue;
 bool door=l==1&&e.y<h&&e.x>L&&e.x<R&&e.z<H;
 if(door&&abs(a)>0)continue;
 double heat;double *acc;
 if(door)heat=glass-e.t,acc=&qg;
 else if(o.room)heat=bench-e.t,acc=&qb;
 else if(l==1&&e.y>3.048-h&&e.z>1&&e.z<2)heat=panel-e.t,acc=&qp;
 else heat=wall-e.t,acc=&qw;
 heat*=3.8*A*dt;*acc+=heat;e.a+=heat/(V*cap);}
 double frac=dt*(ach/3600+gap*W*(.4+abs(draft))/vol);
 ev+=frac*(B-e.a)*V*cap;tv+=frac*e.b*V;e.a+=frac*(B-e.a);e.b*=1-frac;
 }
 es+=qw+qb+qp+qg;double joule=power*dt*clamp(.35+(T-read)*.45,0.,1.);eh+=joule;
 wall+=(joule*.45-qw)/520000;bench+=(joule*.2-qb)/110000;panel+=(joule*.35-qp)/36000;glass-=qg/31000;
 read+=(local-read)*(1-exp(-dt/5));
 for(int q:ids){f[q].t=f[q].a;f[q].c=f[q].b;}
 for(auto&p:pts){int q=idx(p.x,p.y,p.z);float x=p.x+dt*vel(q,0),y=p.y+dt*vel(q,1),z=p.z+dt*vel(q,2);
 if(y<=-3.048){seed(p);continue;}
 if(x>0&&x<3.048&&y<3.048&&z>0&&z<m*h&&f[idx(x,y,z)].fluid&&(p.y*y>=0||(x>L&&x<R&&z<H&&abs(a)>0)))p.x=x,p.y=y,p.z=z;}
 time+=dt;
}
}
