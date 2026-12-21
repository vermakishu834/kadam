// A new delivery address, as a short staircase: each row starts a little further in, like the login
// form. The rules are the server's (backend/src/schemas/order.js), repeated here so mistakes show
// before anything is sent; the server checks them again anyway.
import Field from '../account/Field.jsx';

export const EMPTY = { name: '', phone: '', line1: '', line2: '', city: '', state: '', pin: '' };

const STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

const need = (label, max) => (v) => (!v.trim() ? `Enter the ${label}.` : v.trim().length > max ? `Keep the ${label} under ${max} letters.` : '');
const RULES = {
  name: need('name', 60),
  phone: (v) => (/^[6-9]\d{9}$/.test(v.trim()) ? '' : 'Enter a 10-digit Indian mobile number.'),
  line1: need('house and street', 120),
  line2: (v) => (v.trim().length > 120 ? 'Keep this line under 120 letters.' : ''),
  city: need('city', 60),
  state: need('state', 40),
  pin: (v) => (/^[1-9]\d{5}$/.test(v.trim()) ? '' : 'Enter a 6-digit PIN code.'),
};

export const addressProblems = (values) =>
  Object.fromEntries(Object.entries(RULES).flatMap(([name, rule]) => (rule(values[name]) ? [[name, rule(values[name])]] : [])));

// rows of the staircase: [field names]
const ROWS = [['name', 'phone'], ['line1'], ['line2'], ['city', 'state', 'pin']];
const FIELDS = {
  name: { label: 'Full name', autoComplete: 'name' },
  phone: { label: 'Mobile number', autoComplete: 'tel-national', inputMode: 'numeric', maxLength: 10, hint: '10 digits, for the delivery person.' },
  line1: { label: 'House and street', autoComplete: 'address-line1' },
  line2: { label: 'Area or landmark (optional)', autoComplete: 'address-line2' },
  city: { label: 'City', autoComplete: 'address-level2' },
  state: { label: 'State', autoComplete: 'address-level1', list: 'kadam-states' },
  pin: { label: 'PIN code', autoComplete: 'postal-code', inputMode: 'numeric', maxLength: 6 },
};

export default function AddressForm({ values, errors, onChange, onBlur }) {
  return (
    <fieldset className="grid gap-5">
      <legend className="sr-only">New address</legend>
      {ROWS.map((row, i) => (
        <div key={row[0]} className={`grid gap-5 ${row.length === 3 ? 'sm:grid-cols-[1fr_1fr_8rem]' : row.length === 2 ? 'sm:grid-cols-2' : ''}`} style={{ marginLeft: `calc(var(--stair) * ${i})` }}>
          {row.map((name) => (
            <Field key={name} name={name} {...FIELDS[name]} value={values[name]} error={errors[name]} onChange={onChange} onBlur={onBlur} />
          ))}
        </div>
      ))}
      <datalist id="kadam-states">
        {STATES.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </fieldset>
  );
}
