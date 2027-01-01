import type { ReactNode } from 'react';
import type { Cookware } from '../types/cooking';
import type { CookingScene } from '../types/interfaces/CookingScene';
import type { CookingSceneIllustrationProps } from '../types/interfaces/CookingSceneIllustrationProps';
import { FoodRow } from './FoodRow';
import { IngredientDrawing } from './IngredientDrawing';

// The place and size for one, two, or three ingredients above the cookware, when a step has no action.
const restingPlaces = [
  [{ x: 108, y: 14, size: 124 }],
  [{ x: 58, y: 26, size: 108 }, { x: 174, y: 26, size: 108 }],
  [{ x: 48, y: 52, size: 82 }, { x: 129, y: 12, size: 82 }, { x: 210, y: 52, size: 82 }]
] as const;

// How high the food lies in each cookware.
const surfaceHeights: Readonly<Record<Cookware, number>> = { pot: 158, pan: 188, tray: 174, board: 196, mixing_bowl: 168, plate: 196 };
const addedSizes = [88, 70, 56] as const;
const cookedSizes = [58, 48, 40] as const;

const cookwareDrawings: Readonly<Record<Cookware, ReactNode>> = {
  pot: (
    <>
      <path d="M88 170 H72 A11 11 0 0 0 72 192 H88 M252 170 H268 A11 11 0 0 1 268 192 H252" fill="none" stroke="#134E4A" strokeWidth="9" />
      <path d="M84 156 H256 V210 C256 230 242 242 222 242 H118 C98 242 84 230 84 210 Z" fill="#0D3B2E" />
      <path d="M226 156 H256 V210 C256 230 242 242 222 242 H206 C220 236 226 224 226 208 Z" fill="#08261D" opacity="0.55" />
      <ellipse cx="170" cy="156" rx="92" ry="20" fill="#134E4A" />
      <ellipse cx="170" cy="158" rx="80" ry="14" fill="#A7D8DE" />
      <rect x="102" y="186" width="9" height="36" rx="4.5" fill="#A7F3D0" opacity="0.45" />
    </>
  ),
  pan: (
    <>
      <path d="M252 190 L318 168 A9 9 0 0 1 324 185 L262 209 Z" fill="#8B4A2B" />
      <path d="M68 186 C68 220 98 240 170 240 S272 220 272 186 Z" fill="#0D3B2E" />
      <path d="M232 186 H272 C272 216 248 234 194 239 C220 228 232 211 232 186 Z" fill="#08261D" opacity="0.55" />
      <ellipse cx="170" cy="186" rx="104" ry="27" fill="#134E4A" />
      <ellipse cx="170" cy="188" rx="91" ry="20" fill="#FBBF24" />
    </>
  ),
  tray: (
    <>
      <path d="M40 182 H300 L282 226 C280 234 274 238 266 238 H74 C66 238 60 234 58 226 Z" fill="#4B5563" />
      <path d="M256 182 H300 L282 226 C280 234 274 238 266 238 H232 C248 224 256 204 256 182 Z" fill="#374151" />
      <path d="M68 164 H272 L302 184 H38 Z" fill="#9CA3AF" />
      <path d="M76 169 H264 L282 180 H58 Z" fill="#D1D5DB" />
    </>
  ),
  board: (
    <>
      <path d="M66 176 H254 L296 222 H24 Z" fill="#D6A461" />
      <path d="M24 222 H296 V232 C296 237 293 240 288 240 H32 C27 240 24 237 24 232 Z" fill="#A87940" />
      <path d="M84 188 H168 M62 204 H150 M196 212 H262" stroke="#B7833F" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  mixing_bowl: (
    <>
      <path d="M66 166 H274 C274 214 236 242 170 242 S66 214 66 166 Z" fill="#FFFFFF" />
      <path d="M240 166 H274 C274 214 236 242 170 242 C218 230 240 204 240 166 Z" fill="#DAD6CC" />
      <ellipse cx="170" cy="166" rx="104" ry="22" fill="#EAE3D5" />
      <ellipse cx="170" cy="169" rx="88" ry="14" fill="#FDE68A" />
    </>
  ),
  plate: (
    <>
      <ellipse cx="170" cy="206" rx="130" ry="36" fill="#DAD6CC" />
      <ellipse cx="170" cy="200" rx="130" ry="36" fill="#FFFFFF" />
      <ellipse cx="170" cy="198" rx="96" ry="23" fill="#EAE3D5" />
    </>
  )
};

// A fist at 0,0 with its sleeve to the right.
const handDrawing = (
  <>
    <rect x="14" y="-17" width="62" height="34" rx="12" fill="#15803D" />
    <rect x="10" y="-13" width="22" height="26" rx="8" fill="#B9784F" />
    <rect x="-18" y="-17" width="38" height="34" rx="15" fill="#B9784F" />
    <path d="M-10 -9 H6 M-12 0 H6 M-10 9 H6" stroke="#8F5836" strokeWidth="2.5" strokeLinecap="round" />
  </>
);

const flameDrawing = (
  <g className="cooking-flame">
    <path d="M112 214c-10-10 2-16 0-28 12 8 16 18 8 28zM146 214c-12-12 2-20 0-32 14 10 18 22 10 32zM182 214c-10-10 2-16 0-28 12 8 16 18 8 28z" fill="#F97316" />
    <path d="M116 214c-4-5 1-8 0-13 6 4 7 9 3 13zM151 214c-5-6 1-9 0-15 7 5 8 11 4 15zM186 214c-4-5 1-8 0-13 6 4 7 9 3 13z" fill="#FDE68A" />
  </g>
);

/* The scenes below are 300 by 220, as in the approved mockup. Food comes from the step, or is a plain shape that looks like nothing in particular. */

const ChopScene = ({ drawings }: CookingScene) => {
  return (
    <>
      <rect x="38" y="184" width="224" height="22" rx="8" fill="#C98F5A" />
      <rect x="38" y="198" width="224" height="8" rx="4" fill="#A56F3F" />
      {drawings.length > 0 ? (
        <FoodRow
          drawings={drawings}
          center={142}
          bottom={188}
          sizes={[74, 54, 42]}
        />
      ) : (
        <>
          <path d="M102 184 C98 150 116 136 148 136 S196 150 194 184 Z" fill="#E3C79A" />
          <path d="M122 184 V150 M140 184 V146 M158 184 V146 M176 184 V151" stroke="#C9A871" strokeWidth="3" strokeLinecap="round" />
          <g fill="#E3C79A" stroke="#C9A871" strokeWidth="2">
            <rect className="cooking-hop" x="60" y="172" width="15" height="12" rx="3" />
            <rect className="cooking-hop cooking-later" x="80" y="174" width="13" height="10" rx="3" />
            <rect className="cooking-hop" x="226" y="173" width="15" height="11" rx="3" />
          </g>
        </>
      )}
      <g className="cooking-knife">
        <path d="M70 182c8-26 34-42 66-44l62-4v44c-44 6-90 8-128 4z" fill="#E5E7EB" />
        <path d="M70 182c38 4 84 2 128-4v-9c-40 7-86 11-124 7z" fill="#9CA3AF" />
        <rect x="196" y="134" width="50" height="17" rx="8" fill="#1F2937" />
        <g transform="translate(232 142) rotate(-18)">{handDrawing}</g>
      </g>
    </>
  );
};

const FryScene = ({ drawings, isEmpty }: CookingScene) => {
  const size = cookedSizes[drawings.length - 1];

  return (
    <>
      {flameDrawing}
      {drawings.map((drawing, index) => (
        <g
          key={index}
          className={`cooking-toss${index === 1 ? ' cooking-later' : ''}`}
        >
          <IngredientDrawing
            drawing={drawing}
            x={126 + (index - (drawings.length - 1) / 2) * (size + 2) - size / 2}
            y={162 - size}
            size={size}
          />
        </g>
      ))}
      {drawings.length === 0 && !isEmpty && [88, 126, 164].map((x, index) => (
        <ellipse
          key={x}
          className={`cooking-toss${index === 1 ? ' cooking-later' : ''}`}
          cx={x}
          cy="146"
          rx="17"
          ry="12"
          fill="#E3B76F"
        />
      ))}
      <g className="cooking-pan">
        <path d="M52 152h148c0 24-14 34-34 34H86c-20 0-34-10-34-34z" fill="#0D3B2E" />
        <rect x="48" y="147" width="156" height="10" rx="5" fill="#134E4A" />
        <rect x="200" y="148" width="56" height="12" rx="6" fill="#1F2937" />
        <g transform="translate(244 154) rotate(-6)">{handDrawing}</g>
      </g>
      <path className="cooking-spark" d="M46 134 L38 125 M208 134 L217 125" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
    </>
  );
};

const BoilScene = ({ drawings, isEmpty }: CookingScene) => {
  return (
    <>
      {flameDrawing}
      <path className="cooking-steam" d="M112 52c-10-12 9-20 0-34M150 46c-10-12 9-20 0-34M188 52c-10-12 9-20 0-34" fill="none" stroke="#9DB8AB" strokeWidth="8" strokeLinecap="round" />
      <path d="M74 110H58a10 10 0 0 0 0 20h16M226 110h16a10 10 0 0 1 0 20h-16" fill="none" stroke="#134E4A" strokeWidth="8" />
      <path d="M72 88h156v74c0 16-12 24-28 24H100c-16 0-28-8-28-24z" fill="#0D3B2E" />
      <path d="M84 104h132v56c0 10-8 15-18 15h-96c-10 0-18-5-18-15z" fill={isEmpty ? '#E5E7EB' : '#8ECAD3'} />
      {!isEmpty && (
        <>
          <path className="cooking-wave" d="M84 108c11-9 22-9 33 0s22 9 33 0 22-9 33 0 22 9 33 0v10H84z" fill="#C7E8ED" />
          <g className="cooking-wave">
            <FoodRow
              drawings={drawings}
              center={150}
              bottom={168}
              sizes={[52, 46, 38]}
            />
          </g>
          <g fill="#FFFFFF">
            {/* Bubbles that rise together move as one group */}
            <g className="cooking-bubble">
              <circle cx="98" cy="168" r="6" />
              <circle cx="178" cy="168" r="7" />
            </g>
            <g className="cooking-bubble cooking-later">
              <circle cx="126" cy="168" r="5" />
              <circle cx="204" cy="168" r="5" />
            </g>
          </g>
        </>
      )}
      <g className="cooking-lid">
        <path d="M78 84c6-20 36-26 72-26s66 6 72 26z" fill="#134E4A" />
        <rect x="138" y="46" width="24" height="14" rx="6" fill="#F59E0B" />
      </g>
    </>
  );
};

const BakeScene = ({ drawings }: CookingScene) => {
  return (
    <>
      <rect x="58" y="36" width="184" height="176" rx="16" fill="#0D3B2E" />
      <rect x="58" y="36" width="184" height="36" rx="16" fill="#134E4A" />
      <circle cx="84" cy="54" r="8" fill="#FAF9F6" />
      <circle cx="110" cy="54" r="8" fill="#FAF9F6" />
      <path d="M84 54v-7M110 54l5-5" stroke="#0D3B2E" strokeWidth="3" strokeLinecap="round" />
      <rect x="172" y="46" width="52" height="16" rx="5" fill="#08261D" />
      <path d="M182 54h32" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" strokeDasharray="8 6" />
      <rect x="76" y="84" width="148" height="108" rx="10" fill="#7C2D12" />
      <rect className="cooking-glow" x="76" y="84" width="148" height="108" rx="10" fill="#F97316" />
      <path d="M84 180h132M84 96h132" stroke="#FDBA74" strokeWidth="4" strokeLinecap="round" />
      <path className="cooking-steam" d="M118 122c-6-7 6-12 0-20M150 118c-6-7 6-12 0-20M182 122c-6-7 6-12 0-20" fill="none" stroke="#FED7AA" strokeWidth="5" strokeLinecap="round" />
      <FoodRow
        drawings={drawings}
        center={150}
        bottom={166}
        sizes={[56, 48, 38]}
      />
      <path d="M88 162h124l-8 12H96z" fill="#9CA3AF" />
      <rect x="98" y="198" width="104" height="8" rx="4" fill="#FAF9F6" />
    </>
  );
};

const ServeScene = ({ drawings }: CookingScene) => {
  return (
    <>
      <ellipse cx="136" cy="196" rx="100" ry="19" fill="#9DB8AB" />
      <ellipse cx="136" cy="192" rx="100" ry="18" fill="#FFFFFF" />
      <ellipse cx="136" cy="191" rx="72" ry="11" fill="#E5E7EB" />
      {drawings.length > 0 ? (
        <FoodRow
          drawings={drawings}
          center={136}
          bottom={196}
          sizes={[66, 52, 42]}
        />
      ) : <path d="M88 192 C88 164 108 152 136 152 S184 164 184 192 C164 200 108 200 88 192 Z" fill="#E3B76F" />}
      {/* Three drops that move down one place and start again */}
      <g className="cooking-pour" fill="#C98F5A">
        <rect x="145" y="92" width="9" height="15" rx="4.5" />
        <rect x="145" y="114" width="9" height="15" rx="4.5" />
        <rect x="145" y="136" width="9" height="15" rx="4.5" />
      </g>
      <g className="cooking-ladle">
        <path d="M180 82L246 40" stroke="#9CA3AF" strokeWidth="9" strokeLinecap="round" />
        <path d="M142 74h46c2 20-8 30-23 30s-25-10-23-30z" fill="#9CA3AF" />
        <ellipse cx="165" cy="75" rx="23" ry="6" fill="#C98F5A" />
        <g transform="translate(236 46) rotate(-32)">{handDrawing}</g>
      </g>
    </>
  );
};

/* The scenes below are 340 by 260 and use the cookware that the food is already in. */

const AddScene = ({ cookware, drawings }: CookingScene) => {
  const surface = surfaceHeights[cookware];
  const size = addedSizes[drawings.length - 1];

  return (
    <>
      {cookwareDrawings[cookware]}
      <g transform="translate(176 32) rotate(-10) scale(1.25)">{handDrawing}</g>
      {drawings.map((drawing, index) => (
        <g
          key={index}
          className={`cooking-fall${['', ' cooking-later', ' cooking-latest'][index]}`}
        >
          <IngredientDrawing
            drawing={drawing}
            x={170 + (index - (drawings.length - 1) / 2) * (size + 4) - size / 2}
            y={surface - size - 14}
            size={size}
          />
        </g>
      ))}
      {drawings.length === 0 && (
        <g fill="#E3B76F">
          <ellipse className="cooking-fall" cx="144" cy={surface - 52} rx="15" ry="11" />
          <ellipse className="cooking-fall cooking-later" cx="172" cy={surface - 72} rx="15" ry="11" />
          <ellipse className="cooking-fall cooking-latest" cx="198" cy={surface - 44} rx="15" ry="11" />
        </g>
      )}
    </>
  );
};

const SeasonScene = ({ cookware, drawings: [seasoning] }: CookingScene) => {
  const surface = surfaceHeights[cookware];

  return (
    <>
      {cookwareDrawings[cookware]}
      <g fill="#6B4A2F">
        <g className="cooking-grain">
          <circle cx="118" cy={surface - 42} r="4" />
          <circle cx="126" cy={surface - 14} r="4" />
          <circle cx="150" cy={surface - 40} r="4" />
        </g>
        <g className="cooking-grain cooking-later">
          <circle cx="134" cy={surface - 26} r="4" />
          <circle cx="144" cy={surface - 10} r="4" />
        </g>
      </g>
      <g className="cooking-shake">
        <g transform={`translate(160 ${surface - 92}) rotate(-130)`}>
          {seasoning ? (
            <IngredientDrawing
              drawing={seasoning}
              x={-42}
              y={-42}
              size={84}
            />
          ) : (
            <>
              <path d="M-20 -14 H20 L25 32 C25 37 22 40 17 40 H-17 C-22 40 -25 37 -25 32 Z" fill="#F4EFE6" stroke="#C9B99A" strokeWidth="3" />
              <path d="M-20 -14 C-20 -30 -12 -36 0 -36 S20 -30 20 -14 Z" fill="#9CA3AF" />
              <path d="M-8 -24 V-23 M0 -28 V-27 M8 -24 V-23" stroke="#1F2937" strokeWidth="4" strokeLinecap="round" />
            </>
          )}
        </g>
        <g transform={`translate(186 ${surface - 108}) rotate(-14) scale(1.2)`}>{handDrawing}</g>
      </g>
    </>
  );
};

const MixScene = ({ cookware, drawings }: CookingScene) => {
  const surface = surfaceHeights[cookware];

  return (
    <>
      {cookwareDrawings[cookware]}
      <ellipse className="cooking-ripple" cx="170" cy={surface + 2} rx="46" ry="8" fill="none" stroke="#C98F5A" strokeWidth="4" />
      <FoodRow
        drawings={drawings}
        center={170}
        bottom={surface + 6}
        sizes={[52, 48, 44]}
      />
      <g className="cooking-spoon">
        <rect x="163" y={surface - 106} width="14" height="112" rx="7" fill="#B07A45" />
        <g transform={`translate(170 ${surface - 104}) rotate(-28) scale(1.2)`}>{handDrawing}</g>
      </g>
    </>
  );
};

const RestingScene = ({ cookware, drawings }: CookingScene) => {
  return (
    <>
      {cookwareDrawings[cookware]}
      {drawings.map((drawing, index) => {
        const { x, y, size } = restingPlaces[drawings.length - 1][index];

        return (
          <IngredientDrawing
            key={index}
            drawing={drawing}
            x={x}
            y={y}
            size={size}
          />
        );
      })}
    </>
  );
};

const wideScenes = { add: AddScene, season: SeasonScene, mix: MixScene } as const;
const mockupScenes = { chop: ChopScene, fry: FryScene, boil: BoilScene, bake: BakeScene, serve: ServeScene } as const;

export const CookingSceneIllustration = ({ scene, isPaused = false }: CookingSceneIllustrationProps) => {
  const { action } = scene;
  const MockupScene = action && action in mockupScenes ? mockupScenes[action as keyof typeof mockupScenes] : null;
  const WideScene = action && action in wideScenes ? wideScenes[action as keyof typeof wideScenes] : RestingScene;

  return (
    <svg
      className={`cooking-scene${isPaused ? ' cooking-scene-paused' : ''}`}
      width="100%"
      height="100%"
      viewBox="0 0 340 260"
      overflow="visible"
      aria-hidden="true"
    >
      <circle cx="170" cy="130" r="126" fill="#DCEBE3" />
      <ellipse cx="170" cy="246" rx="112" ry="8" fill="#0D3B2E" opacity="0.14" />
      {MockupScene ? (
        <svg
          width="340"
          height="250"
          viewBox="0 0 300 220"
          overflow="visible"
        >
          <MockupScene {...scene} />
        </svg>
      ) : <WideScene {...scene} />}
    </svg>
  );
};
