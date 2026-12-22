import { type Facet, formatNumber, formatPrice, type Range, type RangeFacet, type Selection, type TextFacet } from "@commercus/storefront";
import { useEffect, useState } from "preact/hooks";

interface Props {
  /** The filters to show, from `facetsFor`. */
  facets: Facet[];
  selection: Selection;
  onChange: (selection: Selection) => void;
}

/**
 * The filters beside a product list: a price range, and per property or option checkboxes or a range,
 * whichever it is. On a narrow screen they are behind a "Filters" button.
 */
export default function ProductFilters({ facets, selection, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const active = Object.keys(selection).length;
  const change = (key: string, chosen: string[] | Range | undefined) => {
    const { [key]: _, ...others } = selection;
    onChange(chosen ? { ...others, [key]: chosen } : others);
  };
  return (
    <aside class="filters" aria-label="Filters">
      <button type="button" class="secondary filters-toggle" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>
        Filters{active > 0 && ` (${active})`}
      </button>
      <div id="filters" class={open ? "filters-panel open" : "filters-panel"}>
        {facets.map((facet) =>
          facet.kind === "TEXT" ? (
            <Choices key={facet.key} facet={facet} onChange={(values) => change(facet.key, values)} />
          ) : (
            <Between key={facet.key} facet={facet} onChange={(range) => change(facet.key, range)} />
          ),
        )}
        {active > 0 && (
          <button type="button" class="link" onClick={() => onChange({})}>
            Wis filters
          </button>
        )}
      </div>
    </aside>
  );
}

/** Checkboxes, each with the number of products it would leave. */
function Choices({ facet, onChange }: { facet: TextFacet; onChange: (values: string[] | undefined) => void }) {
  const toggle = (value: string) => {
    const values = facet.values.filter((v) => (v.value === value ? !v.selected : v.selected)).map((v) => v.value);
    onChange(values.length > 0 ? values : undefined);
  };
  return (
    <fieldset>
      <legend>{facet.name}</legend>
      {facet.values.map((v) => (
        <label key={v.value} class="choice">
          <input type="checkbox" checked={v.selected} disabled={v.count === 0 && !v.selected} onChange={() => toggle(v.value)} />
          <span>{v.label}</span> <small>{v.count}</small>
        </label>
      ))}
    </fieldset>
  );
}

/** A step that suits the width of a range: 1 for € 5 to € 40, 0.01 for 1 to 1.5 liter. */
const stepOf = (width: number) => 10 ** Math.floor(Math.log10(width / 20));
const tidy = (number: number) => Number(number.toFixed(6));

/** A range with two handles, and the same two numbers to type. The list follows when a handle is let go. */
function Between({ facet, onChange }: { facet: RangeFacet; onChange: (range: Range | undefined) => void }) {
  const { min, max, selected, name } = facet;
  const step = tidy(stepOf(max - min));
  const lowest = tidy(Math.floor(tidy(min / step)) * step);
  const highest = tidy(Math.ceil(tidy(max / step)) * step);
  const [low, setLow] = useState(selected.min ?? lowest);
  const [high, setHigh] = useState(selected.max ?? highest);
  // The address may change it too: the back button, or "Wis filters".
  useEffect(() => {
    setLow(selected.min ?? lowest);
    setHigh(selected.max ?? highest);
  }, [selected.min, selected.max, lowest, highest]);

  const apply = (from: number, to: number) => {
    setLow(from);
    setHigh(to);
    // At its end a handle limits nothing, so a product without the property is not left out.
    const range: Range = { ...(from > min && { min: from }), ...(to < max && { max: to }) };
    onChange("min" in range || "max" in range ? range : undefined);
  };
  const clamp = (number: number, from: number, to: number) => Math.min(Math.max(number, from), to);
  const read = (event: Event, otherwise: number) => {
    const { value, valueAsNumber } = event.currentTarget as HTMLInputElement;
    return value === "" || Number.isNaN(valueAsNumber) ? otherwise : valueAsNumber;
  };
  const say = (number: number) => (facet.kind === "PRICE" ? formatPrice(number) : formatNumber(number, facet.unit));
  const place = (number: number) => `${((number - lowest) / (highest - lowest)) * 100}%`;

  return (
    <fieldset>
      <legend>{name}</legend>
      <div class="range" style={{ "--from": place(low), "--to": place(high) }}>
        <input
          type="range"
          aria-label={`${name} vanaf`}
          aria-valuetext={say(low)}
          min={lowest}
          max={highest}
          step={step}
          value={low}
          // Both at the right end: this one on top, or it could not be dragged back.
          style={{ zIndex: low > (lowest + highest) / 2 ? 2 : 1 }}
          onInput={(e) => setLow(Math.min(read(e, lowest), high))}
          onChange={(e) => apply(Math.min(read(e, lowest), high), high)}
        />
        <input
          type="range"
          aria-label={`${name} tot en met`}
          aria-valuetext={say(high)}
          min={lowest}
          max={highest}
          step={step}
          value={high}
          onInput={(e) => setHigh(Math.max(read(e, highest), low))}
          onChange={(e) => apply(low, Math.max(read(e, highest), low))}
        />
      </div>
      <div class="range-fields">
        {facet.kind === "PRICE" && "€"}
        <input type="number" aria-label={`${name} vanaf`} step="any" value={low} onChange={(e) => apply(clamp(read(e, lowest), lowest, high), high)} />
        tot
        <input type="number" aria-label={`${name} tot en met`} step="any" value={high} onChange={(e) => apply(low, clamp(read(e, highest), low, highest))} />
        {facet.unit}
      </div>
    </fieldset>
  );
}
