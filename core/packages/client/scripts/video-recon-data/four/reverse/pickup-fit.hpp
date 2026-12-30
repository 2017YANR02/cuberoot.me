#pragma once
// Re-estimate the pose and the exposure of each proposed pickup turn by
// Viterbi alignment. The last state must be the candidate read on the mat.
namespace pickup {
struct Refinement {
  using Sequence = vector<int>;
  struct Point {
    Pose pose;
    int prev = 0, age = 1, action = 0;
    float score = -1e12f, value = 0, fit = 0, mass = 0;
  };
  struct Path {
    Sequence seq;
    vector<Point> track;
    float score = -1e12f;
  };
  const Movie &m;
  const vector<Track> &winner;
  int anchor, length;
  float angle = 2.f;
  int hold=0;
  Field field;
  Refinement(const Movie &movie, const vector<Track> &path, int start, int count)
      : m(movie), winner(path), anchor(start), length(count) {
    field.loss = .24f;
    field.expo = .48f;
    field.side = m.side * .98f;
  }
  float evidence(const Read &obs, const State &s, int orientation = -1) {
    const byte_t *from = orientation < 0 ? nullptr : rotations[orientation].to.data();
    float sum = 0;
    for (int z = 0; z < obs.len; z++) {
      auto &o = obs.obs[z];
      int index = from ? from[o.slot] : o.slot;
      sum += o.gain[s[index]];
    }
    return sum;
  }
  Path align(const Sequence &seq) {
    Path result;
    result.seq = seq;
    int n = seq.size();
    if (n > length)
      return result;
    vector<State> states{winner[0].s};
    for (int k : seq)
      states.push_back(moves[k](states.back()));
    vector<vector<Point>> hist(length + 1, vector<Point>(n + 1));
    auto &root = hist[0][0];
    root.score = 0;
    root.pose = winner[0].p;
    root.fit = 1;
    root.age = 6;
    for (int i = 1; i <= length; i++) {
      auto &prev = hist[i - 1], &next = hist[i];
      auto &frame = m.frames[anchor - i], &last = m.frames[anchor - i + 1];
      field.build(frame);
      vector<Sight> views;
      auto add = [&](Pose p) {
        if (p.s < field.side * .23f || p.s > field.side * .46f)
          return;
        for (auto &v : views)
          if (v.pose.distance(p) < .003f)
            return;
        auto &s = views.emplace_back();
        s.read.sample(field, p);
        s.pose = p;
      };
      add(winner[i].p);
      for(float y : {.0f,.11f}){
        Pose neutral={frame.dx,frame.dy+y*field.side, field.side*.32f,.028f,{1,0,0},{0,1,0},{0,0,1}};
        for(float h:{-.62f,-.25f,.15f,.51f})
          for(float t:{-.65f,-.32f,-.12f,.19f,.51f})
            for(float b:{-.3f,.0f,.3f})add(neutral.step(4,h).step(3,t).step(5,b));
      }
      for (auto &p : frame.views)
        add(p);
      for (auto &p : prev)
        if (p.score > -1e9f) {
          add(p.pose);
          Pose q = p.pose;
          q.x += frame.dx - last.dx;
          q.y += frame.dy - last.dy;
          add(q);
        }
      for (int k = max(0, n - length + i); k <= min(n, i); k++) {
        if(anchor-i<hold && k<n)continue;
        auto &dst = next[k];
        auto &state = states[k];
        vector<Adjust> seeds;
        Prior prior[2];
        float transition[2] = {-1e12f, -1e12f};
        for (int a = 0; a <= min(1, k); a++) {
          auto &base = prev[k - a];
          if (base.score <= -1e9f)
            continue;
          auto before = i > 1 ? hist[i - 2][base.prev].pose : base.pose;
          prior[a] = {base.pose, before, field.side, frame.dx, frame.dy, angle, 18.f};
          float cost = 0;
          if (!a && k > 0 && k < n && base.age>14) cost=1.35f;
          if (a && k > 1) {
            bool half = moves[seq[k - 1]].half;
            bool parallel = moves[seq[k - 1]].axis == moves[seq[k - 2]].axis;
            float duration = half && !parallel ? 5.f : 4.f;
            cost = min(12.f,1.25f*sq(max(0.f,duration-base.age)));
          }
          transition[a] = base.score - cost;
        }
        if (max(transition[0], transition[1]) < -1e9f)
          continue;
        auto priorValue = [&](const Pose &p) {
          float value = -1e12f;
          int a = 0;
          for (int b = 0; b < 2; b++)
            if (transition[b] > -1e9f) {
              float score = transition[b] - prior[b].penalty(p);
              if (score > value)
                value = score, a = b;
            }
          return make_pair(value, a);
        };
        for (auto &v : views)
          for (int r = 0; r < 24; r++) {
            Pose p = variants[r].mul(v.pose);
            float score = evidence(v.read, state, r) + priorValue(p).first;
            seeds.push_back({k, score, p});
          }
        auto top = min(size_t(28), seeds.size());
        partial_sort(seeds.begin(), seeds.begin() + top, seeds.end(),
                     [](auto &a, auto &b) { return a.score > b.score; });
        vector<Pose> accepted;
        for (size_t j = 0; j < top; j++) {
          Pose p = seeds[j].pose;
          if (any_of(accepted.begin(), accepted.end(),
                     [&](const Pose &q) { return p.distance(q) < .036f; }))
            continue;
          accepted.push_back(p);
          auto objective = [&](const Pose &candidate) {
            Read r;
            r.sample(field, candidate);
            return evidence(r, state) + priorValue(candidate).first;
          };
          float score = optimize(p, objective, {.21f, .13f, .07f, .04f, .024f});
          if (score > dst.score) {
            int a = priorValue(p).second;
            Read read;
            read.sample(field, p);
            float emission = evidence(read, state);
            dst = {p,
                   k - a,
                   a ? 1 : prev[k].age + 1,
                   a ? seq[k - 1] : 0,
                   score,
                   emission,
                   field.loss + emission / max(.001f, read.mass),
                   read.mass};
          }
          if (accepted.size() >= 7)
            break;
        }
      }
    }
    result.score = hist[length][n].score;
    if (result.score < -1e9f)
      return result;
    result.track.resize(length + 1);
    for (int i = length, k = n; i >= 0; i--) {
      result.track[i] = hist[i][k];
      k = result.track[i].prev;
    }
    return result;
  }
};
struct Line { Track t; int i; float time; string original; };
vector<Line> readFile(string file){
  ifstream in(file);string row;
  vector<Line> result;
  while(getline(in,row)){
    Line q;string m,paint;int rank;
    auto&t=q.t;istringstream parser(row);
    require(bool(parser>>q.i>>q.time>>m>>t.fit>>t.mass>>t.value>>t.score>>t.count>>rank>>t.p>>paint),"Invalid row");
    auto it=find_if(moves.begin(),moves.end(),[&](auto&x){return x.name==m;});
    require(it!=moves.end(),"Invalid candidate move");
    t.s=readState(paint);t.action=it->id;
    q.original=row;
    result.push_back(q);
  }
  reverse(result.begin(),result.end());
  for(int i=0;i<int(result.size());i++)require(i==result[i].i,"Missing frame");
  return result;
}
int fit(int argc,char**argv){
  // geometry, field, guide, candidates, directory, hold
  require(argc==8,"Invalid arguments");geometry(argv[2]);
  profile=Profile::Motion;Movie m;m.read(argv[3]);
  int hold=stoi(argv[7]);
  require(hold>=1&&hold<(int)m.frames.size(),"Invalid pickup interval");
  ifstream guide(argv[4]);
  vector<float> sizes;
  for(auto&f:m.frames){
    require(bool(guide>>f.dx>>f.dy>>f.dz),"Missing guide");
    sizes.push_back(f.dz);
  }
  sort(sizes.begin(),sizes.end());m.side=.67f*sizes[sizes.size()/2];
  ifstream in(argv[5]);string dir=argv[6];
  int maximum=-1;
  int idx,origin;string route,initial;
  while(in>>idx>>quoted(route)>>origin>>initial){
    int n;require(bool(in>>n)&&n>=0&&n<=5,"Bad candidate length");vector<int> seq;
    for(int j=0;j<n;j++){
      string name;in>>name;
      auto it=find_if(moves.begin(),moves.end(),[&](auto&x){return x.name==name;});
      require(it!=moves.end(),"Unknown candidate");seq.push_back(it->id);
    }
    auto raw=readFile(route);
    require(origin>=0&&origin<int(raw.size())&&int(raw.size())<=int(m.frames.size()),"Bad candidate interval");
    int i=origin;
    while(i+1<int(raw.size())&&raw[i].t.action==0)i++;
    if(i<hold+n-1)continue;
    for(int j=maximum+1;j<=i;j++){warmHighlights(m.frames[j]);suppressBackground(m.frames[j],m.side);}
    maximum=max(i,maximum);
    vector<Track> reference;
    for(int j=i;j>=0;j--)reference.push_back(raw[j].t);
    Refinement search(m,reference,i,i);
    search.hold=hold;
    auto path=search.align(seq);
    if(path.track.empty())continue;
    auto state=raw[i].t.s;
    float total=0,early=0,visible=0;
    int count=raw[i].t.count;
    ofstream out(dir+"/option"+to_string(idx)+".dat");
    out<<setprecision(8);
    float weighted=0,weight=0;
    for(int j=raw.size()-1;j>i;j--){
      out<<raw[j].original<<'\n';
      if(j<hold+55)weighted+=raw[j].t.fit,weight++;
    }
    out<<raw[i].original<<'\n';
    for(int j=1;j<=i;j++){
      auto&q=path.track[j];int k=i-j;
      if(q.action)count++;
      state=moves[q.action](state);
      total+=q.fit;
      if(k<hold)early+=q.fit;
      float w=k<hold?max(1.f,24.f/hold):1.f;
      weighted+=w*q.fit;weight+=w;
      visible+=q.mass;
      out<<k<<' '<<m.frames[k].time<<' '<<moves[q.action].name<<' '<<q.fit<<' '<<q.mass<<' '<<q.value<<' '<<q.score+raw[i].t.score<<' '<<count<<" 0 "<<q.pose<<' '<<stateText(state)<<'\n';
    }
    require(initial==stateText(state),"Identity mismatch");
    cout<<idx<<" "<<i<<" "<<early/hold<<" "<<total/i<<" "<<visible/i<<" "<<weighted/weight<<" "<<path.score<<" "<<count<<'\n';
  }
  return 0;
}

int inspect(int argc,char**argv){
  require(argc==8,"Expected shape, frames, guide, states, scores and hold");
  geometry(argv[2]);profile=Profile::Motion;
  Movie movie;movie.read(argv[3]);
  int n=stoi(argv[7]);
  require(n>0 && n<int(movie.frames.size()),"Bad table length");
  movie.frames.resize(n);
  ifstream guide(argv[4]);
  for(auto&f:movie.frames)
    require(bool(guide>>f.dx>>f.dy>>f.dz)&&f.dz>0,"Bad opening guide");
  inspection::run(movie,argv[5],argv[6]);
  return 0;
}
}
