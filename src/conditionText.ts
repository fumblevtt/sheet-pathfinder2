import { isRecord } from '@fumblevtt/sdk';

/** Version 1.0.0 stored conditions as the text shown to the player, in either language. */
const NAMES: Record<string, string> = {
  blinded: 'blinded',
  blind: 'blinded',
  clumsy: 'clumsy',
  ungeschickt: 'clumsy',
  concealed: 'concealed',
  verschleiert: 'concealed',
  confused: 'confused',
  verwirrt: 'confused',
  controlled: 'controlled',
  kontrolliert: 'controlled',
  dazzled: 'dazzled',
  geblendet: 'dazzled',
  deafened: 'deafened',
  taub: 'deafened',
  doomed: 'doomed',
  todgeweiht: 'doomed',
  drained: 'drained',
  ausgelaugt: 'drained',
  encumbered: 'encumbered',
  belastet: 'encumbered',
  enfeebled: 'enfeebled',
  kraftlos: 'enfeebled',
  fascinated: 'fascinated',
  fasziniert: 'fascinated',
  fatigued: 'fatigued',
  erschöpft: 'fatigued',
  fleeing: 'fleeing',
  fliehend: 'fleeing',
  frightened: 'frightened',
  verängstigt: 'frightened',
  grabbed: 'grabbed',
  gepackt: 'grabbed',
  hidden: 'hidden',
  versteckt: 'hidden',
  immobilized: 'immobilized',
  bewegungsunfähig: 'immobilized',
  invisible: 'invisible',
  unsichtbar: 'invisible',
  'off-guard': 'offGuard',
  'auf dem falschen fuß': 'offGuard',
  paralyzed: 'paralyzed',
  gelähmt: 'paralyzed',
  petrified: 'petrified',
  versteinert: 'petrified',
  prone: 'prone',
  liegend: 'prone',
  quickened: 'quickened',
  beschleunigt: 'quickened',
  restrained: 'restrained',
  festgesetzt: 'restrained',
  sickened: 'sickened',
  kränkelnd: 'sickened',
  slowed: 'slowed',
  verlangsamt: 'slowed',
  stunned: 'stunned',
  betäubt: 'stunned',
  stupefied: 'stupefied',
  benommen: 'stupefied',
  unconscious: 'unconscious',
  bewusstlos: 'unconscious',
  undetected: 'undetected',
  unentdeckt: 'undetected',
};

const fromText = (text: string) =>
  text
    .split(/[,;\n]/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [, name = entry, value = '0'] = /^(.*\S)\s+(\d{1,2})$/.exec(entry) ?? [];
      return { name: NAMES[name.toLowerCase()] ?? name, value: Number(value) };
    });

export const withConditionList = (raw: unknown): unknown =>
  isRecord(raw) && typeof raw.conditions === 'string'
    ? { ...raw, conditions: fromText(raw.conditions) }
    : raw;
