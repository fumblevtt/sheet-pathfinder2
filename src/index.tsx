import './sheet.css';
import { defineSheetModule } from '@fumblevtt/sdk';

import { PathfinderChatRoll } from './ChatRoll';
import { createData, getName, parse } from './schema';
import { PathfinderSheet } from './sheet/Sheet';

export default defineSheetModule({
  parse,
  createData,
  getName,
  Sheet: PathfinderSheet,
  ChatRoll: PathfinderChatRoll,
});
