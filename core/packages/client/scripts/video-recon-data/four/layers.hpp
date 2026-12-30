#pragma once
#include "phase.hpp"

// Measure outer and adjacent inner angles separately. A wide return can
// hide a mechanical catch where one layer leads the other substantially.
namespace layerMotion {
inline float agreement(const Field &field, const Pose &pose, const State &state, const Move &face,
                       int outer, int inner, float &mass, float &fit, bool together) {
  float sum = 0;
  mass = 0;
  const int edge = face.lo, deep = edge == 3 ? 2 : 1;
  for (int part = 0; part < (together ? 2 : 3); ++part) {
    const int angle = part == 0 ? 0 : part == 1 ? outer : inner;
    const Pose q = angle ? intermediate::rotated(pose, face.axis, angle * face.q * float(M_PI / 12)) : pose;
    Read v;
    v.sample(field, q, .32f);
    for (int j = 0; j < v.len; ++j) {
      const auto &o = v.obs[j];
      const int i = o.slot, lane = layer[i][face.axis];
      const int segment = together ? (lane >= face.lo && lane <= face.hi ? 1 : 0)
                                   : (lane == edge ? 1 : lane == deep ? 2 : 0);
      if (segment != part) continue;
      mass += o.mass;
      sum += o.gain[state[i]];
    }
  }
  fit = field.loss + sum / max(1.f, mass);
  return sum;
}

inline void run(Movie &movie, const string &input, const string &output) {
  Field field;
  field.side = movie.side;
  field.loss = .33f;
  field.expo = .08f;
  ifstream in(input);
  ofstream out(output);
  require(in && out, "Missing independent layer scan");
  string text, name;
  int index;
  Pose ref;
  vector<bool> warmed(movie.frames.size());
  while (in >> index) {
    require(bool(in >> name >> text >> ref), "Invalid layer probe");
    require(index >= 0 && size_t(index) < movie.frames.size() && ref.s > 0, "Invalid layer frame");
    require(text.size() == 96 && text.find_first_not_of("012345") == string::npos, "Invalid layer state");
    const bool together = name.front() == '+';
    if (together) name.erase(0, 1);
    const auto turn = find_if(moves.begin(), moves.end(), [&](const Move &m) {return m.name == name;});
    require(turn != moves.end() && turn->id > 0 && !turn->half && (together || (turn->width == 1 && !turn->inner)),
            "Expected an outer layer");
    if (!warmed[index]) {
      warmHighlights(movie.frames[index]);
      warmed[index] = true;
    }
    field.build(movie.frames[index]);
    const auto s = readState(text);
    out << index;
    for (int outer = -7; outer <= 7; ++outer) {
      for (int inner = together ? 0 : -7; inner <= (together ? 0 : 7); ++inner) {
        float mass = 0, fit = 0;
        auto objective = [&](const Pose &p) {
          return agreement(field, p, s, *turn, outer, inner, mass, fit, together) - 1.5f * p.distance(ref);
        };
        Pose q = ref;
        optimize(q, objective, {.15f, .09f, .055f, .027f, .016f});
        const float value = objective(q);
        out << " " << outer * 15 << ":" << inner * 15 << ":" << value << ":" << mass << ":" << fit;
      }
    }
    out << '\n';
  }
  require(in.eof() && out, "Incomplete independent layer scan");
}
}
