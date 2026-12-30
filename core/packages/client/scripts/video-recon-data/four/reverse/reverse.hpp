#pragma once
#include <unordered_map>
namespace reversePlan {
float f(const char* name, float d){return getenv(name)?stof(getenv(name)):d;}
struct Edge {int a,b,c,d;};
struct Profile {
  int opp=0,centers=0,bars=0,pairs=0,aligned=0,lanes=0,formed=0,ready=0;
  int cross=-1, slots=0, coherent=0,axis=-1;
  float value=0, bias=0;
};
struct Progress{
  Edge edges[12];
  // For each possible base and adjacent corner, find the corner and the
  // two wing pieces above it. Side and up colours are inferred from centres.
  int sub[6][4][7];
  int schemes[24][6];
  float gain=f("GAIN",1.f),weight=f("PERSIST",.045f), crossWeight=f("CROSS",1.f), slotWeight=f("SLOTS",.6f),
        broad=f("BREAK",1.1f), structural=f("REDUCED",1.f);
  int primary=-1;
  float slip=f("SLIP",6.f), fall=f("FALL",3.f), sides=f("SIDEWIDE",1.07f),disrupt=f("SIDEAWAY",1.7f), undo=f("BACKWARDS",0.f);
  unordered_map<uint64_t,vector<int>> phase;
  uint64_t key(const State&s){
    uint64_t result=0;
    for(int k=0;k<96;k+=16) for(int j:{5,6,9,10})result=result*6+s[k+j];
    return result;
  }
  void setup(int upper){
    primary=(upper+3)%6;
    int e=0;
    for(int a=0;a<6;a++){
      int corner=0;
      for(int b=0;b<6;b++)if(a%3!=b%3){
        int ids[4],n=0;
        if(b>a){
          for(int k=0;k<96;k++)if((k/16==a || k/16==b) && dot(norm[a*16],c[k])>1.f && dot(norm[b*16],c[k])>1.f){
            int outer=0;
            for(int j=0;j<3;j++)outer+=layer[k][j]==0||layer[k][j]==3;
            if(outer==2) ids[n++]=k;
          }
          assert(n==4); edges[e++]={ids[0],ids[1],ids[2],ids[3]};
        }
        for(int d=b+1;d<6;d++)if(d%3!=a%3&&d%3!=b%3){
          int m=0;
          for(int k=0;k<96;k++) if(dot(norm[b*16],c[k])>1.f && dot(norm[d*16],c[k])>1.f && dot(norm[a*16],c[k])>-.8f)
            sub[a][corner][m++]=k;
          assert(m==7); ++corner;
        }
      }
      assert(corner==4);
    }
    assert(e==12);
    for(int i=0;i<24;i++){
      auto q=rotations[i](solved);
      for(int a=0;a<6;a++)schemes[i][a]=q[a*16];
      phase[key(q)].push_back(i);
      for(auto& m:moves) if(m.inner&&m.width==1)
        phase[key(m(q))].push_back(i);
    }
    cerr<<"prepared "<<phase.size()<<" centre patterns, base colour "<<primary<<endl;
  }
  inline Profile assess(const State&s) {
    Profile p;
    int centers[6],base=-1,side[6];
    fill_n(side,6,-1);
    for(int f=0;f<6;f++){
      auto q=s.data()+f*16;
      int n=(q[5]==q[6])+(q[9]==q[10])+(q[5]==q[9])+(q[6]==q[10]);
      p.bars+=n;centers[f]=n==4?q[5]:-1;
      if(n==4){
        ++p.centers;
        if(f>=3&&centers[f-3]==(q[5]+3)%6)++p.opp;
        if(q[5]==primary)base=f;
      }
    }
    for(auto [a,b,c,d]:edges)if(s[a]==s[b] && s[c]==s[d]){
      ++p.pairs;int i=a/16,j=c/16;
      if(i==base&&s[a]==primary)side[j]=s[c],++p.lanes;
      if(j==base&&s[c]==primary)side[i]=s[a],++p.lanes;
      p.aligned+=s[a]==centers[i]&&s[c]==centers[j];
    }
    if(base>=0&&centers[(base+3)%6]==(primary+3)%6){
      int ready=0;
      for(int k=0;k<3;k++)if(norm[16*base][k]!=0)p.axis=k;
      for(auto& scheme:schemes)if(scheme[base]==primary){
        int match=0,corr=0;
        for(int i=0;i<6;i++){
          match+=side[i]==scheme[i];
          corr+=scheme[i]==centers[i];
        }
        ready=max(ready,corr);
        p.cross=max(p.cross,match);
      }
      p.coherent=ready;
      if(p.centers==6&&ready==6){
        p.formed=1;
        p.ready=1;
        int primaryMatch=0;
        for(int k=0;k<6;k++)primaryMatch+=side[k]==centers[k];
        p.cross=primaryMatch;
        if(p.pairs==12){
          for(auto &slot:sub[base]){
            int ok=1;
            for(int k:slot)if(s[k]!=centers[k/16]){ok=0;break;}
            p.slots+=ok;
          }
        }
      }else if(p.opp && p.bars>=16){
        p.ready=phase.count(key(s))>0;
      }
    }
    bool reduced=p.formed && p.pairs==12;
    // Coherent centres one inner turn from restoration are common while
    // the opposing pair of centres and three cross pieces are already fixed.
    float bars=.14f*p.bars +.05f*p.centers+ .2f*p.coherent;
    float structure=bars+.65f*(p.opp>0)+.28f*p.pairs+.55f*p.ready+.5f*p.formed;
    float cross=max(0,p.cross)+.7f*(p.cross>=3)+.45f*(p.cross==4);
    p.value=structural*(structure+1.1f*reduced)+crossWeight*cross+slotWeight*p.slots;
    p.bias=weight*(structural*(.27f*structure+reduced)+crossWeight*(cross+.3f*p.lanes)+slotWeight*.5f*p.slots);
    return p;
  }
  float transition(const Profile &a,const Profile &b,int k){
    auto& turn=moves[k];
    float boost=gain*(b.value-a.value)+b.bias;
    if(k){
      if((a.pairs==12&&a.formed)&&(!b.formed||b.pairs!=12))boost-=broad;
      if(a.ready&&!b.ready)boost-=broad;
      if(a.cross>=3&&b.cross<2)boost-=.75f*broad;
      if(turn.width==3)boost-=.6f;
      if(a.axis>=0 && !a.ready && a.lanes>=2 && a.pairs<=5){
        if(a.lanes>=3 && b.lanes<3){
          float q=a.centers>=3 ? 1.f : .35f;
          boost-=slip*q;
        }
        if(b.axis<0)boost-=fall;
        if(a.lanes==3 && b.lanes>3)boost-=undo;
      }
    }
    return boost;
  }
} plan;
}
