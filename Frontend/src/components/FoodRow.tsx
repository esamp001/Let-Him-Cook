import type { FoodRowProps } from '../types/interfaces/FoodRowProps';
import { IngredientDrawing } from './IngredientDrawing';

// Places up to three ingredients side by side in a larger drawing.
export const FoodRow = ({ drawings, center, bottom, sizes }: FoodRowProps) => {
  const size = sizes[drawings.length - 1];

  return drawings.map((drawing, index) => (
    <IngredientDrawing
      key={index}
      drawing={drawing}
      x={center + (index - (drawings.length - 1) / 2) * (size + 2) - size / 2}
      y={bottom - size}
      size={size}
    />
  ));
};
