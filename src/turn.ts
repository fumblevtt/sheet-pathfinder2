import { canRaiseShield } from './statistics';
import { conditionValue, hasCondition, isHelpless } from './conditions';
import { removeCondition, setCondition, stepCondition } from './hitPoints';
import { type ActionCost, type BasicActionKey, MAX_TURN_ACTIONS } from './rules';
import type { PathfinderSheetData } from './schema';

const costOf = (cost: ActionCost) => (cost === 'free' || cost === 'reaction' ? 0 : Number(cost));

/** Why something of this cost is out of reach right now, null if it is not. */
export function actionBlock(
  data: PathfinderSheetData,
  cost: ActionCost,
): 'helpless' | 'noReaction' | 'noActions' | null {
  if (isHelpless(data)) return 'helpless';
  if (cost === 'reaction') return data.turn.reaction ? null : 'noReaction';
  return data.turn.actions >= costOf(cost) ? null : 'noActions';
}

export const canAfford = (data: PathfinderSheetData, cost: ActionCost) =>
  actionBlock(data, cost) === null;

/** Attacks outside the character's own turn neither take nor add to the multiple attack penalty. */
export const earlierAttacks = ({ turn }: PathfinderSheetData) => (turn.own ? turn.attacks : 0);

export const attackCost = ({ turn }: PathfinderSheetData): ActionCost =>
  turn.own ? '1' : 'reaction';

/** `attacks` count toward the multiple attack penalty. A null cost is not tracked. */
export function spend(
  data: PathfinderSheetData,
  cost: ActionCost | null,
  attacks = 0,
): PathfinderSheetData {
  const { turn } = data;
  return {
    ...data,
    turn: {
      ...turn,
      actions: Math.max(0, turn.actions - (cost ? costOf(cost) : 0)),
      reaction: turn.reaction && cost !== 'reaction',
      attacks: turn.attacks + (turn.own ? attacks : 0),
    },
  };
}

/** Actions lost to stunned count toward those lost to slowed. */
export function startTurn(data: PathfinderSheetData): PathfinderSheetData {
  const all = MAX_TURN_ACTIONS + (hasCondition(data, 'quickened') ? 1 : 0);
  const stunned = conditionValue(data, 'stunned');
  const lostToStunned = Math.min(stunned, all);
  const lost = Math.max(lostToStunned, conditionValue(data, 'slowed'));
  const next =
    stunned === 0
      ? data
      : stunned > lostToStunned
        ? setCondition(data, 'stunned', stunned - lostToStunned)
        : removeCondition(data, 'stunned');
  const helpless = isHelpless(next);
  return {
    ...next,
    shield: { ...next.shield, raised: false },
    effects: next.effects.filter(({ until }) => until !== 'turnStart'),
    turn: {
      own: true,
      actions: helpless ? 0 : Math.max(0, all - lost),
      reaction: !helpless && !hasCondition(next, 'stunned'),
      attacks: 0,
    },
  };
}

export function endTurn(data: PathfinderSheetData): PathfinderSheetData {
  const calmer = data.conditions.some(({ name }) => name === 'frightened')
    ? stepCondition(data, 'frightened', -1)
    : data;
  return {
    ...calmer,
    effects: calmer.effects.filter(({ until }) => until !== 'turnEnd'),
    turn: { ...calmer.turn, own: false, actions: 0, attacks: 0 },
  };
}

const ATTACK_TRAIT = /\b(attack|angriff)\b/i;

export const attacksByTraits = (traits: string) => (ATTACK_TRAIT.test(traits) ? 1 : 0);

export const canUseBasic = (data: PathfinderSheetData, key: BasicActionKey, cost: ActionCost) =>
  canAfford(data, cost) && (key !== 'raiseShield' || canRaiseShield(data));

/** Basic actions that change the sheet do so; all of them use up their actions. */
export function performBasic(
  data: PathfinderSheetData,
  key: BasicActionKey,
  cost: ActionCost,
): PathfinderSheetData {
  const next = spend(data, cost, key === 'strike' || key === 'escape' ? 1 : 0);
  switch (key) {
    case 'raiseShield':
      return { ...next, shield: { ...next.shield, raised: true } };
    case 'dropProne':
      return setCondition(next, 'prone', 0);
    case 'stand':
      return removeCondition(next, 'prone');
    default:
      return next;
  }
}
