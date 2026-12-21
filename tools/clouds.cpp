// Cheongmyeong. Frozen late-summer cloud volume lit along the station sun.
// Store integrated extinction and single scatter, not a baked RGB panorama.
// Units here are kilometres. For any ray out of the river scene the sky is
// evaluated analytically in the game, including the disk and forward scatter.
#include <cstdio>
#include <cstdlib>
#include <algorithm>
#include <cmath>
#include <vector>
#include <atomic>
#include <thread>
#include <cstdint>
#include <fstream>
struct P{
  float x,y,z;
  P operator+(P b)const{return {x+b.x,y+b.y,z+b.z};}
  P operator*(float a)const{return {x*a,y*a,z*a};}
};
constexpr int side=128;
static float field[side*side*side];
constexpr float tau=6.28318530718f;
static const P sun={-.52154f,.82785f,-.20696f};
static float sat(float v){return std::clamp(v,0.f,1.f);}
static float smooth(float f){return f*f*(3.f-2.f*f);}
static float mix(float a,float b,float k){return a+(b-a)*k;}
static float noise(P p){
  float i=floorf(p.x),j=floorf(p.y),k=floorf(p.z);
  float a=smooth(p.x-i),b=smooth(p.y-j),c=smooth(p.z-k);
  int x=int(i)&127,n=(x+1)&127,y=int(j)&127,z=int(k)&127;
  int o=y*128,h=((y+1)&127)*128;
  auto slice=[&](int w){
    const float* f=field+w*16384;
    return mix(mix(f[o+x],f[o+n],a),mix(f[h+x],f[h+n],a),b);
  };
  return mix(slice(z),slice((z+1)&127),c);
}
static float content(P p,int octaves){
  if(p.y<.82f||p.y>3.46f)return 0.f;
  float xx=p.x+.21f*p.y,zz=p.z-.13f*p.y;
  float regional=noise({xx*.248f+8.3f,1.71f,zz*.241f+12.29f});
  float local=noise({xx*.561f-13.3f,p.y*.582f,zz*.581f+1.61f});
  float h=sat((p.y-.88f)*.43f);
  float low=sat((p.y-.89f)*7.14f),top=smooth(h);
  float base=.621f*regional+.374f*local-.056f-.176f*top-.127f*(1.f-low);
  if(base<.168f)return 0.f;
  P q={xx*1.32f+5.63f,p.y*1.36f+3.27f,zz*1.341f+6.57f};
  float fine=0.f,amp=.33f;
  for(int i=0;i<octaves;i++){
    float v=noise(q);
    fine+=amp*(v-.515f);
    if(i==1&&base+fine<.331f)return 0.f;
    q={1.626f*q.x+1.271f*q.z,2.051f*q.y+.575f,-1.271f*q.x+1.626f*q.z};
    amp*=.54f;
  }
  float clamp=sat(5.1f*(base+fine-.41f));
  return clamp*low*(1.f-top)*(.581f+.441f*clamp);
}
static uint32_t advance(uint32_t& state){return state=state*1664525u+1013904223u;}
struct Pixel{uint8_t cover,direct;};
static Pixel march(P dir,float jitter,int quality){
  float t0=.87f/std::max(.001f,dir.y),t1=std::min(56.f,3.41f/std::max(.001f,dir.y));
  if(t0>=t1)return {};
  float stride=std::max(.032f,(t1-t0)/147.f)*float(quality);
  float trans=1,direct=0;
  for(float d=t0+stride*jitter;d<t1&&trans>.008f;d+=stride){
    P p=dir*d;
    float rho=content(p,quality==1?7:5);
    if(rho<.0008f)continue;
    float light=0,dt=.082f;
    for(float t=.064f;t<1.78f;t+=dt){
      light+=content(p+sun*t,4)*dt;
      dt*=1.46f;
    }
    float scatter=expf(-3.79f*light);
    float opacity=1.f-expf(-4.34f*stride*rho);
    direct+=trans*opacity*scatter;
    trans*=1.f-opacity;
  }
  float fade=smooth(sat((dir.y-.026f)/.115f));
  return {uint8_t(.5f+255.f*sat((1.f-trans)*fade)),uint8_t(.5f+255.f*sat(direct*fade))};
}
int main(int argc,char** argv){
 if(argc!=5)return 1;
 int w=std::atoi(argv[2]),h=w/4,threads=std::atoi(argv[3]);
 if(w<256||w>12288||threads<1||threads>64)return 2;
 uint32_t seed=uint32_t(std::atoi(argv[4]));
 for(auto& q:field)q=(advance(seed)>>8)*0.00000005960464477539f;
 std::vector<Pixel> result(w*h);
 std::atomic<int> next{0};
 std::vector<std::thread> workers;
 for(int i=0;i<threads;i++)workers.emplace_back([&](){
   int y;
   while((y=next++)<h){
     float elev=(y+.5f)*tau*.25f/h;
     float sy=sinf(elev),cy=cosf(elev);
     for(int x=0;x<w;x++){
       const float az=tau*((x+.5f)/w-.5f);
       P dir={-cy*cosf(az),sy,cy*sinf(az)};
       float jitter=.5f+.35f*std::sin(float((y*179+x*2791)%951)*128.14f);
       result[x+w*y]=march(dir,jitter,w>=4096?1:2);
     }
   }
 });
 for(auto& t:workers)t.join();
 // Short low-pass filter over the Monte Carlo march offsets only.
 std::ofstream out(argv[1],std::ios::binary);
 for(int y=0;y<h;y++)for(int x=0;x<w;x++){
   int a=0,b=0;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     int k=(2-abs(i))*(2-abs(j));
     auto q=result[(x+i+w)%w+w*std::clamp(y+j,0,h-1)];
     a+=k*q.cover;b+=k*q.direct;
   }
   Pixel q{uint8_t((a+8)>>4),uint8_t((b+8)>>4)};
   out.write((char*)&q,2);
 }
 return out?0:3;
}
