// A form control with a visible label above it. Usage:
//   <Field label="City"><input name="city" ... /></Field>
export default function Field({ label, wide, children }) {
  return (
    <label className={wide ? "field wide" : "field"}>
      <span>{label}</span>
      {children}
    </label>
  );
}
