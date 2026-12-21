import { useId, useState } from 'react';

// One step of the staircase form: a visible label, a square field, a hint and the error under it.
// Layers, one motion each: .step (its place on the stairs, plain CSS) > .step-rise (entrance)
// > .step-shake (shakes once after an error).
export default function Field({ name, label, hint, error, value, onChange, onBlur, onFocus, type = 'text', ...input }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const isPassword = type === 'password';
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;

  return (
    <div className="step-rise">
      <div className="step-shake">
        <label htmlFor={id} className="block pb-2 text-caption font-bold">
          {label}
        </label>
        <div className="relative">
          <input
            id={id}
            name={name}
            type={isPassword && shown ? 'text' : type}
            value={value}
            onChange={(e) => onChange(name, e.target.value)}
            onBlur={() => onBlur(name)}
            onFocus={onFocus}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`block h-14 w-full rounded-none border-2 bg-surface px-4 text-body text-fg caret-mark ${isPassword ? 'pr-20' : ''} ${error ? 'border-alert' : 'border-fg'}`}
            {...input}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShown((now) => !now)}
              aria-label={shown ? 'Hide password' : 'Show password'}
              className="absolute inset-y-2 right-2 cursor-pointer px-3 text-caption font-bold text-soft hover:text-fg focus-visible:outline-offset-0"
            >
              {shown ? 'Hide' : 'Show'}
            </button>
          )}
        </div>
        {hint && (
          <p id={`${id}-hint`} className="pt-2 text-caption text-soft">
            {hint}
          </p>
        )}
        {error && (
          <p id={`${id}-error`} className="pt-2 text-caption font-bold text-alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
