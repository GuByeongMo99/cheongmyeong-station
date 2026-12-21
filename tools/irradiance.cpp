// Cheongmyeong, static daylight. BVH, cosine paths and probe conventions
// adapted from the user's Haemu pool and Pump Station 7 renderers.
// Primary sky visibility, indirect radiance, and direct sun stay disjoint.
#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <limits>
#include <numeric>
#include <thread>
#include <vector>

struct V {
    float x, y, z;
    float operator[](int i) const { return i==0?x:i==1?y:z; }
    V operator+(V b) const {return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b) const {return {x-b.x,y-b.y,z-b.z};}
    V operator*(float a) const {return {x*a,y*a,z*a};}
    V operator*(V b) const {return {x*b.x,y*b.y,z*b.z};}
};
inline float dot(V a,V b) {return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b){return {a.y*b.z-b.y*a.z,a.z*b.x-b.z*a.x,a.x*b.y-b.x*a.y};}
inline V unit(V a){return a*(1.f/std::sqrt(std::max(dot(a,a),1e-20f)));}
inline V vmin(V a,V b){return {std::min(a.x,b.x),std::min(a.y,b.y),std::min(a.z,b.z)};}
inline V vmax(V a,V b){return {std::max(a.x,b.x),std::max(a.y,b.y),std::max(a.z,b.z)};}
inline V lerp(V a,V b,float s){return a+(b-a)*s;}
inline V interp(const V* q,float s,float t){return lerp(lerp(q[0],q[1],s),lerp(q[3],q[2],s),t);}
struct Chart {float x,y,w,h; V p,du,dv,n;};
static_assert(sizeof(Chart)==16*sizeof(float),"Unexpected chart padding");
struct Box {
    V a={1e30f,1e30f,1e30f},b={-1e30f,-1e30f,-1e30f};
    void grow(V x){a=vmin(a,x);b=vmax(b,x);}
    void grow(const Box& o){a=vmin(a,o.a);b=vmax(b,o.b);}
    float area() const {V s=b-a;return s.x*s.y+s.x*s.z+s.y*s.z;}
};
struct Tri {V v,e1,e2,n,rho;bool thin;};
struct Exterior {V a,b,c,rho;};
static_assert(sizeof(Exterior)==12*sizeof(float),"Unexpected exterior triangle padding");
struct Item {Box box; V center; int id;};
struct Node {Box box; int left=0,right=0,begin=0,end=0;};
struct Hit {float t; int id;};
constexpr float epsilon=.00036f;
struct Ray {
    V o,d,inv;
    static float reciprocal(float v){return std::abs(v)>1e-16f?1.f/v:1e16f;}
    Ray(V p,V dir):o(p),d(dir),inv{reciprocal(dir.x),reciprocal(dir.y),reciprocal(dir.z)}{}
    float distance(const Box& box,float maxT) const {
        V a=(box.a-o)*inv,b=(box.b-o)*inv;
        V lo=vmin(a,b),hi=vmax(a,b);
        float t0=std::max(std::max(lo.x,lo.y),std::max(lo.z,epsilon));
        float t1=std::min(std::min(hi.x,hi.y),std::min(hi.z,maxT));
        return t0<=t1?t0:1e30f;
    }
};

// Surface-area heuristic, with contiguous triangle storage in each leaf.
struct Scene {
    std::vector<Tri> triangles;
    std::vector<Node> nodes;
    std::vector<Item> items;
    void emit(V a,V b,V c,V rho) {
        V e=b-a,f=c-a,n=cross(e,f);
        if(dot(n,n)<1.e-14f) return;
        Box box;box.grow(a);box.grow(b);box.grow(c);
        items.push_back({box,(a+b+c)*(1/3.f),(int)triangles.size()});
        bool thin=rho.x<0;rho.x=std::abs(rho.x);
        triangles.push_back({a,e,f,unit(n),rho,thin});
    }
    int build(int begin,int end,int depth=0) {
        Box bounds,centers;
        for(int i=begin;i<end;i++){bounds.grow(items[i].box);centers.grow(items[i].center);}
        const int index=(int)nodes.size();
        nodes.push_back({bounds,0,0,begin,end});
        if(end-begin<=5 || depth>=40) return index;
        constexpr int count=12;
        struct Bin {Box b; int n=0;};
        float best=(end-begin-1)*bounds.area(),split=0;
        int dim=-1;
        for(int k=0;k<3;k++){
            float origin=centers.a[k],span=centers.b[k]-origin;
            if(span<0.0001f) continue;
            Bin bins[count];
            for(int i=begin;i<end;i++){
                int s=std::clamp((int)((items[i].center[k]-origin)*count/span),0,count-1);
                bins[s].b.grow(items[i].box);bins[s].n++;
            }
            float suffix[count]={}; Box right,left; int nr=0,nl=0;
            for(int s=count-1;s>0;s--){
                right.grow(bins[s].b);nr+=bins[s].n;
                suffix[s]=nr>0?right.area()*nr:0;
            }
            for(int s=0;s<count-1;s++){
                left.grow(bins[s].b);nl+=bins[s].n;
                if(!nl || nl==end-begin)continue;
                float cost=left.area()*nl+suffix[s+1];
                if(cost<best){best=cost;dim=k;split=origin+span*(s+1)/count;}
            }
        }
        if(dim<0) return index;
        int mid=(int)(std::partition(items.begin()+begin,items.begin()+end,
                        [=](const Item&i){return i.center[dim]<split;})-items.begin());
        if(mid<=begin||mid>=end)return index;
        int left=build(begin,mid,depth+1),right=build(mid,end,depth+1);
        nodes[index].left=left;nodes[index].right=right;
        return index;
    }
    void prepare(const std::vector<Exterior>& tris) {
        for(const auto& t:tris)emit(t.a,t.b,t.c,t.rho);
        build(0,(int)items.size());
        auto source=triangles;
        for(int i=0;i<(int)items.size();i++)triangles[i]=source[items[i].id];
        items.clear();items.shrink_to_fit();
    }
    template<bool any=false>
    Hit trace(const Ray& r,float limit=150.f) const {
        Hit h={limit,-1};
        struct Entry{int node;float t;};
        Entry stack[48]; int sp=0;
        stack[sp++]={0,0.f};
        while(sp) {
            auto entry=stack[--sp];
            if(entry.t>h.t)continue;
            const Node& node=nodes[entry.node];
            if(node.left) {
                float x=r.distance(nodes[node.left].box,h.t),y=r.distance(nodes[node.right].box,h.t);
                if(x<y){
                    if(y<h.t)stack[sp++]={node.right,y};
                    if(x<h.t)stack[sp++]={node.left,x};
                }else{
                    if(x<h.t)stack[sp++]={node.left,x};
                    if(y<h.t)stack[sp++]={node.right,y};
                }
            }else for(int i=node.begin;i<node.end;i++){
                const Tri& tri=triangles[i];
                V p=cross(r.d,tri.e2);
                float det=dot(tri.e1,p);
                if(std::abs(det)<1e-10f||(tri.thin&&det<0.f))continue;
                float inv=1.f/det;
                V t=r.o-tri.v;
                float u=dot(t,p)*inv;
                if(u<0 || u>1)continue;
                V q=cross(t,tri.e1);
                float v=dot(r.d,q)*inv;
                if(v<0 || u+v>1)continue;
                float d=dot(tri.e2,q)*inv;
                if(d>epsilon && d<h.t){h={d,i}; if constexpr(any)return h;}
            }
        }
        return h;
    }
};
struct RNG {
    uint32_t state;
    float next(){state^=state<<13;state^=state>>17;state^=state<<5;return (state>>8)*(1.f/16777216.f);}
};
struct Result {
    V rgb={};float sky=0;
    V slope={};float contact=0;
    Result operator+(Result b)const{return {rgb+b.rgb,sky+b.sky,slope+b.slope,contact+b.contact};}
    Result operator*(float a)const{return {rgb*a,sky*a,slope*a,contact*a};}
};
struct Frame {
    V x,y,z;
    Frame(V n):z(n) {x=unit(cross(std::abs(n.y)<.95f?V{0,1,0}:V{0,0,1},n));y=cross(n,x);}
    V sample(float u,float t) const {
        float r=std::sqrt(u),a=6.28318530718f*t;
        return x*(r*std::cos(a))+y*(r*std::sin(a))+z*std::sqrt(1.f-u);
    }
};

constexpr float pi=3.14159265358979f;
constexpr float tau=6.28318530718f;
inline float fract(float a){return a-std::floor(a);}
inline float luminance(V v){return dot(v,{.2126f,.7152f,.0722f});}
inline float sat(float a){return std::clamp(a,0.f,1.f);}
inline uint8_t pack(float a){return uint8_t(sat(a)*255.f+.5f);}
struct Aperture {float y,x0,x1,z0,z1;};
struct Header {
    uint32_t version, width,height, sunW,sunH, ambientCount,sunCount,triangleCount;
    V sun,sunlight,sky;
    float solarRadius;
    uint32_t portCount,closeW,closeH,closeCount,airW,airH,airD,nearSamples;
};
static_assert(sizeof(Header)==104);
struct Baker {
    Header h={};
    std::array<Aperture,12> ports{};
    Scene scene;
    int spp=24,bounces=2,sunSpp=24;
    std::vector<Chart> charts;
    std::vector<Result> buffer;
    std::vector<uint8_t> direct,contacts,air;
    V solarX,solarY;
    bool read(const char* name) {
        std::ifstream in(name,std::ios::binary);
        in.read((char*)&h,sizeof(h));
        if(!in||h.version!=0x434D0004||!h.width||!h.sunW||!h.height||!h.sunH||
           h.width>8192||h.height>8192||h.sunW>8192||h.sunH>8192||
           !h.ambientCount||h.ambientCount>2000000||h.sunCount>2000000||
           !h.triangleCount||h.triangleCount>2000000)return false;
        if(!h.closeW||!h.closeH||h.closeW>8192||h.closeH>8192||h.closeCount>2000000||
           !h.nearSamples||h.nearSamples>4096||h.airW<2||h.airH<2||h.airD<2||
           h.airW>512||h.airH>512||h.airD>96)return false;
        if(h.portCount<3||h.portCount>ports.size())return false;
        in.read((char*)ports.data(),sizeof(Aperture)*h.portCount);
        if(!in)return false;
        h.sun=unit(h.sun);
        if(h.sun.y<=.01f||h.solarRadius<=0||h.solarRadius>.05f)return false;
        Frame disk(h.sun);solarX=disk.x*h.solarRadius;solarY=disk.y*h.solarRadius;
        charts.resize(h.ambientCount+h.sunCount+h.closeCount);
        in.read((char*)charts.data(),charts.size()*sizeof(Chart));
        if(!in)return false;
        for(size_t i=0;i<charts.size();i++){
            const Chart& c=charts[i];
            bool fine=i>=h.ambientCount;
            bool local=i>=h.ambientCount+h.sunCount;
            if(!(c.w>=1&&c.h>=1&&c.x>=0&&c.y>=0&&
              c.x+c.w<=(local?h.closeW:fine?h.sunW:h.width)&&c.y+c.h<=(local?h.closeH:fine?h.sunH:h.height)))return false;
        }
        std::vector<Exterior> triangles(h.triangleCount);
        in.read((char*)triangles.data(),triangles.size()*sizeof(Exterior));
        if(!in||in.peek()!=EOF)return false;
        scene.prepare(triangles);
        buffer.resize(size_t(h.width)*h.height);
        direct.resize(size_t(h.sunW)*h.sunH);
        contacts.resize(size_t(h.closeW)*h.closeH,255);
        air.resize(size_t(h.airW)*h.airH*h.airD);
        return true;
    }
    // A missed ray can see sky only through a real aperture. This forbids
    // accidental lighting through model seams and the bottom of the track bed.
    // The river terrace is a third disjoint solar sample domain. Leave the
    // two dust volumes in their original order (platform then tunnel).
    int room(V p) const{return p.x < -12.4f?2:p.z < -38.f?1:0;}
    const Aperture& source(int k)const{return ports[k?h.portCount-k:0];}
    bool exits(V p,V d,float pad=0.f) const{
        if(d.y<=0.f)return false;
        const auto& a=source(room(p));
        const V q=p+d*((a.y-p.y)/d.y);
        return q.x>a.x0-pad&&q.x<a.x1+pad&&q.z>a.z0-pad&&q.z<a.z1+pad;
    }
    float skyColor(V d) const{return .47f+.53f*std::max(0.f,d.y);}
    V disk(float u,float v) const{
        float r=std::sqrt(u),a=tau*v;
        return unit(h.sun+solarX*(r*std::cos(a))+solarY*(r*std::sin(a)));
    }
    float sunRay(V p,V n,V d)const{
        float mu=dot(n,d);
        if(mu<=0.f||!exits(p,d))return 0.f;
        return scene.trace<true>(Ray(p,d)).id<0 ? mu:0.f;
    }
    uint8_t sunlight(V p,V n,uint32_t seed)const{
        if(!exits(p,h.sun,.09f))return 0;
        RNG r{seed*747796405u+2891336453u};
        float sum=0,phase=r.next(),offset=r.next();
        for(int i=0;i<sunSpp;i++){
            sum+=sunRay(p,n,disk((i+offset)/sunSpp,phase));
            phase=fract(phase+.618033989f);
        }
        return pack(sum/sunSpp);
    }
    // Balance a cosine sample with a uniform-area sample of the vent.
    // The area PDF is converted to solid angle before combining weights.
    struct Selection {
        float weights[12]={};
        int choose(float& t,int count)const{
            for(int k=0;k<count;k++){
                if(t<weights[k]){t/=weights[k];return k;}
                t-=weights[k];
            }
            return -1;
        }
    };
    Selection distribution(V p,V normal)const{
        Selection s;
        float sum=0.f;
        for(unsigned k=0;k<h.portCount;k++){
            const auto& a=ports[k];
            if(p.y>=a.y-.02f)continue;
            const V dp=V{(a.x0+a.x1)*.5f,a.y,(a.z0+a.z1)*.5f}-p;
            const float r2=dot(dp,dp);
            const float cosine=std::max(.035f,dot(normal,dp)/std::sqrt(r2));
            const float omega=(a.x1-a.x0)*(a.z1-a.z0)*dp.y/(r2*std::sqrt(r2));
            sum+=(s.weights[k]=cosine*std::min(3.f,omega));
        }
        if(sum>0)for(unsigned k=0;k<h.portCount;k++)s.weights[k]/=sum;
        return s;
    }
    // Return negative if an environment ray left through an unintended seam.
    float portalPDF(V p,V d,const Selection* selection)const{
        if(d.y<=0.f)return -1.f;
        float pdf=0;bool open=p.y>=ports[0].y;
        for(unsigned k=0;k<h.portCount;k++){
            const auto& a=ports[k];
            if(p.y>=a.y)continue;
            const float t=(a.y-p.y)/d.y;
            const V q=p+d*t;
            if(q.x<a.x0||q.x>a.x1||q.z<a.z0||q.z>a.z1)continue;
            open=true;
            if(selection)pdf+=selection->weights[k]*t*t/(d.y*(a.x1-a.x0)*(a.z1-a.z0));
        }
        return open?pdf:-1.f;
    }
    float portal(V p,V n,float s,float t,V& d,const Selection& choice) const{
        int index=choice.choose(s,h.portCount);
        if(index<0)return 0;
        const auto& a=ports[index];
        const V q={a.x0+s*(a.x1-a.x0),a.y,a.z0+t*(a.z1-a.z0)};
        d=unit(q-p);
        float cosine=dot(d,n);
        if(cosine<=0)return 0.f;
        if(scene.trace<true>(Ray(p,d)).id>=0)return 0.f;
        const float pdf=portalPDF(p,d,&choice);
        if(pdf<0.f)return 0.f;
        return skyColor(d)*cosine/(cosine+pi*pdf);
    }

    // A forward pass records where a uniform sample of the solar disk and
    // roof opening first lands. Connecting these samples to diffuse vertices
    // resolves the small, bright patch on the floor even from the far wall.
    // Use the solid-angle PDF of the connection in BOTH MIS estimators.
    struct Landing {V point,n,power;float density;};
    std::vector<Landing> sunPoints;
    float apertureArea[3];
    void seedSun(){
        RNG r{5830423u};
        constexpr int side=256;
        sunPoints.resize(3*side*side);
        // Use the closest broken roof for next-event samples. A path that
        // actually crosses the room boundary uses the full BSDF weight.
        for(int k=0;k<3;k++){
        const auto& a=source(k);apertureArea[k]=(a.x1-a.x0)*(a.z1-a.z0);
        for(int i=0;i<side*side;i++){
            const V q={a.x0+(i%side+r.next())*(a.x1-a.x0)/side,a.y,
                       a.z0+(i/side+r.next())*(a.z1-a.z0)/side};
            const float u=r.next(),v=r.next();
            const V d=disk(u,v),o=q+d*16.f;
            const Hit hit=scene.trace(Ray(o,d*(-1.f)));
            if(hit.id<0)continue;
            const Tri& tri=scene.triangles[hit.id];
            const float cosSun=dot(tri.n,d);
            if(cosSun<=0.f)continue;
            sunPoints[i+k*side*side]={o-d*hit.t,tri.n,tri.rho*h.sunlight*cosSun,cosSun/(apertureArea[k]*d.y)};
        }
        }
    }
    static float balance(float a,float b,float dist2,float areaPDF,float rate){
        const float proj=a*b;
        return proj/std::max(1e-12f,proj+rate*pi*areaPDF*dist2);
    }
    V connect(V p,V n,V& dir,RNG& r,float rate)const{
        const int count=int(sunPoints.size()/3);
        const Landing& q=sunPoints[room(p)*count+int(r.next()*count)];
        if(q.density<=0.f)return {};
        const V v=q.point-p;
        float prod=dot(v,n),back=-dot(v,q.n);
        if(prod<.0004f||back<.0004f)return {};
        const float rr=dot(v,v),dist=std::sqrt(rr);
        dir=v*(1.f/dist);
        const float weight=balance(prod/dist,back/dist,rr,q.density,rate);
        if(scene.trace<true>(Ray(p,dir),dist-.0012f).id>=0)return {};
        return q.power*weight;
    }
    // Sky seen before a collision goes in A only. No direct sun hits enter
    // the RGB channels. Those contain paths with at least one reflection.

    Result sample(V origin,V n,int samples,uint32_t seed)const{
        Frame f(n);
        const Selection initialPorts=distribution(origin,n);
        RNG rng{seed*747796405u+2891336453u};
        float phase=rng.next(),offset=rng.next(),az=rng.next(),shift=rng.next();
        Result total;
        for(int i=0;i<samples;i++){
            V p=origin,normal=n,d=f.sample((i+offset)/samples,phase);
            phase=fract(phase+.618033989f);
            const V initial=d;
            V beta={1,1,1},radiance={},target={};
            auto choice=initialPorts;
            const float sky=portal(p,n,fract((i+.5f)/samples+shift),az,target,choice);
            az=fract(az+.618033989f);
            total.sky+=sky;
            V slope=(target-n*dot(target,n))*(sky*luminance(h.sky)/std::max(dot(target,n),.12f));
            for(int bounce=0;bounce<=bounces;bounce++){
                const float rate=bounce==0?.5f:.20f;
                if(bounce<bounces&&rng.next()<rate){
                    V dir={};
                    const V term=beta*connect(p,normal,dir,rng,rate);
                    if(bounce==0){
                        const float mu=dot(dir,n);
                        total.rgb=total.rgb+term;
                        slope=slope+(dir-n*mu)*(luminance(term)/std::max(mu,.12f));
                    }else radiance=radiance+term;
                }
                const Hit h0=scene.trace(Ray(p,d));
                const float mu=std::max(0.f,dot(normal,d));
                if(h0.id<0){
                    const float pdf=portalPDF(p,d,&choice);
                    if(pdf>=0.f){
                        const float v=skyColor(d)*mu/std::max(.000001f,mu+pi*pdf);
                        if(!bounce){
                            total.sky+=v;
                            slope=slope+(d-n*mu)*(v*luminance(h.sky)/std::max(mu,.12f));
                        }else radiance=radiance+beta*h.sky*v;
                    }
                    break;
                }
                if(!bounce&&h0.t<.34f){
                    float q=1.f-h0.t/.34f;
                    total.contact+=q*q;
                }
                if(bounce==bounces)break;
                const Tri& hit=scene.triangles[h0.id];
                const float back=-dot(d,hit.n);
                if(back<=0.f)break;
                normal=hit.n;
                beta=beta*hit.rho;
                const int domain=room(p);
                p=p+d*h0.t+normal*.0011f;
                if(dot(normal,h.sun)>-h.solarRadius&&exits(p,h.sun,.09f)){
                    const float u=rng.next(),v=rng.next();
                    const V solar=disk(u,v);
                    const float power=sunRay(p,normal,solar);
                    if(power>0){
                        float pdf=domain==room(p)?power/(apertureArea[domain]*solar.y):0.f;
                        float weight=balance(mu,back,h0.t*h0.t,pdf,rate);
                        radiance=radiance+beta*h.sunlight*(power*weight);
                    }
                }
                if(std::max({beta.x,beta.y,beta.z})<.002f)break;
                choice=distribution(p,normal);
                const float u=rng.next(),v=rng.next();
                radiance=radiance+beta*h.sky*portal(p,normal,u,v,target,choice);
                const float a=rng.next(),radial=rng.next();
                d=Frame(normal).sample(radial,a);
            }
            total.rgb=total.rgb+radiance;
            const float mu=std::max(.0f,dot(initial,n));
            total.slope=total.slope+slope+(initial-n*mu)*(luminance(radiance)/std::max(mu,.12f));
        }
        return total*(1.f/samples);
    }
    // Local light loss at small contacts, sampled at a much finer spacing
    // than the diffuse cache. 255 is reserved for surfaces without this pass.
    uint8_t contact(V p,V n,int index)const{
        Frame f(n);float sum=0;
        RNG rng{index*747796405u+2891336453u};
        float phase=rng.next(),offset=rng.next();
        for(unsigned j=0;j<h.nearSamples;j++){
            const V d=f.sample((j+offset)/h.nearSamples,phase);
            phase=fract(phase+.618033989f);
            auto hit=scene.trace(Ray(p,d),.34f);
            const float occlusion=1.f-hit.t/.34f;
            sum+=occlusion*occlusion;
        }
        return uint8_t(254.f*std::sqrt(sum/h.nearSamples)+.5f);
    }
    // A sheared volume aligned to the solar rays. Thin bars remain aligned
    // from one altitude to the next, even with relatively few slices.
    void traceAir(int first,int last){
        const int samples=std::min(18,std::max(4,sunSpp/5));
        for(int i=first;i<last;i++){
            const unsigned slice=i/(h.airW*h.airH),depth=h.airD/2;
            const bool tunnel=slice>=depth;
            const auto& a=ports[tunnel?h.portCount-1:0];
            const float u=(float(i%h.airW)+.5f)/h.airW;
            const float v=(float(i/h.airW%h.airH)+.5f)/h.airH;
            const float w=(float(slice%depth)+.5f)/depth;
            V p=V{a.x0+u*(a.x1-a.x0),a.y,a.z0+v*(a.z1-a.z0)}
                   +h.sun*((w-1.f)*(a.y+(tunnel?1.36f:0.f))/h.sun.y);
            RNG rng{i*747796405u+2891336453u};
            float phase=rng.next(),offset=rng.next();
            int visible=0;
            for(int j=0;j<samples;j++){
                V d=disk((j+offset)/samples,phase);
                phase=fract(phase+.618033989f);
                if(scene.trace<true>(Ray(p,d)).id<0)visible++;
            }
            air[i]=pack(float(visible)/samples);
        }
    }
    void traceRange(int index,int first,int last){
        const Chart& c=charts[index];
        int w=int(c.w),ht=int(c.h);
        bool fine=unsigned(index)>=h.ambientCount;
        bool local=unsigned(index)>=h.ambientCount+h.sunCount;
        const int stride=local?h.closeW:fine?h.sunW:h.width;
        for(int i=first;i<last;i++){
            int x=i%w,y=i/w;
            // Inset the first and last sample by a fraction of a cell. Keep
            // the central samples aligned with their exact texture centres.
            float u=w==1?.5f:std::clamp(float(x),.065f,w-1.065f)/(w-1);
            float v=ht==1?.5f:std::clamp(float(y),.065f,ht-1.065f)/(ht-1);
            V p=c.p+c.du*u+c.dv*v+c.n*.0011f;
            int pixel=(int(c.y)+y)*stride+int(c.x)+x;
            if(local){
                contacts[pixel]=contact(p,c.n,pixel);
            }else if(fine){
                direct[pixel]=sunlight(p,c.n,pixel);
            }else{
                // Avoid sampling the sealed interiors where solids overlap.
                Hit test=scene.trace(Ray(p,c.n));
                if(test.id>=0&&dot(scene.triangles[test.id].n,c.n)>.0001f){
                    buffer[pixel].contact=-1.f;continue;
                }
                buffer[pixel]=sample(p,c.n,spp,pixel);
            }
        }
    }

    // Separable cross-bilateral reconstruction within a single lightmap island.
    // The contact term preserves creases while diffuse energy is averaged.
    void filter(const Chart& c,int step,bool vertical,std::vector<Result>& dst)const{
        int w=int(c.w),height=int(c.h);
        int off=int(c.y)*h.width+int(c.x),stride=vertical?h.width:1;
        for(int y=0;y<height;y++)for(int x=0;x<w;x++){
            int pixel=off+y*h.width+x;
            const Result a=buffer[pixel];
            Result total;float sum=0;
            const int axis=vertical?y:x,len=vertical?height:w;
            for(int j=-2;j<=2;j++){
                if(axis+j*step<0||axis+j*step>=len)continue;
                const Result b=buffer[pixel+j*stride*step];
                if(b.contact<0.f)continue;
                float dc=a.contact-b.contact;
                float k=(j==0?6.f:std::abs(j)==1?4.f:1.f);
                if(a.contact>=0.f){
                    const float d=a.sky-b.sky;
                    const float range=.000009f+.006f*(a.sky+b.sky)+(a.sky+b.sky)*.28f/spp;
                    k/=1.f+17.f*dc*dc+.36f*d*d/range;
                }
                sum+=k;total=total+b*k;
            }
            dst[pixel]=sum>0.f?total*(1.f/sum):a;
        }
    }
    void smooth(int threads){
        std::vector<Result> tmp(buffer.size());
        constexpr int passes=2;
        for(int j=0;j<2*passes;j++){
            std::atomic<uint32_t> id{0};
            std::vector<std::thread> pool;
            for(int k=0;k<threads;k++)pool.emplace_back([&](){
                uint32_t idx;
                while((idx=id.fetch_add(1))<h.ambientCount)filter(charts[idx],1<<(j/2),j%2,tmp);
            });
            for(auto& th:pool)th.join();
            buffer.swap(tmp);
        }
    }
    bool write(const char* path)const{
        std::ofstream out(path,std::ios::binary);
        std::vector<float> primary(4*buffer.size());
        std::vector<uint8_t> extra(4*buffer.size());
        for(size_t i=0;i<buffer.size();i++){
            const Result a=buffer[i];float* p=&primary[i*4];uint8_t* e=&extra[i*4];
            p[0]=a.rgb.x;p[1]=a.rgb.y;p[2]=a.rgb.z;p[3]=a.sky;
            float lum=luminance(a.rgb+h.sky*a.sky);
            V n=a.slope*(1.f/std::max(lum+.00045f,.52f*std::sqrt(dot(a.slope,a.slope))));
            e[0]=pack(.5f+.25f*n.x);e[1]=pack(.5f+.25f*n.y);e[2]=pack(.5f+.25f*n.z);
            e[3]=pack(std::sqrt(sat(a.contact)));
        }
        out.write((const char*)primary.data(),primary.size()*sizeof(float));
        out.write((const char*)extra.data(),extra.size());
        out.write((const char*)direct.data(),direct.size());
        out.write((const char*)contacts.data(),contacts.size());
        out.write((const char*)air.data(),air.size());
        return out.good();
    }
};
int main(int argc,char** argv){
    if(argc!=7){std::fprintf(stderr,"baker scene.bin output.bin paths bounces threads sunSamples\n");return 1;}
    Baker b;
    if(!b.read(argv[1])){std::fprintf(stderr,"Invalid scene\n");return 2;}
    b.seedSun();
    b.spp=std::clamp(std::atoi(argv[3]),1,65536);
    b.bounces=std::clamp(std::atoi(argv[4]),1,12);
    const int threads=std::clamp(std::atoi(argv[5]),1,128);
    b.sunSpp=std::clamp(std::atoi(argv[6]),1,2048);
    struct Job {int chart,first,last;};
    std::vector<Job> jobs;
    int count=0;
    for(int i=0;i<(int)b.charts.size();i++){
        const Chart& c=b.charts[i];
        int n=int(c.w*c.h);count+=n;
        for(int k=0;k<n;k+=128)jobs.push_back({i,k,std::min(n,k+128)});
    }
    for(int k=0;k<int(b.air.size());k+=512)
        jobs.push_back({-1,k,std::min(k+512,int(b.air.size()))});
    count+=int(b.air.size());
    std::printf("%zu triangles, %d regions, %d light samples. CPU: %d threads, %d paths, %d bounces, %d sun samples\n",
        b.scene.triangles.size(),int(b.charts.size()),count,threads,b.spp,b.bounces,b.sunSpp);
    std::fflush(stdout);
    std::atomic<int> j{0},completed{0};
    std::vector<std::thread> pool;
    const auto start=std::chrono::steady_clock::now();
    for(int k=0;k<threads;k++)pool.emplace_back([&](){
        int id;
        while((id=j.fetch_add(1))<(int)jobs.size()){
            const Job& task=jobs[id];
            if(task.chart<0)b.traceAir(task.first,task.last);
            else b.traceRange(task.chart,task.first,task.last);
            completed+=task.last-task.first;
        }
    });
    int timer=0;
    while(completed.load()<count){
        std::this_thread::sleep_for(std::chrono::milliseconds(250));
        if(++timer%80==0){
            std::printf("Completed %d of %d surface samples in %d s\n",completed.load(),count,timer/4);
            std::fflush(stdout);
        }
    }
    for(auto& th:pool)th.join();
    b.smooth(threads);
    if(!b.write(argv[2]))return 3;
    std::printf("Daylight in %.2f s\n",std::chrono::duration<double>(std::chrono::steady_clock::now()-start).count());
    return 0;
}
