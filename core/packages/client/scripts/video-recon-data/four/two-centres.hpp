#pragma once

// Distances to a solid centre for the C(24,4) possible placements of one
// colour. No predecessor, move sequence or solution is stored. Built only
// after a stable first centre has been observed in the image search.
namespace opening {
struct CentreDistances {
  static constexpr int count = 10626;
  array<array<unsigned char, count>, 6> distance{};
  int choose[25][5]{};
  int slots[24]{};
  int fixed = -1;

  int rank(unsigned mask) const {
    int n = 1, value = 0;
    while (mask) {
      int bit = __builtin_ctz(mask);
      value += choose[bit][n++];
      mask &= mask - 1;
    }
    return value;
  }

  void init(int colour) {
    require(colour >= 0 && colour < 6, "Invalid centre colour");
    fixed = colour;
    for (int a = 0; a <= 24; a++) {
      choose[a][0] = 1;
      for (int b = 1; b <= 4; b++)
        choose[a][b] = a ? choose[a - 1][b - 1] + choose[a - 1][b] : 0;
    }
    require(choose[24][4] == count, "Invalid four-centre state count");
    int index[96];
    fill_n(index, 96, -1);
    constexpr int cr[] = {5, 6, 10, 9};
    for (int j = 0; j < 24; j++) {
      slots[j] = 16 * (j / 4) + cr[j % 4];
      index[slots[j]] = j;
    }
    // Every turn has its inverse in the geometry supplied to the tracker.
    vector<array<unsigned short, 81>> edges(count);
    for (unsigned mask = 15; mask < (1u << 24);) {
      int id = rank(mask);
      require(id >= 0 && id < count, "Bad four-centre rank");
      for (int j = 1; j <= 81; j++) {
        unsigned target = 0;
        for (auto bits = mask; bits; bits &= bits - 1) {
          int k = __builtin_ctz(bits), pos = index[moves[j].to[slots[k]]];
          require(pos >= 0 && pos < 24, "Move does not preserve centres");
          target |= 1u << pos;
        }
        edges[id][j - 1] = rank(target);
      }
      unsigned low = mask & -mask, sum = mask + low;
      mask = (((sum ^ mask) >> 2) / low) | sum;
    }
    for (int f = 0; f < 6; f++) {
      auto &dist = distance[f];
      dist.fill(255);
      int goal = rank(15u << (f * 4));
      vector<int> queue{goal};
      dist[goal] = 0;
      for (size_t i = 0; i < queue.size(); i++) {
        for (int step : edges[queue[i]]) {
          if (dist[step] != 255) continue;
          dist[step] = dist[queue[i]] + 1;
          queue.push_back(step);
        }
      }
      require((int)queue.size() == count && dist[goal] == 0, "Incomplete centre projection");
      for (int i : queue)
        for (int j : edges[i])
          require(abs(int(dist[i]) - int(dist[j])) <= 1, "Invalid centre distance gradient");
    }
  }

  // Keep the first centre intact or as two bars. Reward legal placements
  // of its opposite while still scoring the other visible centre colours.
  pair<float, float> score(const State &s, float base) const {
    unsigned masks[6]{};
    int second = (fixed + 3) % 6;
    int full = -1, bars = 0, pairs = 0;
    int singles[6]{}, runs[6]{};
    for (int f = 0; f < 6; f++) {
      int num = 0;
      for (int z = 0; z < 4; z++) {
        int i = 4 * f + z, a = s[slots[i]], b = s[slots[4 * f + (z + 1) % 4]];
        masks[a] |= 1u << i;
        if (a == fixed) {
          num++;
          bars += b == fixed;
        } else if (a == second) {
          singles[f]++;
          runs[f] += b == second;
          pairs += b == second;
        }
      }
      if (num == 4) full = f;
    }
    if (full < 0 && bars != 2) return {0, 1000};
    int pos[6];
    for (int i = 0; i < 6; i++) {
      require(__builtin_popcount(masks[i]) == 4, "Expected four centres per colour");
      pos[i] = rank(masks[i]);
    }
    float best = 1e4;
    for (int colour = 0; colour < 3; colour++) {
      for (int f = 0; f < 6; f++) {
        int a = distance[f][pos[colour]], b = distance[(f + 3) % 6][pos[colour + 3]];
        best = min(best, .45f * max(a, b) + .95f * min(a, b) + .35f * (a + b));
      }
    }
    float progress = -100.f;
    for (int f = 0; f < 6; f++) {
      if (full >= 0 && f != full) continue;
      int target = (f + 3) % 6;
      int a = distance[f][pos[fixed]], b = distance[target][pos[second]];
      if (a > 2) continue;
      float step = .27f * singles[target] + .35f * runs[target] +
                   .42f * pairs - .94f * b - .74f * a;
      progress = max(progress, step);
    }
    if (progress < -90) return {0, 1000};
    return {base + .15f * (8 - best) + 1.4f * progress, full < 0 ? .11f : 0.f};
  }
};
static CentreDistances centres;
} // namespace opening
