// A label + input wrapper that shows the error message under the field.
// Usage:  <FormField label="Email" error={errors.email}> <input ... /> </FormField>

// Tailwind classes for inputs, selects and textareas (red border when there is an error)
export function inputClass(error) {
  const base =
    "w-full rounded-lg border bg-white px-3 py-2.5 text-ink placeholder-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/40 disabled:bg-mist";
  if (error) {
    return base + " border-red-500";
  }
  return base + " border-gray-300";
}

function FormField({ label, error, required, hint, children }) {
  return (
    <div>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-ink">
          {label}
          {required && <span className="text-red-600"> *</span>}
        </span>
        {children}
      </label>
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && (
        <p className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default FormField;
