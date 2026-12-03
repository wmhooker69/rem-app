"use client";

import { useActionState, useState } from "react";
import { saveCriteria, type CriteriaState } from "./actions";
import { TIMEFRAMES, type SearchCriteria } from "@/lib/types";
import { US_STATES } from "@/lib/states";
import styles from "./criteria.module.css";

/** state → city → neighborhoods, from the listings we have */
export type AreaOptions = Record<string, Record<string, string[]>>;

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

  const num = (v: number | null | undefined) => (v == null ? "" : String(v));

  return (
    <form action={action} className={styles.form} noValidate>
      {/* ---------------- Area ---------------- */}
      <fieldset>
        <legend>Area</legend>
        <div className="field">
          <label htmlFor="state">State</label>
          <select
            id="state"
            name="state"
            value={usState}
            onChange={(e) => {
              setUsState(e.target.value);
              setCities([]);
              setHoods([]);
            }}
          >
            {US_STATES.map(([code, name]) => (
              <option key={code} value={code}>{name}</option>
            ))}
          </select>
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
            placeholder="Other cities, separated by commas"
            defaultValue={otherCities.join(", ")}
          />
          <span className="hint">Choose none to search the whole state.</span>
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
            placeholder="Other neighborhoods, separated by commas"
            defaultValue={otherHoods.join(", ")}
          />
          <span className="hint">Choose none for any neighborhood.</span>
        </div>
      </fieldset>

      {/* ---------------- The home ---------------- */}
      <fieldset>
        <legend>The home</legend>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="min_bedrooms">Bedrooms</label>
            <select id="min_bedrooms" name="min_bedrooms" defaultValue={num(initial?.min_bedrooms)}>
              <option value="">Any</option>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="min_bathrooms">Bathrooms</label>
            <select id="min_bathrooms" name="min_bathrooms" defaultValue={num(initial?.min_bathrooms)}>
              <option value="">Any</option>
              {[1, 1.5, 2, 2.5, 3, 4].map((n) => <option key={n} value={n}>{n}+</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="min_sqft">Min square feet</label>
            <input id="min_sqft" name="min_sqft" inputMode="numeric" placeholder="e.g. 1,500" defaultValue={num(initial?.min_sqft)} />
          </div>
          <div className="field">
            <label htmlFor="max_sqft">Max square feet</label>
            <input id="max_sqft" name="max_sqft" inputMode="numeric" placeholder="No max" defaultValue={num(initial?.max_sqft)} />
          </div>
          <div className="field">
            <label htmlFor="min_lot_acres">Min land (acres)</label>
            <input id="min_lot_acres" name="min_lot_acres" inputMode="decimal" placeholder="e.g. 0.25" defaultValue={num(initial?.min_lot_acres)} />
          </div>
          <div className="field">
            <label htmlFor="max_lot_acres">Max land (acres)</label>
            <input id="max_lot_acres" name="max_lot_acres" inputMode="decimal" placeholder="No max" defaultValue={num(initial?.max_lot_acres)} />
          </div>
        </div>
      </fieldset>

      {/* ---------------- Budget & timing ---------------- */}
      <fieldset>
        <legend>Budget and timing</legend>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="min_price">Min price ($)</label>
            <input id="min_price" name="min_price" inputMode="numeric" placeholder="No min" defaultValue={num(initial?.min_price)} />
          </div>
          <div className="field">
            <label htmlFor="max_price">Max price ($)</label>
            <input id="max_price" name="max_price" inputMode="numeric" placeholder="e.g. 450,000" defaultValue={num(initial?.max_price)} />
          </div>
          <div className="field">
            <label htmlFor="timeframe">When do you plan to buy?</label>
            <select id="timeframe" name="timeframe" defaultValue={initial?.timeframe ?? ""} required>
              <option value="" disabled>Choose one</option>
              {TIMEFRAMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
        </div>
      </fieldset>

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
