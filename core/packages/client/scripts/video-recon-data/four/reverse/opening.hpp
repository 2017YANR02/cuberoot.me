#pragma once
namespace opening {
  bool active=false;
  float dynamicScale=0,wide=.8f,inner=1.6f,orientation=1.58f;

  float width=1;
  bool conservative=false;
  int rest=0;
  // A stationary item on the mat can move laterally when it is picked up.
  // Turn hypotheses on this interval are checked against a common state.
  int estimateRest(const Movie&m) {
    const auto &first=m.frames.front();
    int n=0;
    for(auto &f:m.frames){
      if(first.dy-f.dy>.20f*first.dz || abs(first.dx-f.dx)>.53f*first.dz)break;
      n++;
    }
    return n<6?0:n-1;
  }
  bool begins(const Beam&b){
    int pass=0,count=0;
    for(auto&t:b.nodes){
      auto h=reversePlan::plan.assess(t.s);
      pass+=h.axis>=0 && h.pairs<=3 && h.lanes<=1;
      if(++count>=10)break;
    }
    return count>=6 && 4*pass>3*count;
  }
}
