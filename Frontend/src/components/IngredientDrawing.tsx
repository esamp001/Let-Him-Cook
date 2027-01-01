import type { ReactNode } from 'react';
import type { IngredientDrawingKey } from '../types/cooking';
import type { IngredientDrawingProps } from '../types/interfaces/IngredientDrawingProps';

// Every drawing fills a 100 by 100 square. A new one also needs a key, a label, and, when its name is clear, a word rule.
const drawings: Readonly<Record<IngredientDrawingKey, ReactNode>> = {
  garlic: (
    <>
      <path d="M45 10 C47 22 42 28 32 36 C16 48 10 62 16 76 C20 88 34 92 50 92 S80 88 84 76 C90 62 84 48 68 36 C58 28 53 22 57 10 Z" fill="#FFFFFF" />
      <path d="M68 36 C84 48 90 62 84 76 C80 88 66 92 50 92 C70 80 74 56 57 30 Z" fill="#E9DDE8" />
      <path d="M44 32 C28 50 28 74 40 90 M56 32 C72 50 72 74 60 90 M50 30 V91" fill="none" stroke="#C9B3C8" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M38 92 C46 96 54 96 62 92" fill="none" stroke="#B08968" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  onion: (
    <>
      <path d="M46 8 C48 20 42 24 30 32 C12 44 8 60 16 74 C22 86 36 91 50 91 S78 86 84 74 C92 60 88 44 70 32 C58 24 54 20 56 8 Z" fill="#A855A0" />
      <path d="M70 32 C88 44 92 60 84 74 C78 86 64 91 50 91 C72 78 76 52 58 26 Z" fill="#86198F" opacity="0.6" />
      <path d="M44 28 C26 46 26 72 40 90 M56 28 C74 46 74 72 60 90 M50 26 V90" fill="none" stroke="#F5D0FE" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
      <path d="M42 92 L40 97 M50 92 V98 M58 92 L60 97" stroke="#B08968" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  spring_onion: (
    <>
      <path d="M36 74 L26 10 M36 74 L42 6 M50 76 V8 M50 76 L60 12 M64 74 L74 8 M64 74 L82 22" stroke="#22C55E" strokeWidth="7" strokeLinecap="round" />
      <path d="M36 72 L34 44 M50 74 V42 M64 72 L67 44" stroke="#86EFAC" strokeWidth="9" strokeLinecap="round" />
      <path d="M30 70 H42 L44 84 Q36 92 29 84 Z M44 72 H56 L58 86 Q50 94 42 86 Z M58 70 H70 L72 84 Q64 92 57 84 Z" fill="#FFFFFF" />
      <rect x="26" y="50" width="48" height="9" rx="4" fill="#EA580C" />
    </>
  ),
  tomato: (
    <>
      <path d="M50 26 C72 14 92 30 92 56 C92 80 74 92 50 92 S8 80 8 56 C8 30 28 14 50 26 Z" fill="#EF4444" />
      <path d="M78 26 C88 32 92 44 92 56 C92 80 74 92 50 92 C76 82 86 54 78 26 Z" fill="#DC2626" />
      <path d="M50 28 L30 20 M50 28 L70 20 M50 28 L36 40 M50 28 L64 40 M50 28 V10" stroke="#15803D" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="26" cy="50" rx="5" ry="10" fill="#FCA5A5" transform="rotate(18 26 50)" />
    </>
  ),
  ginger: (
    <>
      <path d="M12 62 C4 48 20 38 32 46 C30 28 46 16 54 28 C58 36 52 42 56 46 C66 34 84 28 90 42 C94 54 80 62 70 62 C80 72 72 88 60 82 C52 78 52 70 44 70 C32 74 18 74 12 62 Z" fill="#D6A461" />
      <path d="M70 62 C80 72 72 88 60 82 C52 78 52 70 44 70 C54 66 62 62 90 48 C90 58 78 62 70 62 Z" fill="#B7833F" />
      <path d="M36 32 L48 36 M22 50 L20 62 M74 40 L78 52 M60 70 L68 72" stroke="#8A5A2B" strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="86" cy="45" rx="5" ry="8" fill="#FDE68A" transform="rotate(20 86 45)" />
    </>
  ),
  chilli: (
    <>
      <path d="M64 24 C76 40 66 78 18 90 C40 74 44 56 42 34 C44 20 56 16 64 24 Z" fill="#DC2626" />
      <path d="M64 24 C76 40 66 78 18 90 C52 76 62 52 56 20 Z" fill="#991B1B" opacity="0.6" />
      <path d="M40 34 C42 18 60 12 68 26 C60 24 50 26 40 34 Z" fill="#15803D" />
      <path d="M56 20 C58 10 66 8 74 8" fill="none" stroke="#15803D" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  bell_pepper: (
    <>
      <path d="M50 28 C64 16 90 22 88 48 C86 72 76 92 64 90 C58 90 56 86 50 86 S42 90 36 90 C24 92 14 72 12 48 C10 22 36 16 50 28 Z" fill="#DC2626" />
      <path d="M50 28 C40 44 40 70 50 86 M50 28 C60 44 60 70 50 86" fill="none" stroke="#991B1B" strokeWidth="3" strokeLinecap="round" />
      <path d="M36 28 C42 20 58 20 64 28 C56 32 44 32 36 28 Z" fill="#15803D" />
      <path d="M50 26 C48 16 54 12 60 10" fill="none" stroke="#15803D" strokeWidth="7" strokeLinecap="round" />
      <path d="M24 38 C20 48 22 56 25 62" fill="none" stroke="#FCA5A5" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  potato: (
    <>
      <path d="M14 58 C8 36 28 20 50 20 C76 18 94 36 90 58 C86 80 66 86 46 84 C28 84 18 74 14 58 Z" fill="#C89B62" />
      <path d="M90 50 C90 78 66 86 46 84 C34 84 24 78 20 70 C50 80 78 72 84 36 C88 42 90 46 90 50 Z" fill="#A87940" />
      <path d="M34 42 L39 44 M58 34 L63 33 M48 58 L54 59 M70 52 L74 50 M30 62 L34 62" stroke="#7C5528" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  carrot: (
    <>
      <path d="M62 34 C62 16 74 10 82 6 M66 36 C76 22 86 22 94 22 M64 34 C56 20 60 10 64 4" fill="none" stroke="#15803D" strokeWidth="7" strokeLinecap="round" />
      <path d="M50 32 C60 22 78 38 70 50 C56 72 34 86 8 94 C16 68 30 46 50 32 Z" fill="#F97316" />
      <path d="M70 50 C56 72 34 86 8 94 C36 76 56 58 72 40 C73 44 72 47 70 50 Z" fill="#C2410C" opacity="0.6" />
      <path d="M44 42 L54 50 M32 56 L40 62 M50 66 L44 60" stroke="#9A3412" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  egg: (
    <>
      <path d="M36 26 C52 26 64 50 64 66 C64 82 52 92 36 92 S8 82 8 66 C8 50 20 26 36 26 Z" fill="#E8B88A" />
      <path d="M50 38 C60 48 64 58 64 66 C64 82 52 92 36 92 C54 84 58 60 50 38 Z" fill="#CF9560" />
      <path d="M66 18 C82 18 94 42 94 58 C94 74 82 84 66 84 S38 74 38 58 C38 42 50 18 66 18 Z" fill="#FFF7ED" />
      <path d="M80 30 C90 40 94 50 94 58 C94 74 82 84 66 84 C84 76 88 52 80 30 Z" fill="#EAD9C5" />
    </>
  ),
  mushroom: (
    <>
      <path d="M38 52 H62 C60 66 64 76 68 84 C62 94 38 94 32 84 C36 76 40 66 38 52 Z" fill="#F5EBDD" />
      <path d="M56 52 H62 C60 66 64 76 68 84 C64 90 58 92 50 92 C58 80 58 66 56 52 Z" fill="#DCC9AE" />
      <path d="M8 54 C8 28 28 12 50 12 S92 28 92 54 C78 62 22 62 8 54 Z" fill="#A9784F" />
      <path d="M78 24 C88 32 92 44 92 54 C84 59 66 61 50 60 C72 56 82 42 78 24 Z" fill="#835735" />
      <circle cx="34" cy="34" r="6" fill="#E7CDB0" />
      <circle cx="56" cy="26" r="5" fill="#E7CDB0" />
      <circle cx="60" cy="44" r="4" fill="#E7CDB0" />
    </>
  ),
  citrus: (
    <>
      <path d="M8 46 C16 20 50 10 68 26 C78 28 84 32 84 38 C80 42 80 48 76 54 C62 76 26 74 14 58 C8 56 6 50 8 46 Z" fill="#FACC15" />
      <path d="M76 54 C62 76 26 74 14 58 C40 66 66 54 74 30 C80 32 84 34 84 38 C80 42 80 48 76 54 Z" fill="#EAB308" />
      <circle cx="66" cy="68" r="26" fill="#16A34A" />
      <circle cx="66" cy="68" r="21" fill="#F0FDF4" />
      <path d="M66 64 L58 50 A19 19 0 0 1 74 50 Z M70 67 L78 53 A19 19 0 0 1 84 66 Z M70 71 L84 72 A19 19 0 0 1 76 85 Z M66 73 L72 86 A19 19 0 0 1 58 85 Z M62 71 L54 84 A19 19 0 0 1 48 72 Z M62 67 L48 66 A19 19 0 0 1 54 52 Z" fill="#86EFAC" />
    </>
  ),
  calamansi: (
    <>
      <path d="M44 24 C44 10 62 4 78 10 C72 24 58 30 44 24 Z" fill="#15803D" />
      <circle cx="36" cy="46" r="25" fill="#65A30D" />
      <path d="M54 28 A25 25 0 0 1 24 68 C46 66 58 48 54 28 Z" fill="#4D7C0F" />
      <circle cx="66" cy="70" r="24" fill="#4D7C0F" />
      <circle cx="66" cy="70" r="19" fill="#FFEDD5" />
      <path d="M66 67 L59 54 A17 17 0 0 1 73 54 Z M69 69 L76 57 A17 17 0 0 1 83 68 Z M69 72 L83 73 A17 17 0 0 1 75 84 Z M66 74 L72 86 A17 17 0 0 1 60 86 Z M63 72 L56 84 A17 17 0 0 1 49 73 Z M63 69 L49 68 A17 17 0 0 1 56 57 Z" fill="#FB923C" />
    </>
  ),
  ampalaya: (
    <>
      <path d="M72 22 C76 10 84 8 90 10" fill="none" stroke="#15803D" strokeWidth="6" strokeLinecap="round" />
      <path d="M76 20 C90 34 70 64 44 78 C28 88 14 92 8 90 C8 80 14 66 26 50 C42 28 64 10 76 20 Z" fill="#65A30D" />
      <path d="M76 20 C90 34 70 64 44 78 C28 88 14 92 8 90 C40 76 68 50 76 20 Z" fill="#4D7C0F" />
      <path d="M62 24 C50 36 34 52 16 82 M72 28 C60 46 44 62 22 82" fill="none" stroke="#BEF264" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 9" />
    </>
  ),
  coconut_milk: (
    <>
      <circle cx="38" cy="42" r="32" fill="#8B5A33" />
      <path d="M60 18 A32 32 0 0 1 20 69 C50 68 66 46 60 18 Z" fill="#6B4226" />
      <path d="M18 30 L26 26 M14 44 L22 42 M32 18 L40 16" stroke="#C49A6C" strokeWidth="3" strokeLinecap="round" />
      <path d="M30 62 A32 30 0 0 0 94 62 Z" fill="#6B4226" />
      <ellipse cx="62" cy="62" rx="32" ry="13" fill="#FFFFFF" />
      <ellipse cx="62" cy="63" rx="24" ry="8" fill="#E8EEE9" />
    </>
  ),
  banana_leaf: (
    <>
      <path d="M12 92 C0 50 36 8 92 8 C94 56 58 96 12 92 Z" fill="#22C55E" />
      <path d="M12 92 C34 62 60 34 92 8 C94 56 58 96 12 92 Z" fill="#15803D" />
      <path d="M6 96 C34 62 60 34 90 10" fill="none" stroke="#DCFCE7" strokeWidth="4" strokeLinecap="round" />
      <path d="M30 68 L18 56 M44 52 L32 36 M60 36 L54 20 M34 66 L50 80 M50 50 L70 60 M66 34 L84 38" stroke="#DCFCE7" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
    </>
  ),
  butter: (
    <>
      <path d="M10 48 L62 36 L92 50 V74 L40 88 L10 72 Z" fill="#FDE047" />
      <path d="M10 48 L40 62 V88 L10 72 Z" fill="#EAB308" />
      <path d="M40 62 L92 50 V74 L40 88 Z" fill="#FACC15" />
      <path d="M10 48 L62 36 L92 50 L40 62 Z" fill="#FEF9C3" />
      <path d="M62 57 V82" stroke="#CA8A04" strokeWidth="3" />
    </>
  ),
  cheese: (
    <>
      <path d="M8 52 L70 18 C84 24 92 38 92 52 Z" fill="#FDE68A" />
      <path d="M8 52 H92 V84 H8 Z" fill="#FBBF24" />
      <circle cx="30" cy="68" r="8" fill="#D97706" />
      <circle cx="60" cy="62" r="5" fill="#D97706" />
      <circle cx="74" cy="76" r="6" fill="#D97706" />
      <ellipse cx="66" cy="38" rx="8" ry="5" fill="#F59E0B" />
    </>
  ),
  salt: (
    <>
      <path d="M30 34 H70 L78 82 C78 94 22 94 22 82 Z" fill="#FFFFFF" />
      <path d="M58 34 H70 L78 82 C78 89 62 91 50 91 C64 78 64 54 58 34 Z" fill="#D8E3DE" />
      <path d="M30 34 C30 6 70 6 70 34 Z" fill="#9CA3AF" />
      <circle cx="42" cy="22" r="3" fill="#374151" />
      <circle cx="50" cy="18" r="3" fill="#374151" />
      <circle cx="58" cy="22" r="3" fill="#374151" />
      <text x="49" y="74" textAnchor="middle" fontSize="28" fontWeight="700" fill="#4B5563">S</text>
    </>
  ),
  black_pepper: (
    <>
      <path d="M36 40 H64 C62 54 74 66 74 84 C74 94 26 94 26 84 C26 66 38 54 36 40 Z" fill="#8B4A2B" />
      <path d="M56 40 H64 C62 54 74 66 74 84 C74 90 62 91 50 91 C66 76 58 58 56 40 Z" fill="#6B3419" />
      <path d="M32 38 C32 16 68 16 68 38 Z" fill="#A65E38" />
      <circle cx="50" cy="13" r="6" fill="#9CA3AF" />
      <rect x="30" y="36" width="40" height="7" rx="3" fill="#D1D5DB" />
      <circle cx="12" cy="88" r="5" fill="#374151" />
      <circle cx="86" cy="90" r="5" fill="#374151" />
      <circle cx="90" cy="78" r="4" fill="#374151" />
    </>
  ),
  sugar: (
    <>
      <path d="M22 62 L42 54 L62 62 V84 L42 93 L22 84 Z" fill="#FFFFFF" />
      <path d="M42 70 L62 62 V84 L42 93 Z" fill="#D8E3DE" />
      <path d="M46 28 L66 20 L86 28 V50 L66 59 L46 50 Z" fill="#FFFFFF" />
      <path d="M66 36 L86 28 V50 L66 59 Z" fill="#D8E3DE" />
      <path d="M22 62 L42 70 L62 62 M42 70 V93 M46 28 L66 36 L86 28 M66 36 V59" fill="none" stroke="#B8C7C0" strokeWidth="2.5" />
      <circle cx="74" cy="82" r="3" fill="#FFFFFF" />
      <circle cx="84" cy="74" r="3" fill="#FFFFFF" />
      <circle cx="24" cy="44" r="3" fill="#FFFFFF" />
    </>
  ),
  leafy_greens: (
    <>
      <path d="M50 92 C10 78 4 44 20 22 C36 30 48 56 50 92 Z" fill="#22C55E" />
      <path d="M50 92 C90 78 96 44 80 22 C64 30 52 56 50 92 Z" fill="#15803D" />
      <path d="M50 92 C22 62 28 24 50 6 C72 24 78 62 50 92 Z" fill="#4ADE80" />
      <path d="M50 94 V24 M50 50 L38 38 M50 50 L62 38 M50 68 L38 56 M50 68 L62 56" fill="none" stroke="#DCFCE7" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  herbs: (
    <>
      <path d="M50 94 C50 70 48 48 52 20 M50 66 L26 50 M50 52 L74 38 M50 78 L74 66" fill="none" stroke="#15803D" strokeWidth="4" strokeLinecap="round" />
      <path d="M52 30 C38 24 40 10 54 4 C66 12 66 26 52 30 Z" fill="#4ADE80" />
      <path d="M28 54 C12 56 4 44 10 32 C26 32 34 42 28 54 Z" fill="#22C55E" />
      <path d="M72 42 C70 26 82 18 94 24 C94 40 84 48 72 42 Z" fill="#22C55E" />
      <path d="M72 70 C74 56 88 52 96 60 C94 74 82 78 72 70 Z" fill="#16A34A" />
      <path d="M48 84 C38 88 24 84 20 72 C32 66 46 72 48 84 Z" fill="#16A34A" />
    </>
  ),
  vegetable: (
    <>
      <path d="M42 56 H58 L64 88 C58 94 42 94 36 88 Z" fill="#86EFAC" />
      <path d="M44 62 L26 50 M56 62 L74 50" stroke="#86EFAC" strokeWidth="10" strokeLinecap="round" />
      <circle cx="24" cy="44" r="17" fill="#16A34A" />
      <circle cx="76" cy="44" r="17" fill="#15803D" />
      <circle cx="38" cy="28" r="18" fill="#22C55E" />
      <circle cx="62" cy="28" r="18" fill="#16A34A" />
      <circle cx="50" cy="44" r="18" fill="#22C55E" />
      <path d="M32 26 L34 24 M58 22 L60 20 M46 42 L48 40 M20 44 L22 42 M74 42 L76 40" stroke="#BBF7D0" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  root_vegetable: (
    <>
      <path d="M48 32 C38 22 34 14 36 6 M50 32 C50 20 50 12 52 4 M52 32 C62 22 68 16 72 10" fill="none" stroke="#15803D" strokeWidth="6" strokeLinecap="round" />
      <path d="M50 28 C76 26 90 40 84 56 C78 72 58 78 50 98 C42 78 22 72 16 56 C10 40 24 26 50 28 Z" fill="#FDF2F8" />
      <path d="M50 28 C76 26 90 40 84 56 C62 48 38 48 16 56 C10 40 24 26 50 28 Z" fill="#BE5A9B" />
      <path d="M84 56 C78 72 58 78 50 98 C50 80 66 66 70 51 Z" fill="#EBCFE0" />
    </>
  ),
  squash: (
    <>
      <path d="M50 28 C48 16 54 10 62 8" fill="none" stroke="#15803D" strokeWidth="8" strokeLinecap="round" />
      <ellipse cx="26" cy="60" rx="20" ry="29" fill="#EA580C" />
      <ellipse cx="74" cy="60" rx="20" ry="29" fill="#C2410C" />
      <ellipse cx="38" cy="58" rx="18" ry="32" fill="#F97316" />
      <ellipse cx="62" cy="58" rx="18" ry="32" fill="#EA580C" />
      <ellipse cx="50" cy="58" rx="15" ry="33" fill="#FB923C" />
    </>
  ),
  fruit: (
    <>
      <path d="M50 30 C50 18 54 12 60 8" fill="none" stroke="#8B4A2B" strokeWidth="5" strokeLinecap="round" />
      <path d="M56 20 C64 8 80 10 88 16 C80 28 66 30 56 20 Z" fill="#22C55E" />
      <path d="M50 32 C66 20 92 30 88 58 C84 82 66 96 50 88 C34 96 16 82 12 58 C8 30 34 20 50 32 Z" fill="#DC2626" />
      <path d="M78 30 C86 36 90 46 88 58 C84 82 66 96 50 88 C74 82 84 56 78 30 Z" fill="#991B1B" opacity="0.6" />
      <path d="M26 42 C20 50 22 58 24 64" fill="none" stroke="#FCA5A5" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  beans_nuts: (
    <>
      <path d="M14 34 C20 14 46 14 48 34 C48 42 40 42 40 50 C36 66 12 58 14 34 Z" fill="#B45309" />
      <path d="M54 30 C64 12 90 22 86 42 C84 50 76 46 72 54 C64 66 44 52 54 30 Z" fill="#7C2D12" />
      <path d="M36 72 C40 54 68 54 70 72 C70 80 62 80 62 86 C56 100 32 94 36 72 Z" fill="#D97706" />
      <path d="M22 32 C26 26 32 24 36 26 M62 32 C66 26 72 26 76 28 M44 70 C48 64 54 64 58 66" fill="none" stroke="#FDE68A" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  rice_grain: (
    <>
      <path d="M12 52 C18 24 34 14 50 14 S82 24 88 52 Z" fill="#FFFFFF" />
      <path d="M28 40 L34 36 M44 26 L50 24 M60 34 L66 38 M46 42 L52 44 M72 46 L76 44 M36 48 L40 46" stroke="#CBD8D1" strokeWidth="4" strokeLinecap="round" />
      <path d="M8 50 H92 C92 76 76 92 50 92 S8 76 8 50 Z" fill="#134E4A" />
      <path d="M76 50 H92 C92 76 76 92 50 92 C70 84 76 68 76 50 Z" fill="#0D3B2E" />
      <path d="M20 62 H70" stroke="#A7F3D0" strokeWidth="4" strokeLinecap="round" opacity="0.5" />
    </>
  ),
  noodles: (
    <>
      <path d="M14 46 C14 18 34 34 32 16 M30 46 C30 24 48 32 46 12 M46 46 C46 24 64 32 62 14 M62 46 C62 24 82 34 80 18 M78 46 C78 36 88 36 88 28" fill="none" stroke="#FBBF24" strokeWidth="7" strokeLinecap="round" />
      <path d="M8 46 C16 36 84 36 92 46 Z" fill="#F59E0B" />
      <path d="M8 46 H92 C92 74 76 92 50 92 S8 74 8 46 Z" fill="#EA580C" />
      <path d="M76 46 H92 C92 74 76 92 50 92 C70 84 76 66 76 46 Z" fill="#9A3412" opacity="0.6" />
    </>
  ),
  bread: (
    <>
      <path d="M12 40 C2 22 26 14 50 14 S98 22 88 40 V80 C88 86 84 88 80 88 H20 C16 88 12 86 12 80 Z" fill="#B7793F" />
      <path d="M20 40 C12 28 30 22 50 22 S88 28 80 40 V78 H20 Z" fill="#FBE3BC" />
      <path d="M34 42 L38 44 M58 36 L62 38 M46 58 L50 60 M66 60 L68 64 M32 66 L36 66" stroke="#E0B97D" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  poultry: (
    <>
      <path d="M34 62 L14 82" stroke="#FFF7ED" strokeWidth="11" strokeLinecap="round" />
      <circle cx="9" cy="80" r="8" fill="#FFF7ED" />
      <circle cx="18" cy="90" r="8" fill="#FFF7ED" />
      <path d="M30 66 C24 42 38 12 66 10 C88 10 96 32 88 50 C78 74 50 78 36 72 Z" fill="#D98A4B" />
      <path d="M88 50 C78 74 50 78 36 72 C60 68 82 46 82 18 C92 26 94 38 88 50 Z" fill="#B45F26" />
      <path d="M44 40 C46 30 54 24 62 22" fill="none" stroke="#FCD9B6" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  meat: (
    <>
      <path d="M12 46 C12 22 36 14 58 18 C82 20 94 36 90 54 C86 74 64 70 52 80 C36 92 12 80 12 46 Z" fill="#FECACA" />
      <path d="M20 46 C20 28 38 22 56 26 C76 28 86 38 82 52 C78 64 60 62 48 72 C34 82 20 72 20 46 Z" fill="#DC2626" />
      <circle cx="40" cy="44" r="10" fill="#FFF7ED" />
      <circle cx="40" cy="44" r="5" fill="#E9C9A9" />
      <path d="M58 38 C66 38 72 42 74 48 M42 64 C48 58 56 56 62 54" fill="none" stroke="#FCA5A5" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  fish: (
    <>
      <path d="M66 50 L94 26 C90 42 90 58 94 74 Z" fill="#3B7E96" />
      <path d="M36 32 C46 18 58 18 64 22 L60 38 Z" fill="#3B7E96" />
      <path d="M4 52 C16 30 50 22 78 50 C50 80 16 74 4 52 Z" fill="#60A5BF" />
      <path d="M4 52 C28 62 54 62 78 50 C50 80 16 74 4 52 Z" fill="#BFE0E8" />
      <path d="M28 38 C34 46 34 58 28 66" fill="none" stroke="#2C6478" strokeWidth="3" strokeLinecap="round" />
      <circle cx="18" cy="47" r="4" fill="#111827" />
      <path d="M42 46 C46 50 46 54 42 58 M54 46 C58 50 58 54 54 58" fill="none" stroke="#3B7E96" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  shellfish: (
    <>
      <path d="M70 26 C88 32 94 54 80 72 C66 90 40 90 26 78 L36 66 C48 72 60 68 64 56 C68 46 60 40 48 42 C34 44 20 40 16 28 C34 32 50 18 70 26 Z" fill="#FB7A4B" />
      <path d="M80 72 C66 90 40 90 26 78 L31 72 C48 80 68 76 76 56 C80 46 78 36 74 28 C88 36 92 56 80 72 Z" fill="#D9531E" />
      <path d="M28 78 L8 70 C6 82 12 92 20 94 Z" fill="#D9531E" />
      <path d="M68 42 L84 34 M68 54 L88 56 M60 68 L74 80 M46 72 L48 88" stroke="#FFD7C2" strokeWidth="3" strokeLinecap="round" />
      <path d="M18 28 C12 20 10 12 12 4 M22 26 C22 16 26 10 32 6" fill="none" stroke="#D9531E" strokeWidth="3" strokeLinecap="round" />
      <circle cx="38" cy="33" r="3.5" fill="#111827" />
    </>
  ),
  sauce_bottle: (
    <>
      <path d="M42 16 H58 V34 C58 40 70 42 70 54 V86 C70 92 66 94 62 94 H38 C34 94 30 92 30 86 V54 C30 42 42 40 42 34 Z" fill="#5B2C16" />
      <path d="M58 34 C58 40 70 42 70 54 V86 C70 92 66 94 62 94 H54 C62 80 62 56 52 40 V16 H58 Z" fill="#3B1A0B" />
      <rect x="39" y="6" width="22" height="13" rx="4" fill="#DC2626" />
      <rect x="30" y="58" width="40" height="22" fill="#FAF9F6" />
      <path d="M50 61 C57 68 56 76 50 77 C44 76 43 68 50 61 Z" fill="#8B4A2B" />
    </>
  ),
  oil_bottle: (
    <>
      <path d="M42 14 H58 V30 C58 38 74 40 74 52 V86 C74 92 70 94 66 94 H34 C30 94 26 92 26 86 V52 C26 40 42 38 42 30 Z" fill="#D9F99D" />
      <path d="M26 52 H74 V86 C74 92 70 94 66 94 H34 C30 94 26 92 26 86 Z" fill="#FBBF24" />
      <path d="M62 52 H74 V86 C74 92 70 94 66 94 H56 C64 82 64 66 62 52 Z" fill="#D97706" opacity="0.7" />
      <rect x="39" y="5" width="22" height="12" rx="4" fill="#0D3B2E" />
      <path d="M34 60 V80" stroke="#FEF3C7" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  paste_jar: (
    <>
      <path d="M20 34 H80 V82 C80 90 76 93 70 93 H30 C24 93 20 90 20 82 Z" fill="#B45349" />
      <path d="M68 34 H80 V82 C80 90 76 93 70 93 H58 C70 78 70 54 68 34 Z" fill="#8F3A32" />
      <rect x="16" y="14" width="68" height="20" rx="6" fill="#F59E0B" />
      <rect x="20" y="46" width="60" height="30" fill="#FAF9F6" />
      <path d="M34 62 C40 52 46 70 52 60 S62 56 66 62" fill="none" stroke="#B45349" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  spice_jar: (
    <>
      <path d="M28 32 H72 V84 C72 90 68 93 62 93 H38 C32 93 28 90 28 84 Z" fill="#E8EEE9" />
      <path d="M28 50 H72 V84 C72 90 68 93 62 93 H38 C32 93 28 90 28 84 Z" fill="#EA580C" />
      <path d="M62 50 H72 V84 C72 90 68 93 62 93 H52 C62 82 62 64 62 50 Z" fill="#9A3412" opacity="0.6" />
      <rect x="25" y="10" width="50" height="22" rx="5" fill="#0D3B2E" />
      <path d="M38 17 V25 M50 17 V25 M62 17 V25" stroke="#A7F3D0" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
    </>
  ),
  flour_bag: (
    <>
      <path d="M22 24 C26 20 24 14 22 8 H78 C76 14 74 20 78 24 C86 44 86 72 80 92 H20 C14 72 14 44 22 24 Z" fill="#F5EBDD" />
      <path d="M66 8 H78 C76 14 74 20 78 24 C86 44 86 72 80 92 H62 C74 70 74 36 66 24 Z" fill="#DCC9AE" />
      <path d="M22 24 H78" stroke="#B08968" strokeWidth="4" />
      <path d="M50 80 V46 M50 56 C42 56 38 50 38 44 C46 44 50 50 50 56 Z M50 56 C58 56 62 50 62 44 C54 44 50 50 50 56 Z M50 70 C42 70 38 64 38 58 C46 58 50 64 50 70 Z M50 70 C58 70 62 64 62 58 C54 58 50 64 50 70 Z" fill="#D97706" stroke="#D97706" strokeWidth="2" strokeLinejoin="round" />
    </>
  ),
  milk_cream: (
    <>
      <path d="M26 40 L36 20 H64 L74 40 V92 H26 Z" fill="#FFFFFF" />
      <path d="M62 40 L60 20 H64 L74 40 V92 H62 Z" fill="#CBD8E4" />
      <path d="M26 40 H74 L64 20 H36 Z" fill="#3B82B0" />
      <rect x="34" y="8" width="32" height="13" rx="3" fill="#2C6488" />
      <path d="M26 66 C36 56 44 76 54 66 S68 62 74 66 V92 H26 Z" fill="#60A5C8" />
    </>
  ),
  water_stock: (
    <>
      <path d="M78 36 C96 34 96 70 74 68" fill="none" stroke="#7FB3BF" strokeWidth="7" />
      <path d="M16 20 H80 L74 84 C74 90 68 92 62 92 H34 C28 92 22 90 22 84 Z" fill="#EAF6F8" />
      <path d="M19 46 C32 40 40 52 52 46 S70 42 78 46 L74 84 C74 90 68 92 62 92 H34 C28 92 22 90 22 84 Z" fill="#60B5CC" />
      <path d="M16 20 H80" stroke="#7FB3BF" strokeWidth="6" strokeLinecap="round" />
      <path d="M32 58 L34 80" stroke="#D5F0F6" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  bowl: (
    <>
      <path d="M6 46 H94 C94 72 78 88 50 88 S6 72 6 46 Z" fill="#FFFFFF" />
      <path d="M78 46 H94 C94 72 78 88 50 88 C70 80 78 66 78 46 Z" fill="#DAD6CC" />
      <ellipse cx="50" cy="46" rx="44" ry="13" fill="#EAE3D5" />
      <ellipse cx="50" cy="48" rx="35" ry="8" fill="#CFC5B1" />
      <path d="M36 88 H64 V93 H36 Z" fill="#DAD6CC" />
    </>
  )
};

export const IngredientDrawing = ({ drawing, size, x, y }: IngredientDrawingProps) => {
  return (
    <svg
      x={x}
      y={y}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ display: 'block', flex: 'none' }}
    >
      {drawings[drawing]}
    </svg>
  );
};
