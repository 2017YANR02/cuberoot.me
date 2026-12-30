#pragma once
#include "projection.hpp"
// Read a compact list of generic algorithms in inverse order. Orientation is
// always inferred from the pixels. A branch constrains only the suffix of the
// solve and has no access to the expected scramble or recorded solution.
struct Lattice {
  int up=-1;
  vector<int> roots;
  bool interval(int id) const {
    return id>0 && nodes[id].depth==0;
  }
  int advance(int id) const {
    if(id<0 || !nodes[id].terminal) return id;
    auto it=upper_bound(roots.begin(),roots.end(),id);
    return it==roots.end()?id:*it;
  }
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
    string group;
    int n;
    string program=getenv("PHASES")?getenv("PHASES"):(getenv("PLLONLY")?"pll":"any");
    if(!getenv("PHASES") && !getenv("NOOLL")) program+=",oll";
    require(!program.empty()&&program.back()!=',',"Empty final algorithm");
    for (size_t first=0;first<program.size();){
      size_t end=program.find(',',first);
      string kind=program.substr(first,end==string::npos?end:end-first);
      first=end==string::npos?program.size():end+1;
      require(roots.size()<6 && !kind.empty(),"Invalid stage count");
      int root=int(nodes.size());
      roots.push_back(root);
      nodes.emplace_back();
      in.clear();in.seekg(0);
      cerr<<"inverse stage "<<kind<<" at "<<root<<endl;
    while (in >> group >> n) {
      require(n > 0 && n <= 32, "Invalid generic algorithm length");
      vector<int> seq(n);
      for (auto &id : seq) {
        in >> id;
        require(in.good() && id > 0 && id < 82, "Invalid generic move");
      }
      require(group == "pll" || group == "parity" || group == "oll", "Unknown generic group");
      bool select=kind=="any" ? group!="oll" : kind=="parity" ? group=="parity"&&n<=10 :
                  kind=="full" ? group=="parity" : kind==group;
      if(!select)continue;
      for (int r = 0; r < 24; r++)
        for (int adjust : u) {
          if(up>=0 && rotations[r].to[0]/16!=up)continue;
          int cur=root;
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
    require(nodes[root].next.size()>0,"Empty inverse phase");
    }
    require(in.eof() && nodes.size() > 1, "No generic algorithms");
    cerr << "nodes " << nodes.size() << "\n";
  }
};
static Lattice lattice;
