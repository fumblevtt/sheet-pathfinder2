import { useLocalize } from '@fumblevtt/sdk';

import { hasCondition } from '../../conditions';
import { attackCount, MAX_TURN_ACTIONS } from '../../rules';
import type { PathfinderSheetData } from '../../schema';
import { endTurn, startTurn } from '../../turn';
import { Pips, Segments, type TabProps, ToggleField } from '../fields';

const ATTACKS = ['0', '1', '2'] as const;

export function TurnBar({ tab: { data, onChange, readOnly } }: { tab: TabProps }) {
  const t = useLocalize();
  const { turn } = data;
  const setTurn = (patch: Partial<PathfinderSheetData['turn']>) =>
    onChange((sheet) => ({ ...sheet, turn: { ...sheet.turn, ...patch } }));
  const max = Math.max(MAX_TURN_ACTIONS + (hasCondition(data, 'quickened') ? 1 : 0), turn.actions);
  return (
    <section
      className="pf-turnbar"
      data-own={turn.own}
      aria-label={t('section.turn')}
    >
      <h2>{t(turn.own ? 'section.turn' : 'turn.waiting')}</h2>
      {turn.own && (
        <>
          <span className="pf-inline">
            <Pips
              className="pf-pips--large"
              name={t('turn.actions')}
              value={turn.actions}
              max={max}
              disabled={readOnly}
              onChange={(actions) => setTurn({ actions })}
            />
            <span className="pf-label">{t('turn.actionsLeft', { count: turn.actions })}</span>
          </span>
          <span className="pf-inline">
            <span className="pf-label">{t('turn.attack')}</span>
            <Segments
              label={t('turn.attack')}
              options={ATTACKS}
              value={ATTACKS[attackCount(turn.attacks)] ?? '0'}
              name={(option) => t(`strike.attack.${Number(option) + 1}`)}
              disabled={readOnly}
              onChange={(option) => setTurn({ attacks: Number(option) })}
            />
          </span>
        </>
      )}
      <ToggleField
        label={t('turn.reaction')}
        value={turn.reaction}
        disabled={readOnly}
        onChange={(reaction) => setTurn({ reaction })}
      />
      {!readOnly && (
        <button
          type="button"
          className="pf-button pf-button--primary"
          title={t(turn.own ? 'turn.endHint' : 'turn.startHint')}
          onClick={() => onChange(turn.own ? endTurn : startTurn)}
        >
          {t(turn.own ? 'turn.end' : 'turn.start')}
        </button>
      )}
    </section>
  );
}
