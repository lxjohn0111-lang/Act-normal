// Heist registry. Order defines unlock progression; finishing the last one raises the heat tier.
import { officeDef } from './office.js';
import { campDef } from './camp.js';
import { museumDef } from './museum.js';
import { galaDef } from './gala.js';

officeDef.lootPreview = officeDef.lootPreview || ['briefcase', 'trophy', 'cash', 'harddrive'];

export const LEVELS = { office: officeDef, camp: campDef, museum: museumDef, gala: galaDef };
export const LEVEL_ORDER = ['office', 'camp', 'museum', 'gala'];
