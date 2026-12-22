import { useState } from 'react';
import { useLocalize } from '@fumblevtt/sdk';

import type { PathfinderSheetData } from '../schema';
import type { TabProps } from './fields';

const SIZE = 256;

/** A square crop, small enough to keep in the character. Rejects files that are not images. */
async function toPortrait(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot draw on a canvas.');
  const side = Math.min(image.width, image.height);
  // Faces are usually near the top of a tall picture.
  const top = (image.height - side) / 4;
  context.fillStyle = '#808080';
  context.fillRect(0, 0, SIZE, SIZE);
  context.drawImage(image, (image.width - side) / 2, top, side, side, 0, 0, SIZE, SIZE);
  image.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}

/** The character's picture, or their initial on a compass rose. */
export function Portrait({ data }: { data: PathfinderSheetData }) {
  return (
    <div className="pf-portrait">
      {data.portrait ? (
        <img
          src={data.portrait}
          alt=""
        />
      ) : (
        <svg
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          <path d="M50 4 L58 42 L96 50 L58 58 L50 96 L42 58 L4 50 L42 42 Z" />
          <path d="M22 22 L50 38 L78 22 L62 50 L78 78 L50 62 L22 78 L38 50 Z" />
          <circle
            cx="50"
            cy="50"
            r="25"
          />
          <text
            x="50"
            y="52"
          >
            {[...data.name.trim()][0]?.toUpperCase()}
          </text>
        </svg>
      )}
    </div>
  );
}

export function PortraitField({ tab: { data, onChange } }: { tab: TabProps }) {
  const t = useLocalize();
  const [failed, setFailed] = useState(false);
  const setPortrait = (portrait: string) => {
    setFailed(false);
    onChange((sheet) => ({ ...sheet, portrait }));
  };
  return (
    <div className="pf-portrait-field">
      <Portrait data={data} />
      <div>
        <div className="pf-turn">
          <label className="pf-button">
            {t(data.portrait ? 'portrait.replace' : 'portrait.choose')}
            <input
              type="file"
              accept="image/*"
              className="pf-sr-only"
              onChange={(event) => {
                const input = event.currentTarget;
                const file = input.files?.[0];
                if (!file) return;
                toPortrait(file).then(setPortrait, () => setFailed(true));
                input.value = '';
              }}
            />
          </label>
          {data.portrait && (
            <button
              type="button"
              className="pf-button"
              onClick={() => setPortrait('')}
            >
              {t('portrait.remove')}
            </button>
          )}
        </div>
        <p
          className={failed ? 'pf-notice' : 'pf-muted'}
          role="status"
        >
          {t(failed ? 'portrait.failed' : 'portrait.hint')}
        </p>
      </div>
    </div>
  );
}
