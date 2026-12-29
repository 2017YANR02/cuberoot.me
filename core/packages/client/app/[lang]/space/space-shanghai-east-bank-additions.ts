import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { shipyardFacade } from './space-shanghai-east-bank-shipyard';
import { polyFacade } from './space-shanghai-east-bank-poly';
import { regentFacade } from './space-shanghai-east-bank-regent';
import { bosFacade } from './space-shanghai-east-bank-bos';
import { citiFacade } from './space-shanghai-east-bank-citi';
import { foxconnFacade } from './space-shanghai-east-bank-foxconn';
import { kempinskiFacade } from './space-shanghai-east-bank-kempinski';
import { miraeFacade } from './space-shanghai-east-bank-mirae';
import { tailongFacade } from './space-shanghai-east-bank-tailong';
import { taipingFacade } from './space-shanghai-east-bank-taiping';

export const eastBankAdditions: ShanghaiSite[] = [
  shipyardFacade,
  polyFacade,
  regentFacade,
  bosFacade,
  citiFacade,
  foxconnFacade,
  kempinskiFacade,
  miraeFacade,
  tailongFacade,
  taipingFacade,
];
