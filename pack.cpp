// H.264 constrained baseline. Lossless macroblock refresh and P skip. No motion estimation.
#include <vector>
#include <string>
#include <cstdio>
#include <algorithm>
#include <cstdint>
using namespace std;
using Bytes=vector<unsigned char>;
struct Bits{
 Bytes b;int pos=0;
 void put(unsigned n,int k){for(int i=k-1;i>=0;i--){if(pos==0)b.push_back(0);b.back()|=((n>>i)&1)<<(7-pos);pos=(pos+1)&7;}}
 void ue(unsigned n){int k=32-__builtin_clz(n+1);put(0,k-1);put(n+1,k);}
 void align(){if(pos)pos=0;}
 Bytes finish(int h){put(1,1);align();Bytes o{(unsigned char)h};int zeros=0;for(auto x:b){if(zeros==2&&x<4)o.push_back(3),zeros=0;o.push_back(x);zeros=x==0?zeros+1:0;}return o;}
};
Bytes be(int n,int k=4){Bytes v;for(int i=k-1;i>=0;i--)v.push_back(n>>(i*8));return v;}
Bytes str(string s){return Bytes(s.begin(),s.end());}
Bytes operator+(Bytes a,const Bytes&b){a.insert(a.end(),b.begin(),b.end());return a;}
Bytes box(string tag,Bytes v){return be(v.size()+8)+str(tag)+v;}
Bytes matrix=be(65536)+Bytes(12)+be(65536)+Bytes(12)+be(1<<30);
int main(int argc,char**argv){
 Bits s;s.put(66,8);s.put(192,8);s.put(51,8);s.ue(0);s.ue(0);s.ue(2);s.ue(1);s.put(0,1);s.ue(119);s.ue(67);s.put(1,1);s.put(1,1);s.put(1,1);s.ue(0);s.ue(0);s.ue(0);s.ue(4);s.put(0,1);
 auto sp=s.finish(103);Bits p;p.ue(0);p.ue(0);p.put(0,2);p.ue(0);p.ue(0);p.ue(0);p.put(0,3);p.ue(0);p.ue(0);p.ue(0);p.put(4,3);auto pp=p.finish(104);
 auto avcc=box("avcC",Bytes{1,66,192,51,255,225}+be(sp.size(),2)+sp+Bytes{1}+be(pp.size(),2)+pp);
 auto avc=box("avc1",Bytes(6)+be(1,2)+Bytes(16)+be(1920,2)+be(1080,2)+be(72<<16)+be(72<<16)+Bytes(4)+be(1,2)+Bytes(32)+be(24,2)+be(65535,2)+avcc);
 FILE*f=fopen(argv[1],"wbx");if(!f)return 1;auto write=[&](const Bytes&b){fwrite(b.data(),1,b.size(),f);};
 write(box("ftyp",str("isom")+be(512)+str("isomiso2avc1mp41")));long start=ftell(f);write(be(0)+str("mdat"));
 Bytes sizes,keys;static unsigned char src[1080][1920][4],ref[8160][384];
 int count=900;
 for(int n=0;n<count;n++){
 if(fread(src,1,sizeof(src),stdin)!=sizeof(src))return 2;
 bool key=n%150==0;Bits v;v.b.reserve(3200000);v.ue(0);v.ue(key?2:0);v.ue(0);v.put(n%150%16,4);if(key)v.ue(n/150);
 if(key){v.put(0,2);keys=keys+be(n+1);}else v.put(0,3);
 v.ue(0);v.ue(1);
 int skip=0;
 for(int j=0;j<8160;j++){
 unsigned char cur[384];int delta=0,peak=0;
 for(int y=0;y<16;y++)for(int x=0;x<16;x++){
 auto rgb=src[min(1079,j/120*16+y)][j%120*16+x];int r=rgb[0],g=rgb[1],b=rgb[2];
 int id=y*16+x;
 cur[id]=16+((66*r+129*g+25*b+128)>>8);
 if(!(x%2||y%2)){int k=y/2*8+x/2;cur[256+k]=128+((-38*r-74*g+112*b+128)>>8);cur[320+k]=128+((112*r-94*g-18*b+128)>>8);}
 }
 for(int i=0;i<384;i++){int d=abs(cur[i]-ref[j][i]);peak=max(peak,d);delta+=d;}
 if(!key&&peak<30&&delta<1100){skip++;continue;}
 if(!key){v.ue(skip);skip=0;}v.ue(key?25:30);v.align();v.b.insert(v.b.end(),cur,cur+384);copy(cur,cur+384,ref[j]);
 }
 if(skip)v.ue(skip);
 auto data=v.finish(key?101:65);write(be(data.size()));write(data);sizes=sizes+be(data.size()+4);
 if(n%150==0)fprintf(stderr,"%d frames, %.1f MB\n",n,ftell(f)/1e6);
 }
 long finish=ftell(f);fseek(f,start,SEEK_SET);write(be(finish-start));fseek(f,finish,SEEK_SET);
 auto stbl=box("stbl",box("stsd",be(0)+be(1)+avc)+box("stts",be(0)+be(1)+be(count)+be(1))+box("stss",be(0)+be(keys.size()/4)+keys)+box("stsc",be(0)+be(1)+be(1)+be(count)+be(1))+box("stsz",Bytes(8)+be(count)+sizes)+box("stco",be(0)+be(1)+be(start+8)));
 auto minf=box("minf",box("vmhd",be(1)+Bytes(8))+box("dinf",box("dref",be(0)+be(1)+box("url ",be(1))))+stbl);
 auto mdia=box("mdia",box("mdhd",Bytes(12)+be(30)+be(count)+be(0x55c40000))+box("hdlr",Bytes(8)+str("vide")+Bytes(13))+minf);
 auto trak=box("trak",box("tkhd",be(7)+Bytes(8)+be(1)+be(0)+be(count)+Bytes(16)+matrix+be(1920<<16)+be(1080<<16))+mdia);
 write(box("moov",box("mvhd",Bytes(12)+be(30)+be(count)+be(65536)+be(256,2)+Bytes(10)+matrix+Bytes(24)+be(2))+trak));fclose(f);
}
