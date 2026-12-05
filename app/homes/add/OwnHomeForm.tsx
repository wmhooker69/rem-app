"use client";

import { useActionState } from "react";
import { addOwnHome, type OwnHomeField, type OwnHomeState } from "./actions";
import { SEARCHABLE_STATE_CODES, US_STATES } from "@/lib/states";
import { FieldError } from "@/components/FieldError";
import styles from "./add.module.css";

type Props = { suggestedAddress?: string; defaultState: string };

export function OwnHomeForm({ suggestedAddress, defaultState }: Props) {
  const [state, action, pending] = useActionState<OwnHomeState, FormData>(addOwnHome, {});
  const errors = state.fieldErrors ?? {};
  const errorCount = Object.keys(errors).length;
  const value = (f: OwnHomeField, fallback = "") => state.values?.[f] ?? fallback;
  const invalid = (f: OwnHomeField) =>
    errors[f] ? { "aria-invalid": true, "aria-describedby": `${f}-error` } : {};

  return (
    <form action={action} className={`card ${styles.ownForm}`} noValidate>
      <div className="field">
        <label htmlFor="address">Street address</label>
        <input id="address" name="address" autoComplete="street-address" placeholder="e.g. 123 Main St"
          defaultValue={value("address", suggestedAddress)} required {...invalid("address")} />
        <FieldError field="address" message={errors.address} />
      </div>
      <div className="grid-2">
        <div className="field">
          <label htmlFor="city">City or town</label>
          <input id="city" name="city" autoComplete="address-level2" defaultValue={value("city")} required {...invalid("city")} />
          <FieldError field="city" message={errors.city} />
        </div>
        <div className="field">
          <label htmlFor="state">State</label>
          <select id="state" name="state" defaultValue={value("state", defaultState)} required {...invalid("state")}>
            {US_STATES.map(([code, name]) => (
              <option key={code} value={code} disabled={!SEARCHABLE_STATE_CODES.has(code)}>{name}</option>
            ))}
          </select>
          <FieldError field="state" message={errors.state} />
        </div>
      </div>

      <div className={styles.factsGrid}>
        <div className="field">
          <label htmlFor="price">Price ($)</label>
          <input id="price" name="price" inputMode="numeric" placeholder="e.g. 350,000" defaultValue={value("price")} required {...invalid("price")} />
          <FieldError field="price" message={errors.price} />
        </div>
        <div className="field">
          <label htmlFor="bedrooms">Bedrooms</label>
          <input id="bedrooms" name="bedrooms" inputMode="numeric" placeholder="e.g. 3" defaultValue={value("bedrooms")} required {...invalid("bedrooms")} />
          <FieldError field="bedrooms" message={errors.bedrooms} />
        </div>
        <div className="field">
          <label htmlFor="bathrooms">Bathrooms</label>
          <input id="bathrooms" name="bathrooms" inputMode="decimal" placeholder="e.g. 2.5" defaultValue={value("bathrooms")} required {...invalid("bathrooms")} />
          <FieldError field="bathrooms" message={errors.bathrooms} />
        </div>
      </div>

      <fieldset>
        <legend>More details <span className="muted">(optional)</span></legend>
        <div className={styles.factsGrid}>
          <div className="field">
            <label htmlFor="neighborhood">Neighborhood</label>
            <input id="neighborhood" name="neighborhood" defaultValue={value("neighborhood")} {...invalid("neighborhood")} />
            <FieldError field="neighborhood" message={errors.neighborhood} />
          </div>
          <div className="field">
            <label htmlFor="sqft">Square feet</label>
            <input id="sqft" name="sqft" inputMode="numeric" placeholder="e.g. 1,800" defaultValue={value("sqft")} {...invalid("sqft")} />
            <FieldError field="sqft" message={errors.sqft} />
          </div>
          <div className="field">
            <label htmlFor="lot_acres">Land (acres)</label>
            <input id="lot_acres" name="lot_acres" inputMode="decimal" placeholder="e.g. 0.25" defaultValue={value("lot_acres")} {...invalid("lot_acres")} />
            <FieldError field="lot_acres" message={errors.lot_acres} />
          </div>
        </div>
        <div className="field" style={{ marginTop: 16 }}>
          <label htmlFor="note">Note for Marion</label>
          <textarea id="note" name="note" rows={3} maxLength={1000}
            placeholder="Where did you see it? What caught your eye?"
            defaultValue={value("note")} {...invalid("note")} />
          <FieldError field="note" message={errors.note} />
        </div>
      </fieldset>

      {errorCount > 0 && (
        <p className="error" role="alert">
          {errorCount === 1 ? "Please fix the highlighted field above." : `Please fix the ${errorCount} highlighted fields above.`}
        </p>
      )}
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn btn-gold" disabled={pending}>
        {pending ? "Adding…" : "Add this home"}
      </button>
    </form>
  );
}
