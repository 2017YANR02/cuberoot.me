#pragma once
// Colour-neutral Yau prior for the existing image beam. A hypothesis always
// advances via moves[] on a real 96-sticker state. No sticker is rewritten.
// This profile is optional. A solver can use a different reduction method.
namespace yau {
struct Dedge {
  int a, b, c, d;
};
struct Plan {
  bool enabled = false,guided = false;
  float positionWeight=42,cap=7,margin=.11,scale=0,pace=3;
  void load(){
    if(getenv("WEIGHT"))positionWeight=stof(getenv("WEIGHT"));
    if(getenv("CAP"))cap=stof(getenv("CAP"));
    if(getenv("MARGIN"))margin=stof(getenv("MARGIN"));
    if(getenv("SCALE"))scale=stof(getenv("SCALE"));
    if(getenv("PACE"))pace=stof(getenv("PACE"));
    if(getenv("MISMATCH"))wrong=stof(getenv("MISMATCH"));
    if(getenv("HIDDEN"))hidden=stof(getenv("HIDDEN"));
    guided=locked()||positionWeight>0.f;
  }
  float wrong=0.f,hidden=0.f;
  int primary = -1, minimum = 0;
  float gain = 0, persistence = 0, crossGain = 0;
  array<Dedge, 12> edges;
  array<array<int, 6>, 24> schemes;

  bool locked() const { return primary >= 0; }
  void prepare(Movie &movie, char **argv) {
    enabled = true;
    gain = stof(argv[15]);
    persistence = stof(argv[16]);
    crossGain = stof(argv[17]);
    primary = stoi(argv[19]);
    minimum = stoi(argv[20]);
    require(primary >= -1 && primary < 6 && minimum >= 0 && minimum <= 4,
            "Invalid cross target");
    load();
    if (guided) {
      ifstream guide(argv[21]);
      for (auto &f : movie.frames) {
        guide >> f.dx >> f.dy >> f.dz;
        require(bool(guide) && isfinite(f.dx) && isfinite(f.dy) && isfinite(f.dz),
                "Invalid tracking coordinates");
      }
    }
    int edge = 0;
    for (int f = 0; f < 6; f++) {
      for (int g = f + 1; g < 6; g++) {
        if (g == f + 3) continue;
        array<int, 4> ids{};
        int n = 0;
        for (int i = 0; i < 96; i++) {
          if (i / 16 != f && i / 16 != g) continue;
          int outer = 0;
          for (int k = 0; k < 3; k++) outer += layer[i][k] == 0 || layer[i][k] == 3;
          if (outer == 2 && dot(norm[f * 16], c[i]) > 1.f && dot(norm[g * 16], c[i]) > 1.f)
            ids.at(n++) = i;
        }
        require(n == 4, "Invalid 4x4 wing geometry");
        edges.at(edge++) = {ids[0], ids[1], ids[2], ids[3]};
      }
    }
    require(edge == 12, "Incomplete 4x4 wing geometry");
    for (int i = 0; i < 24; i++) {
      auto s = rotations[i](solved);
      for (int f = 0; f < 6; f++) schemes[i][f] = s[16 * f];
    }
  }

  // Opening mode rewards adjacent centre bars and opposite centres. The
  // primary colour is selected from observed, aligned edge pairs later.
  struct Value {
    float progress, penalty;
  };
  Value assess(const State &s) const {
    int mc[6] = {-1, -1, -1, -1, -1, -1};
    int bars = 0, centers = 0, opposite = 0, base = -1;
    for (int f = 0; f < 6; f++) {
      const auto q = s.data() + f * 16;
      int same = (q[5] == q[6]) + (q[9] == q[10]) + (q[5] == q[9]) + (q[6] == q[10]);
      bars += same;
      if (same != 4) continue;
      centers++;
      mc[f] = q[5];
      if (f >= 3 && mc[f - 3] == (mc[f] + 3) % 6) opposite++;
      if (mc[f] == primary) base = f;
    }
    if (locked() && (base < 0 || mc[(base + 3) % 6] != (primary + 3) % 6))
      return {0, 1000.f};
    int pairs = 0, matching = 0, lanes[6]{}, wings[6]{}, faces[6]{};
    for (auto [a, b, c, d] : edges) {
      int f = a / 16, g = c / 16;
      wings[f] += (mc[f] == s[a]) + (mc[f] == s[b]);
      wings[g] += (mc[g] == s[c]) + (mc[g] == s[d]);
      if (s[a] != s[b] || s[c] != s[d]) continue;
      pairs++;
      lanes[f] += mc[f] == s[a];
      lanes[g] += mc[g] == s[c];
      matching += mc[f] == s[a] && mc[g] == s[c];
      if (f == base && s[a] == primary) faces[g] = s[c] + 1;
      if (g == base && s[c] == primary) faces[f] = s[a] + 1;
    }
    int coherent = 0, aligned = 0, compatible = 0;
    if (centers <= 2 && !locked()) {
      coherent = centers;
    } else {
      for (const auto &colors : schemes) {
        if (locked() && colors[base] != primary) continue;
        int hit = 0, match = 0;
        for (int f = 0; f < 6; f++) {
          hit += colors[f] == mc[f];
          match += colors[f] + 1 == faces[f];
        }
        coherent = max(coherent, hit);
        aligned = max(aligned, match);
        if (match >= minimum) compatible = max(compatible, hit);
      }
    }
    if (locked()) {
      // A temporary disruption is common while inserting the next edge.
      // Reward a shared colour scheme for the cross and completed centres.
      float score = .34f * (bars - 8) + 1.2f * (coherent - 2) +
                    .12f * (wings[base] - 2 * aligned) + .82f * pairs +
                    crossGain * (aligned - minimum) + .65f * max(0, compatible - 2) +
                    .7f * max(0, coherent - 3) + 1.f * (coherent == 6);
      score-=wrong*(lanes[base]-aligned);
      return {score, max(0, minimum - aligned) * (minimum == 4 ? .1f : .25f)};
    }
    int cross = 0;
    float partial = 0;
    if (opposite) {
      for (int f = 0; f < 6; f++) {
        if (mc[f] < 0 || mc[(f + 3) % 6] != (mc[f] + 3) % 6) continue;
        cross = max(cross, lanes[f]);
        partial = max(partial, lanes[f] + .14f * (wings[f] - lanes[f] * 2));
      }
    }
    float result = .27f * bars + 1.13f * coherent + 1.35f * (opposite > 0) +
                   1.82f * partial + min(1.f, .09f + .075f * coherent) * pairs +
                   .76f * max(0, coherent - 2) + .90f * max(0, pairs - 3) + .37f * matching;
    if (opposite) {
      result += crossGain * cross;
      if (cross >= 3) result += crossGain;
      if (coherent >= 3) result += .55f * crossGain * (coherent - 2);
    }
    return {result, 0};
  }
};
static Plan plan;
} // namespace yau
