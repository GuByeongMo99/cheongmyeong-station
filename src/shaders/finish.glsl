varying vec2 uv0;
uniform highp sampler2D colorMap,zMap;
uniform highp sampler3D airMap;
uniform mat4 world,inv;
uniform vec3 shaftMin,shaftSize,boreMin,boreSize,sun,solarTint,layers;
uniform vec2 size,focus;
uniform float exposure,dust;
uniform int stage;
uniform bool clayView,economy,hasHistory;
uniform sampler2D lastCity;
uniform mat4 lastProject;
uniform sampler2D castDepth;
uniform float castAmount;
uniform mat4 castVP;
uniform vec4 actorGround;
float walkingShade(float span,vec3 radiance){
    if(castAmount==0.||span>7.1)return 1.;
    vec3 ray=normalize((inv*vec4(uv0*2.-1.,0.,1.)).xyz);
    vec3 p=(world*vec4(ray*span,1.)).xyz;
    vec3 distanceToActor=p-actorGround.xyz;
    if(dot(distanceToActor,distanceToActor)>5.2||distanceToActor.y<-.58||distanceToActor.y>1.92)return 1.;
    // A coarse sun caster is for the floor and nearby walls. Let the
    // dedicated close-up face map handle the fringe and facial contours.
    // Otherwise this second shadow crushes the glints on the eyes and nose.
    float radius2=dot(distanceToActor.xz,distanceToActor.xz);
    float body=smoothstep(.25,.57,distanceToActor.y)*(1.-smoothstep(.48,.81,radius2));
    if(body>.999)return 1.;
    vec3 q=(castVP*vec4(p,1.)).xyz*.5+.5;
    if(any(greaterThan(abs(q-.5),vec3(.492))))return 1.;
    bool bore=p.z< -49.;
    vec3 lo=bore?boreMin:shaftMin,cell=bore?boreSize:shaftSize;
    vec3 a=(vec3(p.xz+sun.xz*((lo.z+cell.z-p.y)/sun.y),p.y)-lo)/cell;
    float light=smoothstep(21.,25.8,-p.x)*.75;
    if(all(lessThanEqual(abs(a-.5),vec3(.501)))){
        a.z=.5*(float(bore)+clamp(a.z,.011,.989));
        light=textureLod(airMap,a,0.).r;
    }
    float lum=max(.0,dot(radiance,vec3(.2126,.7152,.0722)));
    if(light<.006&&lum<.145)return 1.;
    float shade=0.;
    vec2 b=vec2(.0041,0.);
    for(int i=0;i<8;i++){
        float depth=textureLod(castDepth,q.xy+b*sqrt(float(i)),0.).r;
        shade+=smoothstep(.0036,.0143,q.z-depth);
        b=mat2(-.73737,.67549,-.67549,-.73737)*b;
    }
    // The shaft stores sky visibility averaged across several rays. A
    // sunlit tile still loses its entire direct component in partial sky.
    float sunlit=smoothstep(.12,.47,lum);
    float key=pow(lum,.594);
    float direct=mix(.67*light,key/(key+.053),sunlit);
    return 1.-direct*shade*.125*(1.-body);
}

// Intersect the eye ray with the baked sun-aligned volume. Stop at the
// actual surface depth, including when inside the shaft or looking up.
float inAir(float depth,vec3 low,vec3 span,float slot){
    vec4 view=inv*vec4(uv0*2.-1.,depth*2.-1.,1.);
    vec3 ray=mat3(world)*(view.xyz/view.w);
    float farthest=length(ray);
    ray/=farthest;
    vec3 eye=world[3].xyz;
    vec3 origin=vec3(eye.xz+sun.xz*((low.z+span.z-eye.y)/sun.y),eye.y);
    vec3 dir=vec3(ray.xz-sun.xz*(ray.y/sun.y),ray.y);
    vec3 q=(origin-low)/span,vel=dir/span;
    vec3 reciprocal=1./(vel+vec3(1.e-9));
    vec3 a=-q*reciprocal,b=(1.-q)*reciprocal;
    vec3 lo=min(a,b),hi=max(a,b);
    float nearT=max(0.,max(lo.x,max(lo.y,lo.z)));
    float farT=min(farthest,min(hi.x,min(hi.y,hi.z)));
    if(farT<=nearT)return 0.;
    float segment=farT-nearT;
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float integral=0.;
    float halfSlice=1./float(textureSize(airMap,0).z);
    // On the 540p path, a ray may just graze the lit cell. Keep
    // several samples near the boundary and spend more inside the shaft.
    int N=economy?int(clamp(ceil(segment*2.9),4.,14.)):48;
    float dt=segment/float(N);
    for(int i=0;i<N;i++){
        vec3 uv=q+vel*(nearT+(float(i)+jitter)*dt);
        vec3 sampleAt=vec3(uv.xy,.5*(slot+clamp(uv.z,halfSlice,1.-halfSlice)));
        integral+=textureLod(airMap,sampleAt,0.).r*(.13+.87*smoothstep(.1,.94,uv.z));
    }
    float phase=.86+.65*max(0.,dot(ray,sun));
    return integral*dt*phase;
}
float sampleL(vec2 pixel){
    ivec2 coord=ivec2(clamp(pixel,vec2(.0),size-1.));
    return luminance(texelFetch(colorMap,coord,0).rgb);
}
// Local contrast on scene-linear radiance. Work on ratios, so a small
// sky highlight cannot outline a dark tile beside it.
vec3 tap(vec2 pixel){
    return texelFetch(colorMap,ivec2(clamp(pixel,vec2(.0),size-1.)),0).rgb;
}
vec3 clarity(vec3 c,float distanceM){
    vec2 p=floor(gl_FragCoord.xy);
    float v=luminance(c);
    vec3 a=.5*(tap(p+vec2(0.,1.))+tap(p-vec2(0.,1.)));
    vec3 b=.5*(tap(p+vec2(1.,0.))+tap(p-vec2(1.,0.)));
    float adjacent=luminance(.5*(a+b));
    float wide=.25*(sampleL(p+vec2(3.,2.))+sampleL(p+vec2(-2.,3.))+
                     sampleL(p+vec2(-3.,-2.))+sampleL(p+vec2(2.,-3.)));
    float r=clamp((v-adjacent)/(.002+v+adjacent),-.31,.29);
    float w=clamp((v-wide)/(.006+v+wide),-.49,.51);
    // Do not re-sharpen a sub-pixel rail, mullion or leaf after MSAA.
    // At distance, redistribute contrast to the wider four-tap band.
    // Filter more along a jagged line than across its silhouette.
    float farView=smoothstep(57.,199.,distanceM);
    float da=abs(luminance(a)-v),db=abs(luminance(b)-v);
    vec3 along=mix(a,b,(.001+da)/(.002+da+db));
    vec3 quiet=mix(c,min(along,c*1.68+.012),.254*farView);
    return quiet*exp2((1.46-1.397*farView)*r+(.65+.132*farView)*w);
}
vec3 photo(vec3 c){
    c=max(vec3(0.),c);
    if(!clayView){
        // A fixed shadow toe and shoulder, never driven by screen averages.
        float ev=dot(c,vec3(.2126,.7152,.0722));
        c*=1.+.324/(1.+ev*.64)+.529/(.13+sqrt(ev)*2.05)+.024/(.004+2.6*ev);
        c*=vec3(1.064,1.002,.961);
    }
    // Smooth highlight shoulder, with a little chroma retained in the brightest light.
    float peak=max(.001,max(c.r,max(c.g,c.b)));
    vec3 local=1.-pow(1.+1.89*c,vec3(-.68));
    float strength=(clayView?.34:.389)*smoothstep(.3,4.,peak);
    vec3 film=mix(local,c/peak*max(local.r,max(local.g,local.b)),strength);
    // Gentle film curve, retaining deep tones in cracks and rough metal.
    if(!clayView)film=clamp(film*(1.+.475*(film-.346)*(1.-film))-.0049*(1.-film),.0,1.);
    if(!clayView){
        // Daylight negative. Keep shaded metal slightly cooler and retain
        // the colour of warm sun. Both comparison states use this same curve.
        float luma=luminance(film);
        float dark=1.-smoothstep(.071,.31,luma);
        film=mix(film,mix(vec3(luma),film,.796)*vec3(.947,.988,1.077),dark);
        film*=1.031-.103*dark;
        film=pow(max(film,vec3(.0)),vec3(1.059));
        film*=1.+.269*(film-.143)*(1.-film);
        film=film/(1.+.039*film*film*film);
    }
    return film;
}
// Reproject *the same world point*, not the same screen pixel. A changed
// surface, silhouette, foreground, river or quick pan rejects the old sample.
vec3 settle(vec3 color,float span){
    if(!hasHistory||span<68.||span>1496.)return color;
    vec3 ray=normalize((inv*vec4(uv0*2.-1.,0.,1.)).xyz);
    vec4 p=world*vec4(ray*span,1.);
    if(p.y<3.46)return color;
    vec4 old=lastProject*p;
    vec2 uv=.5+.5*old.xy/max(.01,old.w);
    vec2 offset=(uv-uv0)*size;
    float shift=dot(offset,offset);
    if(shift>64.||max(abs(uv.x-.5),abs(uv.y-.5))>.498)return color;
    vec3 previous=texture2D(lastCity,uv).rgb;
    vec3 delta=previous-color;
    float error=max(abs(delta.r),max(abs(delta.g),abs(delta.b)));
    float trust=smoothstep(68.,175.,span)*(1.-smoothstep(.056,.144,error));
    vec2 sub=abs(offset-round(offset));
    trust*=(.756-.422*smoothstep(.012,.423,length(sub)))*(1.-smoothstep(1.44,64.,shift));
    return color+trust*clamp(delta,vec3(-.076),vec3(.076));
}
// Rack focus only for the character screen. Reconstruct view-space metres
// from the depth buffer. The HDR alpha channel also carries hair coverage.
float lensDepth(vec2 uv){
    return 1./max(.00001,inv[2].w*(texture2D(zMap,uv).r*2.-1.)+inv[3].w);
}
vec3 softenBehind(vec3 sharp){
    float diff=lensDepth(uv0)-focus.y;
    float rad=focus.x*min(11.,size.y*.0096)*smoothstep(.127,.781,diff);
    if(rad<.37)return sharp;
    vec2 v=vec2(1.,0.);
    vec4 sum=vec4(sharp,1.);
    for(int i=0;i<22;i++){
        v=mat2(-.737369,.675490,-.675490,-.737369)*v;
        vec2 xy=uv0+v*(rad*sqrt((float(i)+.75)/22.))/size;
        // Reject foreground samples so the cheeks never bleed onto tiles.
        float weight=smoothstep(.112,.23,lensDepth(xy)-focus.y);
        sum+=vec4(texture2D(colorMap,xy).rgb,1.)*weight;
    }
    return mix(sharp,sum.rgb/sum.a,smoothstep(.37,1.95,rad));
}
void main(){
    vec4 surface=texture2D(colorMap,uv0);
    vec3 c=surface.rgb;
    if(stage==0&&!clayView)c=clarity(c,surface.a);
    if(castAmount>0.)c*=walkingShade(surface.a,c);
    if(stage==0&&layers.x>0.&&dust>0.){
        float z=texture2D(zMap,uv0).r;
        float mist=inAir(z,shaftMin,shaftSize,0.)+inAir(z,boreMin,boreSize,1.)*1.43;
        c+=solarTint*mist*((clayView?.25:.046)*dust*exposure);
    }
    if(focus.x>.001&&stage==0&&!clayView)c=softenBehind(c);
    gl_FragColor=vec4(stage==0?photo(c):c,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb=settle(gl_FragColor.rgb,surface.a);
}
