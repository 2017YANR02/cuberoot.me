import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { xueyuanHomes } from './space-shanghai-banks31-shiliupu-xueyuan-flats';
import { huiminSchool } from './space-shanghai-banks31-shiliupu-xueyuan-school';
import { xueyuanShops } from './space-shanghai-banks31-shiliupu-xueyuan-shop';

export const shiliupuXueyuanSites: ShanghaiSite[] = [...xueyuanHomes, ...xueyuanShops, huiminSchool];
