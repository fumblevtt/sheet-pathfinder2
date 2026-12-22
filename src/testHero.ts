import { createData, type PathfinderSheetData } from './schema';

/** A level 5 character with Str +4, Dex +3, Con +2, Int +1, Wis +0, Cha −1. */
export function hero(): PathfinderSheetData {
  const data = createData('Mira');
  data.level = 5;
  data.attributes.str.modifier = 4;
  data.attributes.dex.modifier = 3;
  data.attributes.con.modifier = 2;
  data.attributes.int.modifier = 1;
  data.attributes.cha.modifier = -1;
  return data;
}
