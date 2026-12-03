/** An inline error under a form field. Its id is `${field}-error`, which the input names in aria-describedby. */
export function FieldError({ field, message }: { field: string; message?: string }) {
  if (!message) return null;
  return (
    <span id={`${field}-error`} className="field-error">
      {message}
    </span>
  );
}
