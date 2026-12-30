#pragma once
// Detect the airborne interval in a fixed crop from body motion of the
// tracked cube. Test all aligned faces plus one last-layer AUF, without
// assuming the puzzle was at identity at the instant of release.
namespace drop {
struct Event {int i=-1;float strength=0;};
using Guide=vector<array<float,3>>;
Event downhill(const Guide&g){
  Event best;
  int n=g.size();
  for(int i=max(6,n*86/100);i+9<n;i++){
    float span=g[i][2],x=0,y=0;
    for(int j=1;j<=6;j++){
      y+=(g[i+j][1]-g[i-j][1])/span;
      x+=abs(g[i+j][0]-g[i-j][0])/span;
    }
    float score=(y-.20f*x)/6.f;
    if(score>best.strength) best={i,score};
  }
  return best;
}
int upper(Pose p){
  float best=-10;int k=-1;
  for(int i=0;i<6;++i){
    float val=dot(p.u,norm[i*16])+.52f*dot(p.t,norm[i*16]);
    if(val>best){ k=i;best=val; }
  }
  return k;
}
struct Sample {
  float score,confidence,mass;int id,i;Pose p;
};
void release(const Movie&m,const string&out){
  auto&frames=m.frames;
  Guide g(frames.size());
  require(getenv("GUIDE"),"Guide required");
  ifstream in(getenv("GUIDE"));
  for(auto &b:g)require(bool(in>>b[0]>>b[1]>>b[2]),"Invalid drop guide");
  Event peak=downhill(g);
  require(peak.i>=12 && peak.strength>.38f,"No release in final region");
  cerr<<"release peak "<<peak.i<<" score "<<peak.strength<<endl;
  Field f; f.loss=.41f;
  ofstream evidence(out+".candidates");
  vector<Sample> all;
  auto better=[](const Sample&a,const Sample&b){return a.score>b.score;};
  for(int i=peak.i-2;i>=peak.i-12;i--){
    auto&frame=frames[i];f.build(frame);
    const auto [x,y,s]=g[i];
    auto assess=[&](const Pose&p,int fixed=-1){
      Read read;read.sample(f,p,.33f);
      
      int face=upper(p);
      auto value=[&](int a){
        auto &change=moves[a];float total=0,hits[6]{};
        for(int z=0;z<read.len;z++){
          auto &t=read.obs[z];
          float good=t.gain[change.src[t.slot]/16]+t.mass*f.loss;
          total+=good;
          hits[t.slot/16]+=good;
        }
        int used=0;for(float h:hits)used+=h>=1.65f;
        const float ratio=3*p.s/s;
        const float score=total-.58f*read.mass-3.f*max(0,2-used)+.34f*min(3,used)
                   -60.f*sq(ratio-.655f)-37.f*(sq((p.x-x)/s)+sq((p.y-y)/s))-.12f*(a!=0);
        return Sample{score,total/max(read.mass,.1f),read.mass,a,i,p};
      };
      if(fixed>=0)return value(fixed);
      Sample best=value(0);
      for(int j=0;j<3;j++){
        auto q=value(1+3*face+j);
        if(q.score>best.score)best=q;
      }
      return best;
    };
    vector<Sample> list;
    auto propose=[&](Pose p){
      if(hypot(p.x-x,p.y-y)>.24f*s||p.s*3<.42f*s||p.s*3>.90f*s)return;
      for(auto&r:variants){
        auto v=assess(r.mul(p));
        if(v.confidence>.57f && v.mass>7)list.push_back(v);
      }
    };
    for(auto&p:frame.views)propose(p);
    Pose identity={x,y,.655f*s/3,.015f,{1,0,0},{0,1,0},{0,0,1}};
    for(float yaw:{-.75f,-.45f,-.18f,.1f,.38f,.67f})
      for(float pitch:{-.7f,-.42f,-.14f,.14f,.42f,.7f})
        for(float roll:{-.45f,-.22f,0.f,.22f,.45f})
          propose(identity.step(4,yaw).step(3,pitch).step(5,roll));
    sort(list.begin(),list.end(),better);
    vector<Sample> best;
    for(auto&v:list){
      if(best.size()>28)break;
      bool near=false;
      for(auto&q:best)if(v.p.distance(q.p)<.04f && q.id==v.id)near=true;
      if(near)continue;
      auto p=v.p;
      optimize(p,[&](const Pose&q){return assess(q,v.id).score-.24f*q.distance(v.p);},
          {.16f,.11f,.073f,.045f,.02f});
      if(upper(p)!=upper(v.p))continue;
      best.push_back(assess(p,v.id));
    }
    sort(best.begin(),best.end(),better);
    bool used[19]={};
    for(auto&q:best)if(!used[q.id]){
      used[q.id]=true;
      all.push_back(q);
      evidence<<q.i<<' '<<moves[q.id].name<<' '<<q.score<<' '<<q.confidence<<' '<<q.mass<<' '<<q.p<<'\n';
    }
  }
  Sample result{};float best=-100;
  for(auto&q:all){
    float total=q.score;
    int count=0;
    for(auto&v:all)if(v.id==q.id&&v.i!=q.i &&abs(q.i-v.i)<5&&q.p.angle(v.p)<.22f&&v.confidence>.85f){
      total+=.35f*v.score;count++;
    }
    total-=.25f*max(0,peak.i-q.i-5);
    if(count>=2&&total>best&&q.confidence>.87f){
      result=q;best=total;
    }
  }
  require(best>0,"Need consistent release observation");
  auto&q=result;
  cout<<"held anchor "<<q.i<<" AUF "<<moves[q.id].name<<" score "<<q.score<<" confidence "<<q.confidence<<" upper "<<upper(q.p)<<endl;
  ofstream(out)<<q.i<<' '<<q.p<<' '<<stateText(moves[q.id](solved))<<'\n';
  ofstream(out+".release")<<peak.i<<' '<<q.i<<' '<<moves[q.id].name<<' '<<best<<'\n';
}
}
