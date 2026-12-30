// Bidirectional beam tracker for 4x4 video. Each step compares projected
// facelets under camera motion, a hold and all candidate layer turns.
// Keep the best representative of each state up to whole-cube rotation.
#include "finish.hpp"
#include "drop.hpp"
#include "look.hpp"
#include "lattice.hpp"
#include "yau.hpp"
#include "reverse.hpp"
#include "shape.hpp"
// Only used when restarting at a fully paired, monochrome-centre state.
// Keep the ordinary and reverse search priors unchanged.
struct Reduction {
  float triple = 0, repeat = 0, position = 0;
};
static Reduction reduction;
struct Settings {
  int beam = 36, limit = 160, rev = 0;
  int camera = 6, only = 0;
  float innerCost = 1.2f, wideCost = 2.8f;
  int forceOuter = 0, clock = 0;
  int narrow = 0;
  bool reorient = false, pickup = false;
  float fixed = 2.0f;
  float base = 2.35f, angle = 2.6f, rapid = 2.3f, tempo = 1.f;
};
struct Track {
  int node = -1;
  int from = -1;
  int action = 0;
  int last = 0;
  int age = 9;
  int count = 0;
  unsigned faces = 0;
  int run = 0;
  float score = 0, fit = 0, mass = 0, value = 0;
  Pose p{};
  State s{};
};
struct Beam {
  vector<Track> nodes;
  int i;
};
using History = vector<Beam>;
struct Proposal {
  int parent;
  int action;
  float score;
  float value;
  float fit;
  float mass;
  Pose pose;
};
struct Sight {
  Read read;
  Pose pose;
  float outside=0;
};
struct Adjust {
  int parent;
  float score;
  Pose pose;
};
bool higher(const auto &a, const auto &b) { return a.score > b.score; }
template <class T> void orderBy(vector<T> &items) {
  sort(items.begin(), items.end(), [](auto &a, auto &b) { return higher(a, b); });
}
static float rate=1.f;
static float latticeSlow=1;
static float disrupt=reversePlan::f("DISRUPT",2.5f);
static float earlyDrop=.015f;
static float grace=reversePlan::f("EARLYDELAY",5.f);
static float paceFactor=.64f;
#include "opening.hpp"
struct Advice {
  float penalty[82];
  void build(const Track &t, const Settings &set) {
    auto &last = moves[t.last];
    // A last-layer candidate first competes on visible moves, grip and
    // cadence. Once a complete algorithm is observed the search is free.
    if (lattice.active(t.node)) {
      fill_n(penalty, 82, 1000.f);
      float waiting=t.age/rate;
      penalty[0] = lattice.interval(t.node) ? .075f : t.count == 0 ? min(3.f,earlyDrop*max(0.f,set.clock/rate-grace))
                   : latticeSlow * (waiting >= 7 ? 5.f
                   : waiting >= 5 ? 2.7f
                   : waiting >= 3 ? 1.2f
                   : waiting >= 2 ? .38f
                                : 0.f)/rate;
      for (auto [k, child] : lattice.nodes[t.node].next) {
        auto &a = moves[k];
        penalty[k] = set.base +
                     (waiting < 1   ? set.rapid
                      : waiting < 2 ? .15f
                                   : 0.f) +
                     (a.half ? .42f : 0.f);
        if (waiting < 1 && a.axis != last.axis)
          penalty[k] += a.half && last.half ? 3.5f : a.half || last.half ? .72f : 0.f;
        if (a.axis == last.axis && a.lo == last.lo && a.hi == last.hi)
          penalty[k] += 3.f;
      }
      return;
    }
    float speed = t.age < rate ? set.rapid : t.age < 2*rate ? .32f : 0;
    // On a reduced 4x4, every centre is monochrome and the two wings of
    // every edge show the same colour. Penalise breaking that structure
    // until the observations suggest an earlier stage of the solve.
    bool paired = true;
    if (motion())
      for (int i = 0; i < 96; i += 16)
        if (t.s[i + 1] != t.s[i + 2] || t.s[i + 4] != t.s[i + 8] || t.s[i + 7] != t.s[i + 11] ||
            t.s[i + 13] != t.s[i + 14])
          paired = false;
    bool reduced = true;
    if (motion())
      for (int i = 0; i < 96; i += 16)
        if (t.s[i + 5] != t.s[i + 6] || t.s[i + 5] != t.s[i + 9] || t.s[i + 5] != t.s[i + 10])
          reduced = false;
    bool yauMiddle=false;
    int safeAxis=-1;
    if(set.rev && lattice.up>=0) {
      auto phase=reversePlan::plan.assess(t.s);
      if(phase.axis>=0 && !phase.ready && phase.lanes>=2 && phase.pairs<=5) {
        safeAxis=phase.axis;
        yauMiddle=true;
      }
    }
    for (auto &a : moves) {
      if (!a.id) {
        penalty[0] = !cadence() || t.count == 0 ? 0.f
                                                : set.tempo * (t.age >= 5   ? 1.7f
                                                               : t.age >= 3 ? .84f
                                                               : t.age >= 2 ? .28f
                                                                            : .0f);
        if (motion() && t.count > 0 && set.rev && set.only < 3)
          penalty[0] = (t.age >= 5 ? 1.8f : t.age >= 3 ? .88f : t.age == 2 ? .21f : 0.f);
        continue;
      }
      int bit = 1 << (2 * a.axis + (a.lo != 0));
      if (set.forceOuter > set.clock && (a.inner || a.width == 2)) {
        penalty[a.id] = 1000;
        continue;
      }
      if (set.rev && t.count < set.narrow) {
        if (a.inner || a.width != 1) {
          penalty[a.id] = 1000;
          continue;
        }
        if (__builtin_popcount(t.faces | bit) > 2 ||
            ((t.faces & bit) == 0 && (t.faces & (3 << (a.axis * 2))))) {
          penalty[a.id] = 1000;
          continue;
        }
      }
      if (profile == Profile::FinalLayers && set.rev && t.count < min(12, set.narrow)) {
        if (a.axis == last.axis && ((a.q + last.q) % 4 == 0 || last.half || a.half)) {
          penalty[a.id] = 1000;
          continue;
        }
      }
      if ((set.only == 1 && a.width == 2) ||
          ((set.only == 1 || set.only == 2 || set.only == 6) && a.inner)) {
        penalty[a.id] = 1000;
        continue;
      }
      bool same = last.axis == a.axis;
      bool repeat = same && a.lo == last.lo && a.hi == last.hi;
      float bad =
          same
              ? repeat ? (a.id == last.inv && t.age <= 4 ? 4.0f : (t.age <= 1 ? 4.5f : 1.0f)) : .44f
              : 0;
      float complexity = a.inner        ? (a.width == 2 ? 4.f : set.innerCost)
                         : a.width == 2 ? .21f
                                        : .06f;
      if (set.rev && a.width == 2 && !a.inner)
        complexity += set.wideCost;
      penalty[a.id] =
          set.base + speed + bad + complexity + (a.half ? (cadence() ? .37f : .48f) : 0);
      if (motion()) {
        float layerCost = a.inner        ? set.innerCost + (a.width == 2 ? .15f : .6f)
                          : a.width == 2 ? set.wideCost
                          : a.width == 3 ? (set.pickup ? .28f : .58f)
                                         : 0.f;
        if (opening::active && !reduced){
          if(a.inner)layerCost+=opening::inner-1.6f;
          if(!a.inner&&a.width==2) layerCost+=opening::wide-.8f;
        }
        if (set.rev && reduced && (a.inner || a.width == 2))
          layerCost += .6f;
        if (set.only >= 3 && set.rev) {
          if (a.inner && a.width == 1)
            layerCost += 1.15f;
          bool crosses = a.inner ? a.width == 1 : a.width == 2;
          if (crosses && reduced && paired) {
            if (set.only == 3)
              layerCost += disrupt;
            if (set.only == 4 && t.count < 55)
              layerCost += 90.f;
          }
          if (yauMiddle && a.axis==safeAxis && a.width==2&&!a.inner)layerCost-=reversePlan::plan.sides;
          if (yauMiddle && a.axis!=safeAxis && crosses)layerCost+=reversePlan::plan.disrupt;
          if (a.inner && a.width == 2 && t.count > 12)
            layerCost += 1.55f;
        }
        // Picking up a puzzle and building initial bars often involve
        // opposite layers or successive quarter turns on one axis.
        float multi = same && !repeat ? (set.pickup ? .05f : .96f) : 0;
        if (repeat) {
          if (a.half || last.half || a.id == last.inv)
            multi = t.age <= 4*rate ? 7.f : 4.f;
          else
            multi = set.pickup ? (t.age <= 3 ? .15f : .4f) : (t.age <= 3 ? .45f : 1.8f);
        }
        penalty[a.id] = set.base + speed + multi + layerCost + (a.half ? .40f : 0.f);
        if (same && t.run >= (set.pickup ? 4 : 2))
          penalty[a.id] += set.pickup ? 1.4f : 3.4f;
        if (set.rev && t.count < 19 && set.only < 3) {
          if (t.faces && !(bit & t.faces)) {
            int n = __builtin_popcount(t.faces);
            if (n >= 2)
              penalty[a.id] += 1.6f;
            if (t.faces & (3 << (2 * a.axis)))
              penalty[a.id] += 1.5f;
          }
          if (t.count < 12 && same && (last.half || a.half || a.id == last.inv))
            penalty[a.id] += 3.2f;
          if (a.inner || a.width == 2)
            penalty[a.id] += 1.2f;
        }
      }
      if (a.width == 3)
        penalty[a.id] += reduction.triple;
      if (same && reduction.repeat > 0) {
        const bool pairedLayers = repeat || a.lo == last.hi + 1 || a.hi + 1 == last.lo;
        if (pairedLayers && last.half && a.half)
          penalty[a.id] += reduction.repeat * 2;
        else if (pairedLayers && a.id == last.inv)
          penalty[a.id] += reduction.repeat;
        else if (t.run >= 2)
          penalty[a.id] += reduction.repeat * .5f;
      }
      if (cadence() && set.rev) {
        if (t.count < 19)
          penalty[a.id] +=
              set.fixed * (!a.inner && a.width == 1 ? (t.faces & bit                      ? 0.f
                                                       : __builtin_popcount(t.faces) >= 2 ? 1.f
                                                                                          : .0f)
                                                    : .56f);
        if (t.count < 4 && a.inner)
          penalty[a.id] += 1.5f;
        if (t.run >= 2 && repeat)
          penalty[a.id] += 1.9f;
        if (profile == Profile::FinalLayers) {
          if (t.count < 10 && a.axis == last.axis && a.id == last.inv)
            penalty[a.id] += 7;
          if (t.count < 10 && a.axis == last.axis && ((last.half || a.half) || t.run >= 2))
            penalty[a.id] += 4;
          if (t.count > 5 && t.count < 35 && a.inner)
            penalty[a.id] += 3.f;
        }
      }
    }
  }
};
struct Prior {
  Pose old, prev;
  float side, locationX, locationY, angle, position;
  float penalty(const Pose &p) const {
    float dt = old.angle(p), ds = old.change(p);
    float dx = (p.x - old.x) / old.s, dy = (p.y - old.y) / old.s;
    float acc = sq(dx - .57f * (old.x - prev.x) / old.s) + sq(dy - .57f * (old.y - prev.y) / old.s);
    float shift = dx * dx + dy * dy;
    float dist = (sq(p.x - locationX) + sq(p.y - locationY)) / sq(side);
    float size = p.s * 3 / side;
    if (motion())
      return min(12.f, dt * angle) + min(6.f, ds * 170) + min(15.f, 135 * sq(size - 1.f)) +
             min(4.5f, acc * .73f) + min(2.5f, shift * .32f) + min(8.f, position * dist) +
             min(.88f, 150.f * sq(old.f - p.f));
    // Compensate for a white shirt or spare cube in the fixed camera.
    // Inside the tracking tolerance no extra penalty applies.
    float guide = 0;
    if (yau::plan.guided) {
      float d = max(0.f, sqrtf(dist) - yau::plan.margin);
      guide = min(yau::plan.cap, yau::plan.positionWeight * d * d);
    }
    return guide + min(3.2f + reduction.position, dt * angle) + min(6.5f, ds * 70) +
           (fluid() ? min(14.f, 100 * sq(size - 1.0f)) : min(20.f, 148 * sq(size - 1.0f))) +
           min(4.5f, acc * .57f) + min(2.3f, shift * .21f) + min(2.15f + reduction.position, (2.8f + reduction.position * 2.5f) * dist);
  }
};

// Halfway through a fast regrip, taking only the nearest of the 24
// orientations can permanently swap the upper and front faces. Let the
// image decide when either neighbouring orientation is physically plausible.
template <typename F>
inline void rotationsNear(const Pose &p, const Pose &ref, bool broaden, F apply) {
  if (!broaden) {
    apply(nearestRot(p, ref));
    return;
  }
  for (int i = 0; i < 24; i++) {
    float a = variants[i].mul(p).angle(ref);
    if (a < opening::orientation)
      apply(i);
  }
}
struct Planner {
  const Movie &m;
  Settings settings;
  Field field;
  History history;
  vector<Sight> views;
  vector<Advice> hints;
  vector<Pattern> patterns;
  vector<Prior> priors;
  Planner(const Movie &movie, Settings options) : m(movie), settings(options) {}
  void start(const Anchor &a) {
    history.clear();
    Beam row;
    row.i = a.i;
    Track first;
    if (!lattice.nodes.empty())
      first.node = 0;
    first.p = a.pose;
    first.s = a.state;
    first.fit = 1;
    row.nodes.push_back(first);
    history.push_back(row);
  }
  void insert(Pose p) {
    if (p.s < m.side * .18f || p.s > m.side * .68f)
      return;
    for (auto &v : views)
      if (sq((v.pose.x - p.x) / p.s) + sq((v.pose.y - p.y) / p.s) < .004f &&
          p.change(v.pose) < .0015f && p.angle(v.pose) < .003f)
        return;
    auto &u = views.emplace_back();
    u.pose = p; u.outside=envelope::contour.penalty(p);
    u.read.sample(field, p);
    if (u.read.mass <= 2.f)
      views.pop_back();
  }
  void propose(int i) {
    const Beam &prior = history.back();
    auto &frame = m.frames[i];
    field.build(frame);
    envelope::contour.fit(frame,m.side);
    float age = abs(i - history.front().i), scale0 = history.front().nodes[0].p.s;
    float ageFactor = clamp(1.f - max(0.f, age - 3*rate) / (settings.rev ? 8.f*rate : 17.f*rate), 0.f, 1.f);
    field.side = m.side *
                     (motion()  ? .97f
                      : fluid() ? 1.056f
                                : 1.024f) *
                     (1 - ageFactor) +
                 3.f * scale0 * ageFactor;
    auto &old = m.frames[prior.i];
    if(opening::active){
      field.side*=opening::width;
      float scale=0,dt=0;
      for(int z=max(0,i-4);z<=min((int)m.frames.size()-1,i+4);z++){
        float dx=m.frames[z].dz*.65f;
        if(dx>field.side*.71f&&dx<field.side*1.36f){scale+=dx;dt++;}
      }
      if(dt>0)field.side+=opening::dynamicScale*(scale/dt-field.side);
    }
    const int n = (int)prior.nodes.size();
    hints.resize(n);
    patterns.resize(n);
    priors.resize(n);
    views.clear();
    for (auto p : frame.views)
      insert(p);
    for (int j = 0; j < n; j++) {
      auto &t = prior.nodes[j];
      auto &p = t.p;
      const Pose &previous = t.from >= 0 ? history[history.size() - 2].nodes[t.from].p : p;
      hints[j].build(t, settings);
      if (yau::plan.locked() || yau::plan.pace>0) {
        int primaryAxis=-1;
        if(yau::plan.locked())for(int f=0;f<6;f++)if(t.s[16*f+5]==yau::plan.primary)
          for(int a=0;a<3;a++)if(norm[16*f][a]!=0)primaryAxis=a;
        for (int k = 1; k < 82; k++) {
          auto &turn=moves[k];
          if(primaryAxis>=0 && turn.axis!=primaryAxis &&
             ((turn.width==2&&!turn.inner)||(turn.width==1&&turn.inner))){
            hints[j].penalty[k]=1000.f;
            continue;
          }
          if (t.age < yau::plan.pace && t.count > 0) hints[j].penalty[k] += paceFactor * (yau::plan.pace - t.age);
          if (moves[k].width == 3) hints[j].penalty[k] += .32f;
        }
      }
      if(opening::conservative){
        for(int k=1;k<82;k++){
          if(moves[k].width==3)hints[j].penalty[k]+=.70f;
          if(moves[k].inner)hints[j].penalty[k]+=14.f;
        }
      }
      if(opening::active && i<opening::rest)
        for(int k=1;k<82;k++) hints[j].penalty[k]+=24.f;
      patterns[j].set(t.s);
      float side = field.side;
      priors[j] = {p, previous, side, frame.dx, frame.dy, settings.angle, settings.fixed};
      if (j > settings.camera * 2)
        continue;
      for (int r = 0; r < 5; r++) {
        auto q = p;
        if (r == 1) {
          q.x += .78f * (p.x - previous.x);
          q.y += .78f * (p.y - previous.y);
        }
        if (r == 2) {
          q.x = frame.dx;
          q.y = frame.dy;
        }
        if (r == 3) {
          q.x += frame.dx - old.dx;
          q.y += frame.dy - old.dy;
        }
        if (r == 4) {
          q.x += frame.sx - old.sx;
          q.y += frame.sy - old.sy;
        }
        insert(q);
      }
    }
    if (views.empty()) {
      views.emplace_back();
      views[0].pose = prior.nodes.front().p;
      views[0].read.sample(field, views[0].pose);
    }
    // Optimise a small, diverse subset of parents. Any resulting pose can
    // support another parent, including one with a different cube orientation.
    vector<Adjust> initial;
    float scores[82];
    for (int j = 0; j < min(n, settings.camera * 2); j++) {
      for (auto &sight : views) {
        rotationsNear(sight.pose, prior.nodes[j].p, settings.reorient, [&](int rot) {
          Pose pose = variants[rot].mul(sight.pose);
          auto &pat = patterns[j];
          pat.score(sight.read, scores, rot);
          float best = scores[0];
          for (int k = 1; k < 82; k++)
            best = max(best, scores[k] - .64f * hints[j].penalty[k]);
          auto value =
              best - priors[j].penalty(pose) - sight.outside + .26f * (prior.nodes[j].score - prior.nodes[0].score);
          initial.push_back({j, value, pose});
        });
      }
    }
    orderBy(initial);
    vector<Adjust> chosen;
    for (auto &guess : initial) {
      if ((int)chosen.size() >= settings.camera)
        break;
      bool similar = false;
      for (auto &old : chosen) {
        Pose same = nearest(guess.pose, old.pose);
        if (old.pose.distance(same) < .014f) {
          similar = true;
          break;
        }
      }
      if (similar)
        continue;
      chosen.push_back(guess);
      int j = guess.parent;
      Pose pose = guess.pose;
      auto objective = [&](const Pose &now) {
        Read r;
        r.sample(field, now, .37f);
        patterns[j].score(r, scores);
        float best = scores[0];
        for (int k = 1; k < 82; k++)
          best = max(best, scores[k] - .65f * hints[j].penalty[k]);
        return best - priors[j].penalty(now) - envelope::contour.penalty(now);
      };
      optimize(pose, objective, {.20f, .12f, .067f, .036f, .019f});
      insert(pose);
    }
  }
  void extend(int i) {
    const Beam &prev = history.back();
    settings.clock = abs(i - history.front().i);
    propose(i);
    vector<Proposal> candidates;
    float scores[82];
    for (int j = 0; j < (int)prev.nodes.size(); j++) {
      auto &t = prev.nodes[j];
      auto &cost = hints[j].penalty;
      array<Proposal, 82> best;
      for (auto &k : best)
        k.score = -1e15;
      for (auto &v : views) {
        rotationsNear(v.pose, t.p, settings.reorient && j < 48, [&](int rot) {
          Pose aligned = variants[rot].mul(v.pose);
          float b = priors[j].penalty(aligned)+v.outside;
          // Use the continuous penalty after a detector jump instead of dropping every pose.
          if (b > 12 && !motion() && !yau::plan.guided)
            return;
          patterns[j].score(v.read, scores, rot);
          for (int k = 0; k < 82; k++) {
            float g = scores[k] - cost[k] - b;
            if(k&&yau::plan.hidden>0&&scores[k]<scores[0]+.55f)g-=yau::plan.hidden;
            if(k && opening::conservative && scores[k]<scores[0]+1.1f)g-=1.8f;
            if (g > best[k].score)
              best[k] = {j,
                         k,
                         g,
                         scores[k],
                         v.read.mass > 0 ? field.loss + scores[k] / v.read.mass : 0,
                         v.read.mass,
                         aligned};
          }
        });
      }
      auto &plan = yau::plan;
      bool priorStructure=lattice.up>=0 && !lattice.active(t.node);
      reversePlan::Profile status;
      if(priorStructure)status=reversePlan::plan.assess(t.s);
      float before = plan.enabled ? plan.assess(t.s).progress : 0.f;
      float peak = -1e15;
      for (auto &p : best)
        peak = max(peak, p.score);
      for (auto &p : best)
        if (p.score > peak - (plan.enabled ? 6.f : 7.5f) && p.score > -500) {
          if (priorStructure) {
            auto &rev=reversePlan::plan;
            auto after=p.action?rev.assess(moves[p.action](t.s)):status;
            p.score+=t.score+rev.transition(status,after,p.action);
          } else if (plan.enabled) {
            auto [now, penalty] = plan.assess(moves[p.action](t.s));
            if (penalty > 500.f) continue;
            p.score += t.score + plan.gain * (now - before) + plan.persistence * now - penalty;
          } else {
            p.score += t.score;
          }
          candidates.push_back(p);
        }
    }
    if(candidates.empty())cerr<<"lost frame "<<i<<endl;
    require(!candidates.empty(), "Lost the puzzle during tracking");
    auto sorted = min(candidates.size(), size_t(settings.beam * 5));
    partial_sort(candidates.begin(), candidates.begin() + sorted, candidates.end(),
                 [](auto &a, auto &b) { return higher(a, b); });
    static const uint64_t goal = canon(solved);
    unordered_set<uint64_t> seen;
    Beam next;
    next.i = i;
    for (size_t ind = 0; ind < sorted; ind++) {
      auto &z = candidates[ind];
      auto &t = prev.nodes[z.parent];
      Track b;
      b.from = z.parent;
      b.p = z.pose;
      b.fit = z.fit;
      b.mass = z.mass;
      b.action = z.action;
      b.score = z.score;
      b.value = z.value;
      b.s = moves[b.action](t.s);
      auto key = canon(b.s);
      if (lattice.active(t.node)) {
        b.node = b.action ? lattice.nodes[t.node].child(b.action) : t.node;
        require(b.node >= 0, "No transition");
      }
      b.node=lattice.advance(b.node);
      if ((profile == Profile::FinalLayers || motion()) && settings.rev && key == goal &&
          (b.action || t.count))
        continue;
      if (b.node >= 0)
        key ^= uint64_t(b.node + 1) * 0x9E3779B97F4A7C15ULL;
      if (!seen.insert(key).second)
        continue;
      b.last = b.action ? b.action : t.last;
      b.age = b.action ? 1 : t.age + 1;
      b.count = t.count + (b.action > 0);
      b.faces = t.faces;
      b.run = t.run;
      if (b.action) {
        auto &a = moves[b.action];
        b.run = a.axis == moves[t.last].axis ? t.run + 1 : 1;
        if (a.width == 1 && !a.inner)
          b.faces |= 1 << (2 * a.axis + (a.lo != 0));
      }
      next.nodes.push_back(b);
      if (next.nodes.size() >= size_t(settings.beam))
        break;
    }
    require(!next.nodes.empty(), "No admissible frame transition");
    history.push_back(std::move(next));
  }
  void run(Anchor a) {
    start(a);
    int dir = settings.rev ? -1 : 1;
    for (int i = a.i + dir; i >= 0 && i < (int)m.frames.size() && abs(i - a.i) < settings.limit;
         i += dir)
      extend(i);
  }
  void branch(Anchor a,string dest) {
    require(settings.rev && settings.limit>a.i, "Opening requires an entire reverse run");
    start(a);
    int hits=0;
    for(int i=a.i-1;i>=0;i--){
      extend(i);
      hits=opening::begins(history.back())?hits+1:0;
      if(hits>=5)break;
    }
    const int checkpoint=history.size();
    const int startAt=history.back().i-1;
    auto original=settings;
    auto &plan=reversePlan::plan;
    auto originalPlan=plan;
    float hull=envelope::strength;
    float speed=paceFactor;
    int rest=opening::estimateRest(m);
    ofstream(dest+".pickup") << rest << " " << startAt << "\n";
    cerr<<"Opening detected at "<<startAt<<" hold "<<rest<<endl;
    int winner=-1;
    float winning=-1e9f;
    vector<Beam> saved;
    vector<int> modes;
    stringstream config(getenv("BRANCHES"));
    int mode;
    while(config>>mode)modes.push_back(mode);
    require(!modes.empty() && modes.size()<=9, "Invalid opening hypotheses");
    for(auto mode:modes){
      settings=original;plan=originalPlan;
      opening::active=true;opening::rest=rest;
      opening::orientation=1.58f;
      opening::inner=1.6f;opening::wide=.8f;
      opening::dynamicScale=0;
      opening::conservative=mode==8;
      opening::width=opening::conservative?.98f:1.f;
      envelope::strength=hull;paceFactor=speed;
      field.loss=.27f;field.expo=1.35f;
      if(mode){
        settings.pickup=true;
        float angle=4.5f,hold=.6f,fall=1.7f;
        switch(mode){
        case 1: break;
        case 2: angle=2.2f;opening::orientation=2.05f;opening::inner=5.f;opening::dynamicScale=.58f;break;
        case 3: angle=8.2f;opening::wide=.42f;opening::inner=4.f;hold=1.4f;fall=.4f;break;
        case 4: angle=3.2f;opening::inner=3.f;hold=1.65f;fall=.7f;opening::dynamicScale=.72f;field.loss=.43f;field.expo=.45f;envelope::strength=.68f;break;
        case 5: angle=2.7f;opening::inner=7.5f;opening::wide=.12f;hold=1.23f;opening::orientation=2.18f;fall=0;break;
        case 6: angle=5.2f;hold=1.75f;opening::wide=1.2f;opening::inner=3.8f;envelope::strength=2.6f;field.loss=.36f;field.expo=.5f;break;
        case 7: angle=4.75f;hold=1.6f;opening::wide=.6f;opening::inner=4.5f;opening::dynamicScale=.52f;field.loss=.25f;field.expo=1.7f;envelope::strength=.3f;break;
        // A deliberate pickup with wide moves can be misread as a sequence
        // of hidden single slices. Test a separate low-mobility hypothesis.
        case 8: angle=5.8f;hold=2.2f;opening::wide=.4f;opening::inner=3.f;
          opening::dynamicScale=.14f;field.loss=.25f;field.expo=.8f;
          envelope::strength=1.22f;break;
        default:require(false,"invalid mode");
        }
        settings.angle=angle;settings.base=hold;
        plan.fall=fall;
        plan.slip=1.25f;
        plan.crossWeight=.3f;
        plan.weight=.025f;
        if(opening::conservative){
          plan.crossWeight=.5f;
          settings.rapid=2.45f;
          settings.fixed=14.f;
          paceFactor=.7f;
          plan.gain=.55f;
          plan.slip=3.6f;
          plan.fall=2.f;
        }
      }
      for(int i=startAt;i>=0;i--)extend(i);
      settings.pickup=false;
      write(dest+"-b"+to_string(mode));
      int k=0;float sum=0,wt=0;
      for(int j=history.size()-1;j>=checkpoint;j--){
        auto&t=history[j].nodes[k];k=t.from;
        float w=history[j].i<=max(1,rest)?3.f:1.f;
        sum+=w*(t.fit-.04f*(t.action!=0));wt+=w;
      }
      float score=sum/max(1.f,wt);
      cerr<<"BRANCH "<<mode<<" rank "<<score<<endl;
      if(score>winning){
        winning=score;
        saved.assign(history.begin()+checkpoint,history.end());
        winner=mode;
      }
      history.resize(checkpoint);
    }
    require(winner>=0, "No opening hypothesis");
    history.insert(history.end(),saved.begin(),saved.end());
    cerr<<"WINNER "<<winner<<" score "<<winning<<endl;
    settings=original;
  }
  // A release or a table bounce can look like another turn. Backtrack
  // from a solved node near the independently detected finish, even if
  // that node has slipped just behind the highest scoring projection.
  int completed() {
    const auto goal = canon(solved);
    const int count = static_cast<int>(history.size());
    for (int j = count - 1; j >= 0 && j + 30 > count; --j) {
      const auto &row = history[j];
      for (int k = 0; k < static_cast<int>(row.nodes.size()); ++k) {
        const auto &t = row.nodes[k];
        if (t.fit <= .75f || t.mass <= 8.f || canon(t.s) != goal)
          continue;
        if (none_of(rotations.begin(), rotations.end(), [&](auto &g) { return g(solved) == t.s; }))
          continue;
        history.resize(j + 1);
        return k;
      }
    }
    return 0;
  }
  // Expose the first 64 video frames at 50 states per frame, including
  // every parent on the way back to the supplied anchor. The first 23
  // columns are identical to .dat, followed by the parent rank at frame
  // i+1, and the score relative to rank zero in this frame.
  void exportPickup(const string &dest) const {
    ofstream out(dest + ".beam");
    require(bool(out), "Cannot write pickup candidates");
    out << setprecision(8);
    vector<unsigned char> keep(settings.beam), parent(settings.beam);
    for (auto it = history.rbegin(); it != history.rend(); ++it) {
      auto &b = *it;
      fill(parent.begin(), parent.end(), 0);
      for (int k = 0; k < (int)b.nodes.size(); k++) {
        if (!(b.i < 64 && k < 50) && !keep[k])
          continue;
        auto &t = b.nodes[k];
        out << b.i << ' ' << m.frames[b.i].time << ' ' << moves[t.action].name << ' ' << t.fit
            << ' ' << t.mass << ' ' << t.value << ' ' << t.score << ' ' << t.count << ' ' << k
            << ' ' << t.p << ' ' << stateText(t.s) << ' ' << t.from << ' '
            << t.score - b.nodes[0].score << '\n';
        if (t.from >= 0)
          parent[t.from] = 1;
      }
      keep.swap(parent);
    }
    out.flush();
    require(bool(out), "Incomplete pickup candidates");
  }
  void write(string dest, int k = 0) const {
    if (settings.pickup)
      exportPickup(dest);
    ofstream out(dest + ".dat");
    require(bool(out), "Cannot write track");
    out << setprecision(8);
    vector<int> back(history.size());
    for (int i = (int)history.size() - 1; i >= 0; i--) {
      back[i] = k;
      k = history[i].nodes[k].from;
    }
    vector<Track> path;
    for (size_t i = 0; i < history.size(); i++)
      path.push_back(history[i].nodes[back[i]]);
    for (size_t i = 0; i < history.size(); i++) {
      auto &b = history[i];
      auto &t = path[i];
      if (t.node >= 0 && t.action)
        cerr << b.i << " " << moves[t.action].name << " " << t.fit << " " << t.node << " "
             << lattice.nodes[t.node].depth << " " << lattice.nodes[t.node].terminal << "\n";
      out << b.i << ' ' << m.frames[b.i].time << ' ' << moves[t.action].name << ' ' << t.fit << ' '
          << t.mass << ' ' << t.value << ' ' << t.score << ' ' << t.count << ' ' << back[i] << ' '
          << t.p << ' ' << stateText(t.s) << '\n';
    }
    require(bool(out), "Incomplete track");
    cout << dest << " " << history.size() << " frames " << path.back().count << " moves score "
         << history.back().nodes[0].score << endl;
  }
};
#include "pickup-fit.hpp"
int execute(int argc, char **argv) {
  require(argc >= 3, "Expected a mode and frame file");
  const string mode = argv[1];
  if (mode == "table") return pickup::inspect(argc,argv);
  if (mode == "align") return pickup::fit(argc,argv);
  if (mode == "inspect") {
    require(argc == 6, "Expected inspection geometry, frames, states and output");
    geometry(argv[2]);
    profile = Profile::Motion;
    Movie m;
    m.read(argv[3]);
    inspection::run(m, argv[4], argv[5]);
    return 0;
  }
  bool useList = mode == "perm" || getenv("PERM");
  if (mode == "finish" || mode == "finish-motion")
    profile = Profile::Finish;
  else if (mode == "fluid" || mode == "yau")
    profile = Profile::Fluid;
  else if (mode == "cadence")
    profile = Profile::Cadence;
  else if (mode == "final")
    profile = Profile::FinalLayers;
  else if (mode == "motion" || mode == "resume-motion" || mode == "pickup" || useList)
    profile = Profile::Motion;
  else if (mode == "restart")
    profile = Profile::Restart;
  else
    require(mode == "standard" || mode == "paired", "Unknown motion profile");
  require(argc == (mode == "yau" ? 22 : useList                       ? 20
                   : finish()                    ? 5
                   : profile == Profile::Restart ? 22
                                                 : 19),
          "Unexpected motion profile arguments");
  geometry(argv[2]);
  if(getenv("RATE"))rate=stof(getenv("RATE"));
  if(getenv("EARLY"))earlyDrop=stof(getenv("EARLY"));
  if(getenv("SLOW"))latticeSlow=stof(getenv("SLOW"));
  if(getenv("PACEFACTOR"))paceFactor=stof(getenv("PACEFACTOR"));
  if(useList){
    Anchor solvedFrame;
    solvedFrame.read(argv[18]);
    auto p=solvedFrame.pose;
    int id=-1; float peak=-5;
    for(int f=0;f<6;f++){
      auto q=norm[16*f];
      float score=dot(q,p.u)+.52f*dot(q,p.t);
      if(score>peak)id=f,peak=score;
    }
    if(!getenv("ALLSIDES")) lattice.up=id;
    if(getenv("UPCOLOR")) lattice.up=stoi(getenv("UPCOLOR"));
    cerr<<"observed up "<<lattice.up<<" confidence "<<peak<<endl;
  }
  require(rate>0 && isfinite(rate),"Invalid frame rate");
  require(lattice.up>=-1 && lattice.up<6,"Invalid top colour");
  if (useList && !getenv("MIDGAME"))
    lattice.read(getenv("PERM") ? getenv("PERM"):argv[19]);
  Movie m;
  m.read(argv[3]);
  if (useList)reversePlan::plan.setup(lattice.up);
  if (motion() || mode == "finish-motion")
    for (auto &f : m.frames)
      warmHighlights(f);
  if (finish()) {
    if(getenv("DROP")) drop::release(m,argv[4]);
    else scan(m, argv[4], mode == "finish-motion");
    return 0;
  }
  Settings settings;
  settings.pickup = mode == "pickup";
  settings.reorient = settings.pickup || mode == "resume-motion";
  settings.beam = stoi(argv[4]);
  settings.limit = stoi(argv[5]);
  settings.camera = stoi(argv[6]);
  settings.only = stoi(argv[7]);
  settings.rev = string(argv[8]) == "reverse";
  if (mode == "yau") {
    yau::plan.prepare(m, argv); if(settings.rev)yau::plan.enabled=false;
  }
  if (settings.reorient)
    require(settings.rev && (settings.only == 3 || settings.only == 6),
            "Expected a reverse centre-stage profile");
  if (useList)
    require(settings.rev && (settings.only >=0),
            "Expected a supported reverse profile");
  require(settings.beam > 0 && settings.beam <= 512 && settings.camera > 0 &&
              settings.camera <= 64 && settings.limit > 0,
          "Invalid beam settings");
  Anchor a;
  a.read(argv[18]);
    if (yau::plan.guided) {
      vector<float> spans;
      for(auto &f:m.frames)spans.push_back(f.dz);
      sort(spans.begin(),spans.end());
      auto med=spans[spans.size()/2];
      float anchor=3*a.pose.s;
      float factor=yau::plan.scale;
      if(factor>0.f) m.side=(factor*anchor+(1-factor)*med/1.5f)/1.056f;
      else if(factor<0.f)m.side*=-factor;
      cerr<<"adjust side "<<m.side<<" anchor "<<anchor<<" boxes "<<med<<endl;
    }

  require(a.i >= 0 && size_t(a.i) < m.frames.size() && a.pose.s > 0, "Missing or invalid anchor");
  if (useList && mode=="perm" && getenv("GUIDE")) {
    yau::plan.load();
    ifstream boxes(getenv("GUIDE"));vector<float> spans;
    for(auto& f:m.frames){
        require(bool(boxes>>f.dx>>f.dy>>f.dz) && isfinite(f.dx) && isfinite(f.dy) &&
                f.dz>0 && isfinite(f.dz), "Invalid motion guide");
        spans.push_back(f.dz);
    }
    sort(spans.begin(),spans.end());float z=yau::plan.scale;
    if (z>0.f)m.side=(z*3*a.pose.s+(1-z)*spans[spans.size()/2]/1.5f)/1.056f;
  }
  settings.reorient = getenv("ROT")!=nullptr;
  m.side*=envelope::scale;
  if (motion()) {
    settings.wideCost = stof(argv[15]);
    settings.innerCost = stof(argv[16]);
    settings.fixed = stof(argv[17]);
  }
  if (profile == Profile::Restart) {
    require(settings.rev, "A restart must originate at a reverse observation");
    settings.wideCost = stof(argv[19]);
    settings.innerCost = stof(argv[20]);
    settings.forceOuter = stoi(argv[21]);
  } else if (settings.rev && !settings.reorient)
    require(a.state == solved, "A reverse path must start solved");
  settings.base = stof(argv[10]);
  settings.rapid = stof(argv[11]);
  settings.angle = stof(argv[12]);
  for (int i = a.i; i >= 0 && i < (int)m.frames.size() && abs(i - a.i) < settings.limit;
       i += settings.rev ? -1 : 1)
    suppressBackground(m.frames[i], m.side);
  if (cadence()) {
    settings.tempo = stof(argv[15]);
    settings.narrow = stoi(argv[16]);
    settings.fixed = stof(argv[17]);
  }
  if (mode == "paired") {
    require(!settings.rev, "Expected a forward track after pairing");
    reduction = {stof(argv[15]), stof(argv[16]), stof(argv[17])};
  }
  Planner planner(m, settings);
  planner.field.loss = getenv("LOSS")?stof(getenv("LOSS")):fluid() ? .40f : stof(argv[13]);
  planner.field.expo = stof(argv[14]);
  if(getenv("BRANCHES"))planner.branch(a,argv[9]);else planner.run(a);
  planner.write(argv[9], mode == "paired" ? planner.completed() : 0);
  return 0;
}
int main(int argc, char **argv) {
  try {
    return execute(argc, argv);
  } catch (const exception &e) {
    cerr << e.what() << endl;
    return 1;
  }
}
