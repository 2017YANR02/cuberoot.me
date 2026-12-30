#pragma once
#include "projection.hpp"

// A turn can stall between 0 and 90 degrees, then return. Rigid states
// alone miss that movement. This pass evaluates only short hold intervals
// proposed by the optical tracks. The rest of the cube keeps a common pose.
namespace intermediate {
inline Pose rotated(Pose q, int axis, float angle) {
  const int y = (axis + 1) % 3, z = (axis + 2) % 3;
  const float co = cosf(angle), si = sinf(angle);
  for (V *v : {&q.r, &q.u, &q.t}) {
    const float a = (*v)[y], b = (*v)[z];
    (*v)[y] = co * a - si * b;
    (*v)[z] = si * a + co * b;
  }
  return q;
}

inline float agreement(const Field &field, const Pose &pose, const State &s, const Move &face,
                       int step, float &mass, float &fit) {
  float sum = 0;
  mass = 0;
  for (int k = 0; k < (step ? 2 : 1); ++k) {
    Read v;
    const auto q = k ? rotated(pose, face.axis, step * face.q * float(M_PI / 12)) : pose;
    v.sample(field, q, .32f);
    for (int j = 0; j < v.len; ++j) {
      const auto &o = v.obs[j];
      const int i = o.slot;
      if (step && (layer[i][face.axis] == face.lo) != (k == 1)) continue;
      mass += o.mass;
      sum += o.gain[s[i]];
    }
  }
  fit = field.loss + sum / max(1.f, mass);
  return sum;
}

inline void run(Movie &movie, const string &input, const string &dest) {
  Field field;
  field.side = movie.side;
  field.loss = .33f;
  field.expo = .08f;
  ifstream in(input);
  ofstream out(dest);
  require(in && out, "Cannot open angular probes");
  for (auto &f : movie.frames) warmHighlights(f);
  int group, frame;
  string text;
  Pose ref;
  while (in >> group) {
    require(bool(in >> frame >> text >> ref), "Malformed angular probe");
    require(text.size() == 96 && text.find_first_not_of("012345") == string::npos,
            "Invalid angular probe state");
    require(group >= 0 && frame >= 0 && size_t(frame) < movie.frames.size() && ref.s > 0,
            "Invalid angular probe frame");
    field.build(movie.frames[frame]);
    const auto base = readState(text);
    out << group << " " << frame;
    for (const auto &turn : moves) {
      if (turn.id && (turn.width > 1 || turn.inner || turn.name.size() != 1)) continue;
      // Include a small overshoot on both sides of an outer quarter turn.
      for (int k = turn.id ? -7 : 0; k <= (turn.id ? 7 : 0); k++) {
        if (turn.id && k == 0) continue;
        float mass = 0, fit = 0;
        auto match = [&](const Pose &p) {
          return agreement(field, p, base, turn, k, mass, fit) - 1.5f * p.distance(ref);
        };
        Pose trial = ref;
        optimize(trial, match, {.15f, .09f, .055f, .027f, .016f});
        const float value = match(trial);
        out << " " << turn.name << ":" << k * 15 << ":" << value << ":" << mass << ":" << fit;
      }
    }
    out << '\n';
  }
  require(in.eof() && out, "Incomplete angular scan");
}
}
