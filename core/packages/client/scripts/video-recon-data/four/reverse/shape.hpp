#pragma once
namespace envelope {
static float strength=reversePlan::f("HULL",.8f);
static float scale=reversePlan::f("SIDE",1.075f);
static float shift=reversePlan::f("OFFSET",0.f);
struct Cover {
  static constexpr int N=8,R=80;
  float span[N][2*R+2],x,y,unit,dx[N],dy[N],norm;
  Cover(){for(int j=0;j<N;j++)dx[j]=cosf(j*M_PI/N),dy[j]=sinf(j*M_PI/N);}
  void fit(const Frame&f,float side){
    x=f.dx;y=f.dy;unit=side/64.f;norm=4.f/sq(side/4.f);
    memset(span,0,sizeof span);
    for(int j=max(0,int(y-1.15f*side));j<min(float(f.h),y+1.15f*side);j+=2){
      for(int i=max(0,int(x-1.15f*side));i<min(float(f.w),x+1.15f*side);i+=2){
        int idx=j*f.w+i,b=f.ink[idx],w=(b>>4),col=b&15;
        if(!col||col>5||w<7||(col==5&&f.light[idx]<65))continue;
        float u=(i-x)/unit,v=(j-y)/unit;
        if(sq(u)+sq(v)>sq(68.f))continue;
        float mass=(w-5)*.1f*norm;
        for(int h=0;h<N;h++) span[h][R+int(roundf(dx[h]*u+dy[h]*v))]+=mass;
      }
    }
    for(auto& bins:span)
      for(int i=1;i<2*R+2;i++)
        bins[i]+=bins[i-1];
  }
  inline float penalty(const Pose &p) const{
    if(strength<=0)return 0;
    float err=0,ox=(p.x-x)/unit,oy=(p.y-y)/unit,r=1.475f*p.s/unit;
    for(int h=0;h<N;h++){
      float u=dx[h],v=dy[h];
      float radius=r*(abs(u*p.r[0]-v*p.u[0])+abs(u*p.r[1]-v*p.u[1])+abs(u*p.r[2]-v*p.u[2]));
      float center=R+u*ox+v*oy;
      auto read=[&](float t){
        int k=clamp(int(t),0,2*R);
        return span[h][k]+clamp(t-k,0.f,1.f)*(span[h][k+1]-span[h][k]);
      };
      float e=read(center-radius)+span[h][2*R+1]-read(center+radius);
      err+=min(3.f,e);
    }
    return strength*err;
  }
};
static Cover contour;
}
