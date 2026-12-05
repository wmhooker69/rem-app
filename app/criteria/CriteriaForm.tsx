"use client";

import { useActionState, useState } from "react";
import { saveCriteria, type CriteriaField, type CriteriaState } from "./actions";
import { TIMEFRAMES, type SearchCriteria } from "@/lib/types";
import { SEARCHABLE_STATE_CODES, US_STATES } from "@/lib/states";
import { FieldError } from "@/components/FieldError";
import styles from "./criteria.module.css";

/** state → city → neighborhoods, from the listings we have */
export type AreaOptions = Record<string, Record<string, string[]>>;

const BED_STEPS = [1, 2, 3, 4, 5, 6];
const BATH_STEPS = [1, 1.5, 2, 2.5, 3, 4];
const SQFT_STEPS = [1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000];
const PRICE_STEPS = [
  100_000, 150_000, 200_000, 250_000, 300_000, 350_000, 400_000, 450_000,
  500_000, 600_000, 700_000, 800_000, 900_000, 1_000_000,
];

type Props = { initial: SearchCriteria | null; areas: AreaOptions };

export function CriteriaForm({ initial, areas }: Props) {
  const [state, action, pending] = useActionState<CriteriaState, FormData>(saveCriteria, {});
  const [usState, setUsState] = useState(initial?.state ?? Object.keys(areas)[0] ?? "NC");
  const cityOptions = areas[usState] ?? {};
  const knownCities = Object.keys(cityOptions).sort();

  const [cities, setCities] = useState<string[]>(
    (initial?.cities ?? []).filter((c) => knownCities.includes(c)),
  );
  const [hoods, setHoods] = useState<string[]>(initial?.neighborhoods ?? []);

  // Neighborhood choices follow the chosen cities.
  const hoodChoices = [...new Set(cities.flatMap((c) => cityOptions[c] ?? []))].sort();
  // Saved extras only belong to the saved state; switching state starts fresh.
  const sameState = usState === initial?.state;
  const otherCities = sameState ? (initial?.cities ?? []).filter((c) => !knownCities.includes(c)) : [];
  const otherHoods = sameState ? (initial?.neighborhoods ?? []).filter((h) => !hoodChoices.includes(h)) : [];

  function toggle(list: string[], setList: (v: string[]) => void, value: string) {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  const errors = state.fieldErrors ?? {};
  const errorCount = Object.keys(errors).length;
  /** The value to show: what was just typed (after a failed save), else what's saved. */
  const value = (field: CriteriaField) =>
    state.values?.[field] ?? (initial?.[field] == null ? "" : String(initial[field]));
  /** Props that tie a field to its inline error for screen readers. */
  const invalid = (field: CriteriaField) =>
    errors[field] ? { "aria-invalid": true, "aria-describedby": `${field}-error` } : {};

  return (
    <form action={action} className={styles.form} noValidate>
      {/* ---------------- Location ---------------- */}
      <fieldset>
        <legend>Location</legend>
        <div className="field">
          <label htmlFor="state">State</label>
          <select
            id="state"
            name="state"
            {...invalid("state")}
            value={usState}
            onChange={(e) => {
              setUsState(e.target.value);
              setCities([]);
              setHoods([]);
            }}
          >
            {US_STATES.map(([code, name]) => (
              <option key={code} value={code} disabled={!SEARCHABLE_STATE_CODES.has(code)}>{name}</option>
            ))}
          </select>
          <span className="hint">Marion lists homes in North Carolina.</span>
          <FieldError field="state" message={errors.state} />
        </div>

        <div className="field">
          <span className={styles.label} id="cities-label">Cities</span>
          {knownCities.length > 0 && (
            <div className={styles.chips} role="group" aria-labelledby="cities-label">
              {knownCities.map((city) => (
                <label key={city} className={styles.chip}>
                  <input
                    type="checkbox"
                    name="cities"
                    value={city}
                    checked={cities.includes(city)}
                    onChange={() => toggle(cities, setCities, city)}
                  />
                  {city}
                </label>
              ))}
            </div>
          )}
          <input
            key={`cities-${usState}`}
            name="cities"
            aria-label="Other cities"
            placeholder="Leave blank to see all cities"
            defaultValue={otherCities.join(", ")}
          />
          <span className="hint">Add any others, separated by commas.</span>
        </div>

        <div className="field">
          <span className={styles.label} id="hoods-label">Neighborhoods</span>
          {hoodChoices.length > 0 ? (
            <div className={styles.chips} role="group" aria-labelledby="hoods-label">
              {hoodChoices.map((hood) => (
                <label key={hood} className={styles.chip}>
                  <input
                    type="checkbox"
                    name="neighborhoods"
                    value={hood}
                    checked={hoods.includes(hood)}
                    onChange={() => toggle(hoods, setHoods, hood)}
                  />
                  {hood}
                </label>
              ))}
            </div>
          ) : (
            <span className="hint">Pick a city above to see its neighborhoods.</span>
          )}
          <input
            key={`hoods-${usState}`}
            name="neighborhoods"
            aria-label="Other neighborhoods"
            placeholder="Leave blank to see all neighborhoods"
            defaultValue={otherHoods.join(", ")}
          />
          <span className="hint">Add any others, separated by commas.</span>
        </div>
      </fieldset>

      {/* ---------------- Living Space ---------------- */}
      <fieldset>
        <legend>Living Space</legend>
        <div className="grid-2">
          <div className="field">
            <span className={styles.label} id="beds-label">Bedrooms</span>
            <div className={styles.minmax} role="group" aria-labelledby="beds-label">
              <select aria-label="Minimum bedrooms" name="min_bedrooms" defaultValue={value("min_bedrooms")} {...invalid("min_bedrooms")}>
                <option value="">No min</option>
                {BED_STEPS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <span className={styles.toSep} aria-hidden="true">to</span>
              <select aria-label="Maximum bedrooms" name="max_bedrooms" defaultValue={value("max_bedrooms")} {...invalid("max_bedrooms")}>
                <option value="">No max</option>
                {BED_STEPS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <FieldError field="max_bedrooms" message={errors.max_bedrooms} />
          </div>
          <div className="field">
            <span className={styles.label} id="baths-label">Bathrooms</span>
            <div className={styles.minmax} role="group" aria-labelledby="baths-label">
              <select aria-label="Minimum bathrooms" name="min_bathrooms" defaultValue={value("min_bathrooms")} {...invalid("min_bathrooms")}>
                <option value="">No min</option>
                {BATH_STEPS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <span className={styles.toSep} aria-hidden="true">to</span>
              <select aria-label="Maximum bathrooms" name="max_bathrooms" defaultValue={value("max_bathrooms")} {...invalid("max_bathrooms")}>
                <option value="">No max</option>
                {BATH_STEPS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <FieldError field="max_bathrooms" message={errors.max_bathrooms} />
          </div>
        </div>
        <div className="field">
          <span className={styles.label} id="sqft-label">Square Footage Range</span>
          <div className={styles.minmax} role="group" aria-labelledby="sqft-label">
            <select aria-label="Minimum square feet" name="min_sqft" defaultValue={value("min_sqft")} {...invalid("min_sqft")}>
              <option value="">No min</option>
              {SQFT_STEPS.map((n) => <option key={n} value={n}>{n.toLocaleString()}</option>)}
            </select>
            <span className={styles.toSep} aria-hidden="true">to</span>
            <select aria-label="Maximum square feet" name="max_sqft" defaultValue={value("max_sqft")} {...invalid("max_sqft")}>
              <option value="">No max</option>
              {SQFT_STEPS.map((n) => <option key={n} value={n}>{n.toLocaleString()}</option>)}
            </select>
          </div>
          <FieldError field="max_sqft" message={errors.max_sqft} />
        </div>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="min_lot_acres">Min land (acres)</label>
            <input id="min_lot_acres" name="min_lot_acres" inputMode="decimal" placeholder="e.g. 0.25" defaultValue={value("min_lot_acres")} {...invalid("min_lot_acres")} />
            <FieldError field="min_lot_acres" message={errors.min_lot_acres} />
          </div>
          <div className="field">
            <label htmlFor="max_lot_acres">Max land (acres)</label>
            <input id="max_lot_acres" name="max_lot_acres" inputMode="decimal" placeholder="No max" defaultValue={value("max_lot_acres")} {...invalid("max_lot_acres")} />
            <FieldError field="max_lot_acres" message={errors.max_lot_acres} />
          </div>
        </div>
      </fieldset>

      {/* ---------------- Budget & Timing ---------------- */}
      <fieldset>
        <legend>Budget and Timing</legend>
        <div className="field">
          <span className={styles.label} id="price-label">Price Range</span>
          <div className={styles.minmax} role="group" aria-labelledby="price-label">
            <select aria-label="Minimum price" name="min_price" defaultValue={value("min_price")} {...invalid("min_price")}>
              <option value="">No min</option>
              {PRICE_STEPS.map((n) => <option key={n} value={n}>${n.toLocaleString()}</option>)}
            </select>
            <span className={styles.toSep} aria-hidden="true">to</span>
            <select aria-label="Maximum price" name="max_price" defaultValue={value("max_price")} {...invalid("max_price")}>
              <option value="">No budget</option>
              {PRICE_STEPS.map((n) => <option key={n} value={n}>${n.toLocaleString()}</option>)}
            </select>
          </div>
          <FieldError field="min_price" message={errors.min_price} />
          <FieldError field="max_price" message={errors.max_price} />
        </div>
        <div className="field">
          <label htmlFor="timeframe">When do you plan to buy?</label>
          <select id="timeframe" name="timeframe" defaultValue={value("timeframe")} required {...invalid("timeframe")}>
            {TIMEFRAMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <FieldError field="timeframe" message={errors.timeframe} />
        </div>
      </fieldset>

      {errorCount > 0 && (
        <p className="error" role="alert">
          Please fix the {errorCount === 1 ? "highlighted field" : `${errorCount} highlighted fields`} above.
        </p>
      )}
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div>
        <button className="btn" disabled={pending}>
          {pending
            ? "Saving…"
            : initial
              ? "Save changes"
              : "Save and show me homes"}
        </button>
      </div>
    </form>
  );
}
