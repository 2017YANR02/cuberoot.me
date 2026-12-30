#pragma once
#include "lattice.hpp"
// Compare alternative algorithms with the exact same 96 final sticker colours.
// A single best camera at each branch can lose a high-speed half turn. Recover
// it using a separate, sequence-conditioned Viterbi alignment before accepting.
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
  float angle = 2.5f;
  Field field;
  Refinement(const Movie &movie, const vector<Track> &path, int start, int count)
      : m(movie), winner(path), anchor(start), length(count) {
    field.loss = .24f;
    field.expo = 1.25f;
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
          if (!a && k > 0 && k < n)
            cost = base.age >= 5 ? 1.35f : base.age >= 3 ? .54f : 0;
          if (a && k > 1) {
            bool half = moves[seq[k - 1]].half;
            bool parallel = moves[seq[k - 1]].axis == moves[seq[k - 2]].axis;
            float duration = half && !parallel ? 2.5f : 1.8f;
            cost = min(3.0f, .58f * sq(base.age - duration));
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
        auto top = min(size_t(16), seeds.size());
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
          if (accepted.size() >= 4)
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
  Path best() {
    Path winnerPath;
    vector<pair<State, int>> goals;
    for (auto &a : moves)
      if (!a.id || (!a.inner && a.width == 1))
        goals.push_back({a.undo(winner[length].s), a.id});
    for (auto &word : lattice.words) {
      if (int(word.size()) > length)
        continue;
      State state = winner[0].s;
      for (int k : word)
        state = moves[k](state);
      auto g = find_if(goals.begin(), goals.end(), [&](auto &t) { return t.first == state; });
      if (g == goals.end())
        continue;
      auto s = word;
      if (g->second)
        s.push_back(g->second);
      Path r = align(s);
      cerr << "fit " << r.score << " ";
      for (int k : s)
        cerr << moves[k].name << ' ';
      cerr << '\n';
      if (r.score > winnerPath.score)
        winnerPath = std::move(r);
    }
    return winnerPath;
  }
};
