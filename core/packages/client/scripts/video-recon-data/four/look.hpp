#pragma once
// The only states considered here are reverse tracks from the source video.
// For each inspection picture the viewpoint is free. One rigid 4x4 state must
// explain all of them. Unreadable frames make no contribution.
namespace inspection {
struct Estimate {
  float value = -1e5;
  Pose pose{};
  float mass = 0, fit = 0;
};
inline float agreement(const Read &r, const State &s) {
  float sum = 0;
  for (int k = 0; k < r.len; k++) {
    auto &o = r.obs[k];
    sum += o.gain[s[o.slot]];
  }
  return sum;
}
// A consistent location where the observed colour repeatedly contradicts
// the predicted sticker can expose a missing track, even if its closest
// neighbour has a high frame score. Ignore borderline or occluded samples.
struct StickerVotes {
  float votes[96][6]{};
  void add(const Read &r, float weight) {
    for(int a=0;a<r.len;++a) {
      const auto &o=r.obs[a];
      int colour=max_element(o.gain,o.gain+6)-o.gain;
      if(o.mass>.2f && o.gain[colour]>.35f*o.mass)
        votes[o.slot][colour]+=o.mass*weight;
    }
  }
  int conflicts(const State &s, int frames) const {
    int bad=0;
    float limit=max(1.f,.02f*frames);
    for(int i=0;i<96;++i) {
      float other=0;
      for(int c=0;c<6;++c) {
        if(c==s[i])continue;
        bool similar=(c==1 && s[i]==4)||(c==4 && s[i]==1);
        other=max(other,votes[i][c]*(similar?.35f:1.f));
      }
      if(other-votes[i][s[i]]>limit)++bad;
    }
    return bad;
  }
};
struct Judge {
  vector<StickerVotes> stickers;
  Field field;
  vector<State> states;
  vector<Estimate> best;
  vector<float> totals;
  vector<int> counts;
  vector<int> order;
  void prepare(const string &src, float side) {
    ifstream in(src);
    string text;
    while (in >> text) {
      require(text.size() == 96 && text.find_first_not_of("012345") == string::npos,
              "Invalid inspection state");
      states.push_back(readState(text));
      require(states.size() <= 4096, "Too many inspection states");
    }
    require(!states.empty(), "No inspection candidates");
    field.loss = .36;
    field.expo = .08;
    field.side = side;
    totals.resize(states.size());
    stickers.resize(states.size());
    counts.resize(states.size());
    order.resize(states.size());
    iota(order.begin(), order.end(), 0);
  }
  void visit(const Pose &p, float r) {
    Read v;
    v.sample(field,p,r);
    if (v.mass < 5 || v.peak < 1.5f) return;
    // A logo, shirt, or timer can score well on a single-colour band.
    // A readable shuffled view needs several distinct sticker colours.
    float mass[6]{};
    for(int i=0;i<v.len;i++){
      const auto &o=v.obs[i];
      int colour=max_element(o.gain,o.gain+6)-o.gain;
      if(o.gain[colour]>.18f*o.mass)mass[colour]+=o.mass;
    }
    if(count_if(mass,mass+6,[](float x){return x>=.45f;})<4)return;
    for (int k = 0; k < 24; k++) {
      Read u=v;
      for (int i = 0; i < v.len; ++i)
        u.obs[i].slot=rotations[k].to[v.obs[i].slot];
      for (size_t j = 0; j < states.size(); j++) {
        float score=agreement(u,states[j]);
        if(score>best[j].value)
          best[j]={score,variants[k].mul(p),v.mass,field.loss+score/v.mass};
      }
    }
  }
  void rank() {
    sort(order.begin(),order.end(),[&](int x,int y){
      return best[x].value!=best[y].value ? best[x].value>best[y].value : x<y;
    });
  }
  void observe(Frame &f, ostream &trace) {
    warmHighlights(f);
    suppressBackground(f,field.side);
    field.build(f);
    best.assign(states.size(), Estimate{});
    for (auto &p:f.views) visit(p,.39f);
    float local=f.dz*.68f;
    if(local>18.f && field.side>1.42f*local) {
      for(auto p:f.views) {
        p.x=f.dx+(p.x-f.dx)*local/field.side;
        p.y=f.dy+(p.y-f.dy)*local/field.side;
        p.s=local/3.f;
        visit(p,.39f);
        p.x=f.dx;
        p.y=f.dy;
        visit(p,.37f);
      }
    }
    rank();
    if (best[order.front()].value < 1) return;
    vector<Pose> seeds;
    for(int j:order) {
      auto p=best[j].pose;
      if (best[j].value < .5f || seeds.size()>=7) break;
      if(any_of(seeds.begin(),seeds.end(),[&](const Pose &v){return p.distance(v)<.001f;})) continue;
      seeds.push_back(p);
      auto match=[&](const Pose &q){
        Read v;
        v.sample(field,q,.33f);
        return agreement(v,states[j]);
      };
      optimize(p,match,{.19f,.105f,.065f,.032f,.02f});
      visit(p,.33f);
    }
    rank();
    const auto &leader=best[order.front()];
    if(leader.fit < .63f || leader.mass < 7.f || leader.value < 2.9f) return;
    float reliability=clamp((leader.fit-.58f)*3.f,0.f,1.f);
    trace<<f.time<<" "<<order.front()<<" "<<leader.value<<" "<<leader.fit<<" "<<leader.mass<<" "<<leader.pose<<"\n";
    for(int j:order) {
      const auto &e=best[j];
      totals[j] += reliability * max(0.f,e.value - leader.value*.43f);
      if(e.fit >= .70f && e.mass>8 && e.value >= leader.value - .8f) {
        ++counts[j];
        Read v;
        v.sample(field,e.pose,.28f);
        stickers[j].add(v,reliability);
      }
    }
  }
};
void run(Movie &m, const string &input, const string &dest) {
  Judge j;
  j.prepare(input,m.side);
  ofstream trace(dest+".views"),out(dest);
  require(trace && out,"Cannot write inspection output");
  for(auto &f:m.frames)j.observe(f,trace);
  for(size_t i=0;i<j.states.size();i++) {
    int bad=j.stickers[i].conflicts(j.states[i],j.counts[i]);
    // Preserve ranking. A contradicted winner must cause abstention.
    int evidence=bad>=2 ? 0 : j.counts[i];
    out<<stateText(j.states[i])<<" "<<j.totals[i]<<" "<<evidence
       <<" "<<j.counts[i]<<" "<<bad<<"\n";
  }
  require(trace && out,"Failed writing inspection output");
}
}
