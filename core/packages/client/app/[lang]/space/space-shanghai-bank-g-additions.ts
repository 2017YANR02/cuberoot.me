import { bankG01 } from './space-shanghai-bank-g01';
import { bankG02 } from './space-shanghai-bank-g02';
import { bankG03 } from './space-shanghai-bank-g03';
import { bankG04 } from './space-shanghai-bank-g04';
import { bankG05 } from './space-shanghai-bank-g05';
import { bankG06 } from './space-shanghai-bank-g06';
import { bankG07 } from './space-shanghai-bank-g07';
import { bankG08 } from './space-shanghai-bank-g08';
import { bankG09 } from './space-shanghai-bank-g09';
import { bankG10 } from './space-shanghai-bank-g10';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// G02 owns the complete five-ring OSM relation. G03, G04, G05 and G07
// check the same relation before adding their independent building shells.
export const bankGAdditions: ShanghaiSite[] = [
  bankG01,
  bankG02,
  bankG03,
  bankG04,
  bankG05,
  bankG06,
  bankG07,
  bankG08,
  bankG09,
  bankG10,
];
