#pragma once
// One mapping for the third screen and Mini receiver. Unmapped keys stay local.
static inline int crossMacKeyCode(int v) {
 static const int alpha[]={0,11,8,2,14,3,5,4,34,38,40,37,46,45,31,35,12,15,1,17,32,9,13,7,16,6};
 static const int nums[]={29,18,19,20,21,23,22,26,28,25};
 static const int f[]={122,120,99,118,96,97,98,100,101,109,103,111};
 if(v>=65&&v<=90)return alpha[v-65];
 if(v>=48&&v<=57)return nums[v-48];
 if(v>=96&&v<=105)return nums[v-96];
 if(v>=112&&v<=123)return f[v-112];
 switch(v){
 case 8:return 51;case 9:return 48;case 13:return 36;case 27:return 53;
 case 32:return 49;case 33:return 116;case 34:return 121;case 35:return 119;case 36:return 115;
 case 37:return 123;case 38:return 126;case 39:return 124;case 40:return 125;case 46:return 117;
 case 186:return 41;case 187:return 24;case 188:return 43;case 189:return 27;case 190:return 47;
 case 191:return 44;case 192:return 50;case 219:return 33;case 220:return 42;case 221:return 30;case 222:return 39;
 case 106:return 67;case 107:return 69;case 109:return 78;case 110:return 65;case 111:return 75;
 default:return -1;
 }
}
