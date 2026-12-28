import { PRODUCT_UNITS, type ProductUnit } from '@product-scan/shared';

const OPTION_LABELS: Record<ProductUnit, string> = {
  unit: 'Por unidad',
  kg: 'Por kilo',
  '100g': 'Por 100 g',
};

interface UnitPickerProps {
  value: ProductUnit;
  onChange: (unit: ProductUnit) => void;
}

export function UnitPicker({ value, onChange }: UnitPickerProps) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">Cómo se vende</legend>
      <div className="grid grid-cols-3 gap-2">
        {PRODUCT_UNITS.map((unit) => (
          <label
            key={unit}
            className="grid min-h-12 cursor-pointer place-items-center rounded-control border border-accent bg-surface px-1 text-center has-checked:bg-primary has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name="unit"
              value={unit}
              checked={value === unit}
              onChange={() => {
                onChange(unit);
              }}
              className="sr-only"
            />
            {OPTION_LABELS[unit]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
