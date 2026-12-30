#pragma once
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <fstream>
#include <functional>
#include <iomanip>
#include <iostream>
#include <limits>
#include <numeric>
#include <sstream>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <utility>
#include <vector>
using namespace std;
// One process reads one view and searches a single direction. These modes
// change the photometric likelihood and prior; all share the 4x4 geometry.
enum class Profile { Finish, Fluid, Standard, Cadence, FinalLayers, Motion, Restart };
static Profile profile = Profile::Standard;
static bool fluid() { return profile == Profile::Fluid; }
static bool finish() { return profile == Profile::Finish; }
static bool motion() { return profile == Profile::Motion; }
static bool cadence() {
  return profile == Profile::Cadence || profile == Profile::FinalLayers ||
         profile == Profile::Restart;
}
static void require(bool ok, const char *message) {
  if (!ok)
    throw runtime_error(message);
}

using byte_t = uint8_t;
using State = array<byte_t, 96>;
using V = array<float, 3>;

template <class A> A sq(A v) { return v * v; }
inline float dot(V a, V b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
V vec(V a, V b, float c = 1, float d = 1) {
  return {c * a[0] + d * b[0], c * a[1] + d * b[1], c * a[2] + d * b[2]};
}
struct Pose {
  float x, y, s, f;
  V r, u, t;
  Pose step(int param, float increment) const {
    Pose q = *this;
    if (param == 0)
      q.x += increment * s;
    else if (param == 1)
      q.y += increment * s;
    else if (param == 2)
      q.s *= 1 + increment;
    else {
      V *a[3] = {&q.u, &q.t, &q.r};
      V &first = *a[param - 3], &second = *a[(param - 2) % 3];
      float c = cosf(increment), d = sinf(increment);
      V start = first;
      first = vec(start, second, c, d);
      second = vec(second, start, c, -d);
    }
    return q;
  }
  float angle(const Pose &q) const { return max(0.f, 3 - dot(r, q.r) - dot(u, q.u) - dot(t, q.t)); }
  float travel(const Pose &q) const { return (sq(q.x - x) + sq(q.y - y)) / sq(s); }
  float change(const Pose &q) const { return max(0.f, sq(q.s - s) / (q.s * s)); }
  float distance(const Pose &q) const { return angle(q) + travel(q) + change(q) * 3; }
};
static_assert(sizeof(Pose) == 13 * 4);
ostream &operator<<(ostream &o, const Pose &p) {
  o << p.x << ' ' << p.y << ' ' << p.s << ' ' << p.f;
  for (auto v : {p.r, p.u, p.t})
    for (float x : v)
      o << ' ' << x;
  return o;
}
istream &operator>>(istream &in, Pose &p) {
  in >> p.x >> p.y >> p.s >> p.f;
  for (V *v : {&p.r, &p.u, &p.t})
    for (float &x : *v)
      in >> x;
  return in;
}
string stateText(const State &s) {
  string a(96, ' ');
  for (int i = 0; i < 96; i++)
    a[i] = char(48 + s[i]);
  return a;
}
State readState(string a) {
  assert(a.size() == 96);
  State x;
  for (int i = 0; i < 96; i++) {
    x[i] = a[i] - 48;
    assert(x[i] < 6);
  }
  return x;
}
uint64_t hstate(const State &s) {
  uint64_t x = 1234567;
  for (int k = 0; k < 12; k++) {
    uint64_t t;
    memcpy(&t, &s[8 * k], 8);
    x = (x ^ t) * 0x517cc1b727220a95ULL;
    x = (x << 19) | (x >> 45);
  }
  return x;
}
struct Op {
  State src{}, to{};
  void read(istream &f) {
    for (int i = 0; i < 96; i++) {
      int t;
      f >> t;
      assert(t >= 0 && t < 96);
      src[t] = i;
      to[i] = t;
    }
    for (int i = 0; i < 96; i++)
      assert(src[to[i]] == i);
  }
  State operator()(const State &s) const {
    State x;
    for (int i = 0; i < 96; i++)
      x[i] = s[src[i]];
    return x;
  }
  State undo(const State &s) const {
    State x;
    for (int i = 0; i < 96; i++)
      x[i] = s[to[i]];
    return x;
  }
};
struct Move : Op {
  string name;
  int axis, lo, hi, q, id, inv;
  bool inner, half;
  int width;
};
array<V, 96> c, norm;
State solved;
int layer[96][3];
vector<Move> moves;
vector<Op> rotations;
struct Rot {
  array<int, 3> axis;
  V sign;
  V mul(V v) const { return {sign[0] * v[axis[0]], sign[1] * v[axis[1]], sign[2] * v[axis[2]]}; }
  Pose mul(const Pose &p) const { return {p.x, p.y, p.s, p.f, mul(p.r), mul(p.u), mul(p.t)}; }
};
array<Rot, 24> variants;
array<int, 24> inverseRot;
int nearestRot(const Pose &p, const Pose &ref) {
  float best = 1e8;
  int j = 0;
  for (int i = 0; i < 24; i++) {
    float a = variants[i].mul(p).angle(ref);
    if (a < best) {
      j = i;
      best = a;
    }
  }
  return j;
}
Pose nearest(const Pose &p, const Pose &q) { return variants[nearestRot(p, q)].mul(p); }
uint64_t canon(const State &s) {
  int best = 0;
  for (int j = 1; j < 24; j++) {
    for (int i = 0; i < 96; i++) {
      auto a = s[rotations[j].src[i]], b = s[rotations[best].src[i]];
      if (a != b) {
        if (a < b)
          best = j;
        break;
      }
    }
  }
  return hstate(rotations[best](s));
}
int rotationId(int axis, int q) {
  int y = (axis + 1) % 3, z = (axis + 2) % 3;
  for (int j = 0; j < 24; j++) {
    auto v = c[0];
    for (int m = 0; m < ((q + 4) % 4); m++) {
      auto w = v[y];
      v[y] = v[z];
      v[z] = -w;
    }
    bool ok = variants[j].mul(c[0]) == v;
    auto w = c[9];
    for (int m = 0; m < ((q + 4) % 4); m++) {
      auto t = w[y];
      w[y] = w[z];
      w[z] = -t;
    }
    if (ok && variants[j].mul(c[9]) == w)
      return j;
  }
  abort();
}
void geometry(string filename) {
  ifstream f(filename);
  assert(f);
  for (int i = 0; i < 96; i++) {
    for (auto &x : c[i])
      f >> x;
    for (auto &x : norm[i])
      f >> x;
    solved[i] = i / 16;
    for (int k = 0; k < 3; k++)
      layer[i][k] = clamp(int(floorf(2 + c[i][k] * 4 / 3)), 0, 3);
  }
  int count;
  f >> count;
  assert(count == 24);
  rotations.resize(count);
  for (int j = 0; j < count; j++) {
    auto &op = rotations[j];
    op.read(f);
    Rot &v = variants[j];
    for (int i = 0; i < 96; i += 16) {
      for (int k = 0; k < 3; k++)
        if (norm[i][k] > 0)
          for (int m = 0; m < 3; m++)
            if (norm[op.to[i]][m] != 0) {
              v.axis[m] = k;
              v.sign[m] = norm[op.to[i]][m];
            }
    }
    for (int i = 0; i < 96; i++)
      assert(v.mul(c[i]) == c[op.to[i]]);
  }
  for (int i = 0; i < 24; i++)
    for (int j = 0; j < 24; j++)
      if (rotations[i].src == rotations[j].to)
        inverseRot[i] = j;
  f >> count;
  assert(count == 81);
  moves.resize(count + 1);
  moves[0].name = "-";
  moves[0].id = 0;
  moves[0].axis = -1;
  moves[0].inv = 0;
  iota(moves[0].to.begin(), moves[0].to.end(), 0);
  moves[0].src = moves[0].to;
  for (int i = 1; i <= count; i++) {
    auto &m = moves[i];
    f >> m.name >> m.axis >> m.lo >> m.hi >> m.q;
    m.read(f);
    m.width = m.hi - m.lo + 1;
    m.inner = m.lo > 0 && m.hi < 3;
    m.half = abs(m.q) == 2;
    m.id = i;
    assert(m.width > 0 && m.width < 4);
    auto &op = rotations[rotationId(m.axis, m.q)];
    for (int k = 0; k < 96; k++)
      assert(m.to[k] == (layer[k][m.axis] >= m.lo && layer[k][m.axis] <= m.hi ? op.to[k] : k));
  }
  assert(f);
  for (auto &a : moves)
    for (auto &b : moves)
      if (a.src == b.to)
        a.inv = b.id;
  for (auto &a : moves)
    assert(a.src == moves[a.inv].to);
}
struct Frame {
  float time, sx, sy, sz, dx, dy, dz;
  int w, h;
  vector<Pose> views;
  vector<byte_t> ink, light;
};
// Float32 header (frame count, width, height, cube side). Each frame has
// timestamp, two center/size estimates, pose count, candidate poses,
// then one byte per pixel for quantized colors and for luminance.
struct Movie {
  float side;
  vector<Frame> frames;
  void read(string filename) {
    ifstream in(filename, ios::binary);
    require(bool(in), "Missing or incomplete frame data");
    auto read = [&](void *p, int len) {
      in.read((char *)p, len);
      require(bool(in), "Missing or incomplete frame data");
    };
    auto x = [&]() {
      float t;
      read(&t, sizeof(t));
      require(isfinite(t) && abs(t) < 1e8, "Invalid frame value");
      return t;
    };
    int m = x(), w = x(), h = x();
    side = x();
    require(m >= 38 && m <= 2400 && w >= 16 && h >= 16 && w <= 384 && h <= 384 && side > 15 &&
                side <= 768,
            "Invalid clip geometry");
    frames.resize(m);
    for (auto &f : frames) {
      f.time = x();
      f.sx = x();
      f.sy = x();
      f.sz = x();
      f.dx = x();
      f.dy = x();
      f.dz = x();
      f.w = w;
      f.h = h;
      int n = x();
      require(n >= 0 && n < 200, "Too many poses");
      f.views.resize(n);
      if (n)
        read(f.views.data(), n * sizeof(Pose));
      f.ink.resize(w * h);
      f.light.resize(w * h);
      read(f.ink.data(), w * h);
      read(f.light.data(), w * h);
    }
    assert(in.peek() == EOF);
  }
};
struct Anchor {
  Pose pose;
  State state;
  int i = -1;
  void read(string pathname) {
    ifstream f(pathname);
    string s;
    f >> i >> pose >> s;
    assert(f);
    state = readState(s);
  }
};
// Discard very large patches of the same material and limit low light votes.
// The input remains the production 4x4 quantised colour field.
// The quantizer accepts low-saturation near-white highlights as yellow.
// Their confidence encodes the blue-channel deficit. Return the weak,
// bright end of that interval to white under warm lighting.
inline void warmHighlights(Frame &f) {
  for (size_t j = 0; j < f.ink.size(); j++) {
    int b = f.ink[j], color = b & 15, weight = b >> 4;
    if (color == 3 && weight < 12 && f.light[j] >= 224)
      f.ink[j] = 12 << 4;
    else if (color == 0 && f.light[j] >= 212)
      f.ink[j] = max(11, weight) << 4;
  }
}
inline void suppressBackground(Frame &f, float side) {
  vector<int> q;
  vector<unsigned char> done(f.ink.size());
  q.reserve(f.ink.size());
  int w = f.w, sz = f.ink.size();
  for (int j = 0; j < sz; j++) {
    if (done[j])
      continue;
    int col = f.ink[j] & 15;
    if (col >= 6)
      continue;
    q.clear();
    q.push_back(j);
    done[j] = 1;
    bool off = false;
    for (size_t h = 0; h < q.size(); h++) {
      int k = q[h];
      off |= (k < w || k >= sz - w || k % w == 0 || k % w == w - 1);
      for (int z : {k - w, k + w, k + 1, k - 1})
        if (z >= 0 && z < sz && !done[z] && (f.ink[z] & 15) == col) {
          done[z] = 1;
          q.push_back(z);
        }
    }
    float weight = clamp(2.5f - float(q.size()) / (side * side), 0.f, 1.f);
    // A face cannot cover several sides of the puzzle at once.
    for (int y : q) {
      float t = weight;
      if (fluid()) {
        if (col == 5 && f.light[y] < 54)
          t *= clamp((f.light[y] - 16.f) / 38, .04f, 1.f);
      } else if (col == 5 && f.light[y] < 69)
        t *= clamp((f.light[y] - 22.f) / 46, .03f, 1.f);
      if (col == 0 && f.light[y] < 165)
        t *= .45f;
      if (col == 3 && f.light[y] < 85)
        t *= .45f;
      if (motion()) {
        // Reject components reaching the image border. Keep a weak vote
        // when the cube is partly cropped and its center is near an edge.
        float d = (sq(y % w - f.dx) + sq(y / w - f.dy)) / sq(side);
        t *= clamp(1.54f - d * 1.45f, .10f, 1.f);
        if (off)
          t *= min({f.dx, f.dy, w - f.dx, f.h - f.dy}) < side * .75f ? .30f : .025f;
        if (col == 1 && f.light[y] < 65)
          t *= clamp((f.light[y] - 20.f) / 45.f, .08f, 1.f);
      }
      if (t < .06f)
        f.ink[y] = 15;
      else
        f.ink[y] = col + (int(t * (f.ink[y] >> 4) + .5f) << 4);
    }
  }
}
struct Ink {
  int v[6];
};
struct Field {
  // Compact integral image. Use the low bits as the colour, high bits as evidence.
  int w, h;
  float side = 0, loss = .1f, expo = 1.f;
  vector<Ink> prefix;
  void build(const Frame &f) {
    w = f.w;
    h = f.h;
    prefix.resize((w + 1) * (h + 1));
    for (int y = 0; y < h; y++) {
      Ink v{};
      auto row = &prefix[(y + 1) * (w + 1) + 1], above = row - (w + 1);
      for (int x = 0; x < w; x++) {
        int b = f.ink[y * w + x], i = b & 15;
        if (i < 6)
          v.v[i] += ((b >> 4) + 1);
        for (int u = 0; u < 6; u++)
          row[x].v[u] = above[x].v[u] + v.v[u];
      }
    }
  }
  const Ink &at(int x, int y) const { return prefix[(w + 1) * y + x]; }
};
struct Measure {
  int slot;
  float gain[6], mass;
};
struct Read {
  Measure obs[48];
  int len;
  float mass, peak;
  void sample(const Field &a, const Pose &p, float r = .365f) {
    len = 0;
    mass = peak = 0;
    for (int k = 0; k < 96; k += 16) {
      float face = dot(p.t, norm[k]) - 1.5f * p.f;
      if (face < .075f)
        continue;
      float wt = finish() ? min(1.f, 1.45f * face + .11f)
                 : fluid()
                     ? min(1.25f, 1.64f * face + .045f)
                     : (.15f + 1.36f * face) * powf(clamp(3 * p.s / a.side, .77f, 1.34f), a.expo);
      float half = r * .75f * p.s * max(.55f, sqrtf(face));
      for (int i = k; i < k + 16; i++) {
        float s = p.s / (1 - p.f * dot(p.t, c[i]));
        float px = p.x + s * dot(p.r, c[i]), py = p.y - s * dot(p.u, c[i]);
        int x0 = int(px - half + .5f), x1 = int(px + half + .5f), y0 = int(py - half + .5f),
            y1 = int(py + half + .5f);
        if (x0 < 0 || y0 < 0 || x1 > a.w || y1 > a.h || x1 <= x0 || y1 <= y0)
          continue;
        auto &z = a.at(x0, y0), &q = a.at(x1, y1), &b = a.at(x0, y1), &m = a.at(x1, y0);
        require(len < 48, "Invalid visible face count");
        auto &o = obs[len];
        float rate = wt *
                     (finish()  ? 1.f
                      : fluid() ? clamp(s / p.s, .94f, 1.07f)
                                : sq(s / p.s)) /
                     (16.f * (x1 - x0) * (y1 - y0)),
              sum = 0, best = 0;
        for (int j = 0; j < 6; j++) {
          float v = (z.v[j] + q.v[j] - b.v[j] - m.v[j]) * rate;
          o.gain[j] = v;
          sum += v;
          best = max(best, v);
        }
        if (sum < .033f)
          continue;
        o.slot = i;
        o.mass = sum;
        auto red = o.gain[1], orange = o.gain[4];
        o.gain[1] += .19f * orange;
        o.gain[4] += .19f * red;
        float loss = sum * a.loss;
        for (float &v : o.gain)
          v -= loss;
        mass += sum;
        peak += best - loss;
        len++;
      }
    }
  }
};
// For each observation compute the score delta of rotating one lane.
// Summing lane deltas evaluates all 81 legal turns without projecting each.
struct Pattern {
  uint8_t colors[96][10];
  void set(const State &s) {
    static const auto from = []() {
      array<State, 9> a;
      for (int k = 0; k < 9; k++)
        a[k] = rotations[rotationId(k / 3, 1 + k % 3)].src;
      return a;
    }();
    for (int i = 0; i < 96; i++) {
      colors[i][0] = s[i];
      for (int k = 0; k < 9; k++)
        colors[i][k + 1] = s[from[k][i]];
    }
  }
  void score(const Read &read, float *output, int orientation = -1) const {
    float v[3][3][4] = {};
    float sum = 0;
    const byte_t *from = orientation < 0 ? nullptr : rotations[orientation].to.data();
    for (int j = 0; j < read.len; j++) {
      auto &o = read.obs[j];
      int i = from ? from[o.slot] : o.slot;
      auto &col = colors[i];
      float origin = o.gain[col[0]];
      sum += origin;
      for (int k = 0; k < 3; k++) {
        int pos = layer[i][k];
        v[k][0][pos] += o.gain[col[k * 3 + 1]] - origin;
        v[k][1][pos] += o.gain[col[k * 3 + 2]] - origin;
        v[k][2][pos] += o.gain[col[k * 3 + 3]] - origin;
      }
    }
    output[0] = sum;
    for (int i = 1; i < (int)moves.size(); i++) {
      auto &a = moves[i];
      int d = (a.q + 4) % 4 - 1;
      auto lane = v[a.axis][d];
      float gain = 0;
      for (int j = a.lo; j <= a.hi; j++)
        gain += lane[j];
      output[i] = sum + gain;
    }
  }
};
template <class F> float optimize(Pose &p, F value, initializer_list<float> sizes) {
  float best = value(p);
  for (float h : sizes)
    for (int k = 0; k < 6; k++) {
      Pose base = p;
      for (int sign : {1, -1}) {
        float d = sign * h * (k < 2 ? 1.f : k == 2 ? .60f : .83f);
        Pose q = base.step(k, d);
        float score = value(q);
        if (score > best) {
          p = q;
          best = score;
        }
      }
    }
  return best;
}
