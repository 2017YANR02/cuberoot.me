#pragma once
#include "projection.hpp"
// Read a compact list of generic algorithms in inverse order. Orientation is
// always inferred from the pixels. A branch constrains only the suffix of the
// solve and has no access to the expected scramble or recorded solution.
struct Lattice {
  struct Node {
    vector<pair<int, int>> next;
    bool terminal = false;
    int depth = 0;
    int child(int action) const {
      for (const auto &e : next)
        if (e.first == action)
          return e.second;
      return -1;
    }
  };
  vector<Node> nodes;
  vector<vector<int>> words;
  bool active(int id) const { return id >= 0 && !nodes[id].terminal; }
  int extend(int parent, int action) {
    auto id = nodes[parent].child(action);
    if (id >= 0)
      return id;
    id = int(nodes.size());
    nodes[parent].next.push_back({action, id});
    int depth = nodes[parent].depth + 1;
    nodes.emplace_back();
    nodes.back().depth = depth;
    return id;
  }
  void read(const string &file) {
    ifstream in(file);
    require(bool(in), "Missing generic algorithm list");
    int mapped[24][82];
    int u[4] = {0};
    for (int r = 0; r < 24; r++) {
      auto &g = rotations[r];
      for (auto &m : moves) {
        State image;
        for (int i = 0; i < 96; i++)
          image[g.to[i]] = g.to[m.to[i]];
        int id = -1;
        for (auto &candidate : moves)
          if (candidate.to == image)
            id = candidate.id;
        require(id >= 0, "Cannot orient generic algorithm");
        mapped[r][m.id] = id;
        if (m.name == "U")
          u[1] = m.id;
        if (m.name == "U'")
          u[2] = m.id;
        if (m.name == "U2")
          u[3] = m.id;
      }
    }
    nodes.emplace_back();
    string group;
    int n;
    while (in >> group >> n) {
      require(n > 0 && n <= 32, "Invalid generic algorithm length");
      vector<int> seq(n);
      for (auto &id : seq) {
        in >> id;
        require(in.good() && id > 0 && id < 82, "Invalid generic move");
      }
      require(group == "pll" || group == "parity" || group == "oll", "Unknown generic group");
      if (group == "oll")
        continue;
      for (int r = 0; r < 24; r++)
        for (int adjust : u) {
          int cur = 0;
          if (adjust)
            cur = extend(cur, mapped[r][adjust]);
          for (int a : seq)
            cur = extend(cur, mapped[r][a]);
          if (!nodes[cur].terminal) {
            auto &word = words.emplace_back();
            if (adjust)
              word.push_back(mapped[r][adjust]);
            for (int a : seq)
              word.push_back(mapped[r][a]);
          }
          nodes[cur].terminal = true;
        }
      require(nodes.size() < 1000000, "Algorithm limit exceeded");
    }
    require(in.eof() && nodes.size() > 1, "No generic algorithms");
    cerr << "nodes " << nodes.size() << "\n";
  }
};
static Lattice lattice;
