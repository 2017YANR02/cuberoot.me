#pragma once
#include <unordered_map>
// Enumerate catalogue paths compatible with the already observed layer.
// Branches must explain the actual pixels over time to be selected.
namespace pll {
static bool enabled=false,isOLL=false;
void oriented(const string &file){
  ifstream in(file);
  require(bool(in),"No OLL list");
  string line;
  lattice.nodes.emplace_back();
  while(getline(in,line)){
    istringstream row(line);int k=0,j=0;
    vector<int> word;
    while(row>>k){
      require(k>0&&k<(int)moves.size(),"Invalid OLL turn");
      word.push_back(k);j=lattice.extend(j,k);
    }
    if(word.empty())continue;
    lattice.nodes[j].terminal=true;
    lattice.words.push_back(word);
  }
  require(!lattice.words.empty(),"No matching OLL");
  enabled=isOLL=true;
}
State byCenter(const State &s){
  State q;
  int map[6]={};
  for(int f=0;f<6;f++)map[s[f*16+5]]=f;
  for(int i=0;i<96;i++)q[i]=map[s[i]];
  return q;
}
bool odd(const vector<int> &w){
  for(int a:w)if((moves[a].inner&&moves[a].width==1)||(!moves[a].inner&&moves[a].width==2))return true;
  return false;
}
void select(const State &s,const string &file,const string &out){
  Lattice generic;generic.read(file);
  lattice.nodes.emplace_back();
  ofstream matches(out+".candidates");
  static const auto goal=canon(solved);
  unordered_map<uint64_t,vector<int>> reverse;
  auto &words=generic.words;
  for(size_t j=0;j<words.size();j++){
    auto t=solved;
    for(int a:words[j])t=moves[a](t);
    reverse[hstate(byCenter(t))].push_back(j);
  }
  auto append=[&](const vector<int> &word,vector<int>&path){
    for(auto j=word.rbegin();j!=word.rend();j++)path.push_back(moves[*j].inv);
  };
  auto save=[&](const vector<int>&path){
    State t=s;
    for(int a:path)t=moves[a](t);
    if(canon(t)!=goal)return;
    if(none_of(rotations.begin(),rotations.end(),[&](auto &g){return g(solved)==t;}))return;
    int cur=0;
    for(int a:path)cur=lattice.extend(cur,a);
    if(lattice.nodes[cur].terminal)return;
    lattice.nodes[cur].terminal=true;
    lattice.words.push_back(path);
    for(int a:path)matches<<moves[a].name<<' ';
    matches<<'\n';
  };
  for(auto &a:moves){
    if(a.id&&(a.inner||a.width!=1))continue;
    auto p=a(s);
    auto match=[&](const State &t,const vector<int> &head,bool first){
      auto it=reverse.find(hstate(byCenter(t)));
      if(it==reverse.end())return;
      for(int k:it->second){
        auto &w=words[k];
        if(!head.empty()&&(first?odd(w):!odd(w)||w.size()>9))continue;
        vector<int> path;
        if(a.id)path.push_back(a.id);
        append(head,path);append(w,path);
        save(path);
      }
    };
    match(p,{},false);
    for(auto &head:words){
      bool wide=odd(head);
      if(wide&&head.size()>9)continue;
      auto t=p;
      for(auto it=head.rbegin();it!=head.rend();it++)t=moves[moves[*it].inv](t);
      match(t,head,wide);
    }
  }
  require(!lattice.words.empty(),"No matching last-layer word");
  enabled=true;
}
}
