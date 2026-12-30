#pragma once
#include "projection.hpp"
// Detect a solved anchor using two or more visible faces across consecutive
// frames. A single, nearly solved-looking frame is insufficient.
struct Check {
  int i;
  float time, value, fit, mass;
  int faces;
  Pose p;
};
struct Pick {
  float value, fit, mass, peak;
  int i, faces;
  Pose pose;
};
Pick testPose(int i, Pose p, const Field &f, float side) {
  Read r;
  r.sample(f, p, .31f);
  float sum = 0, counts[6] = {}, hit[6] = {};
  for (int k = 0; k < r.len; k++) {
    auto &o = r.obs[k];
    int col = o.slot >> 4;
    counts[col] += o.mass;
    float contribution = o.gain[col] + .48f * o.mass;
    hit[col] += contribution;
    sum += contribution;
  }
  int seen = 0;
  for (int k = 0; k < 6; k++)
    if (hit[k] > 1.22f && hit[k] >= counts[k] * .75f)
      seen++;
  float s = sq(log(3 * p.s / side));
  float value = sum - .71f * r.mass - 6 * s - 1.55f * max(0, 2 - seen);
  return {value, sum / max(.05f, r.mass), r.mass, r.peak, i, seen, p};
}
void scan(const Movie &m, const string &output, bool coherent = false) {
  Field f;
  f.loss = .48f;
  vector<Pick> picks;
  auto &frames = m.frames;
  auto order = [](const Pick &a, const Pick &b) { return a.value > b.value; };
  int endFrame = (int)frames.size();
  vector<array<float,3>> boxes(frames.size());
  const bool haveGuide=getenv("GUIDE")!=nullptr;
  if(const char* file=getenv("GUIDE")) {
    ifstream in(file);
    for(auto& box:boxes) require(bool(in>>box[0]>>box[1]>>box[2]),"bad box file");
    for(int i=endFrame-3; i>max(4,endFrame-84); i--) {
      auto a=boxes[i-2],b=boxes[i+1];
      if(hypot(b[0]-a[0],b[1]-a[1])>1.7*a[2]){ endFrame=i; break; }
    }
    cerr<<"effective last frame "<<endFrame-1<<endl;
  }
  for (int i = endFrame - 1; i >= max(0,endFrame - 50); i--) {
    auto &g = frames[i];
    auto ctr=boxes[i];
    auto distance=[&](const Pose&q){
      if(!haveGuide)return 0.f;
      return hypotf(q.x-ctr[0],q.y-ctr[1])/max(ctr[2],m.side);
    };
    auto misplaced=[&](const Pose& q){return min(30.f,38.f*sq(max(0.f,distance(q)-.05f)));};
    f.build(g);
    vector<Pick> guesses;
    for (auto &p : g.views)
      for (auto &rot : variants)
        for (float factor : {1.f, 1.11f, .91f}) {
          Pose q = rot.mul(p);
          q.s *= factor;
          if(distance(q)>.41f)continue;
          auto v = testPose(i, q, f, m.side);
          v.value-=misplaced(q);
          if (v.fit > .64f && v.mass >= 4.1f)
            guesses.push_back(v);
        }
    if (guesses.empty())
      continue;
    sort(guesses.begin(), guesses.end(), order);
    vector<Pick> best;
    for (auto &x : guesses) {
      bool near = false;
      for (auto &y : best)
        if (y.pose.distance(x.pose) < .045f)
          near = true;
      if (near)
        continue;
      auto q = x.pose;
      optimize(q,
               [&](Pose u) { return testPose(i, u, f, m.side).value - .48f * u.distance(x.pose)-misplaced(u); },
               {.19f, .10f, .062f, .036f, .017f});
      if(distance(q)>.39f)continue;
      auto v=testPose(i,q,f,m.side);
      v.value-=misplaced(q);
      best.push_back(v);
      if (best.size() >= 6)
        break;
    }
    if(best.empty())continue;
    sort(best.begin(), best.end(), order);
    picks.push_back(best[0]);
  }
  sort(picks.begin(), picks.end(), order);
  // Quantize the estimates to six significant digits at the stage boundary.
  stringstream candidates;
  for (const auto &t : picks)
    candidates << t.i << " " << frames[t.i].time << " " << t.value << " " << t.fit << " " << t.mass
               << " " << t.faces << " " << t.pose << '\n';
  ofstream(output+".candidates")<<candidates.str();
  vector<Check> samples;
  Check x;
  while (candidates >> x.i >> x.time >> x.value >> x.fit >> x.mass >> x.faces >> x.p)
    samples.push_back(x);
  auto good = [](const Check &v) { return v.faces >= 2 && v.mass > 12.f && v.fit > .865f; };
  auto nearby = [](const Check &a, const Check &b) {
    return a.i != b.i && abs(a.i - b.i) <= 2 && a.p.travel(b.p) < 18 && a.p.angle(b.p) < 1.2f;
  };
  vector<Check> connected;
  for (auto &u : samples)
    if (good(u) &&
        any_of(samples.begin(), samples.end(), [&](auto &v) { return good(v) && nearby(u, v); }))
      connected.push_back(u);
  require(!connected.empty(), "No stable solved anchor");
  // The last weak match may be a static mark in the background or the
  // already released puzzle in flight. Compare it to preceding coherent
  // pairs. Preserve a short temporal preference to avoid an earlier PLL.
  auto coherence = [&](const Check &u) {
    if (!coherent)
      return 0.f;
    float score = 0;
    for (auto &v : connected) {
      if (!nearby(u, v))
        continue;
      float d = u.p.angle(v.p) + .22f * u.p.travel(v.p) + u.p.change(v.p);
      float support = max(0.f, min(u.value, v.value) - 3.2f * d - .45f * (abs(u.i - v.i) - 1));
      score = max(score, support);
    }
    return score;
  };
  int last = max_element(connected.begin(), connected.end(), [](auto &a, auto &b) {
               return a.i < b.i;
             })->i;
  if (coherent) {
    float bestPair = -1.e6f;
    int partner = last;
    for (auto &u : connected) {
      float score = .25f * u.value + coherence(u) - .10f * (last - u.i);
      if (score > bestPair) {
        bestPair = score;
        partner = u.i;
      }
    }
    last = partner;
  }
  // A neat-looking pair of faces can also appear during the last algorithm.
  // Prefer a pair in the final uninterrupted cluster of strong observations.
  int start = last;
  for (int i = last - 1; i >= last - 12; i--) {
    if (any_of(connected.begin(), connected.end(), [&](auto &z) { return z.i == i; }))
      start = i;
    if (start - i >= 3)
      break;
  }
  float maxScore = -1e5;
  Check top{};
  for (auto &v : connected)
    if (v.i >= start && v.i <= last) {
      const float score = v.value + coherence(v) + .05f * (last - v.i);
      if (score > maxScore) {
        maxScore = score;
        top = v;
      }
    }
  ofstream out(output);
  require(bool(out), "Cannot write solved anchor");
  out << top.i << ' ' << setprecision(8) << top.p << ' ' << stateText(solved) << '\n';
  cout << "finish " << output << " cluster " << start << '-' << last << " best " << top.i
       << " time " << top.time << " fit " << top.fit << " mass " << top.mass << " scale " << top.p.s
       << endl;
}
