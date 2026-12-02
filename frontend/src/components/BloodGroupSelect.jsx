// The blood group dropdown. It is used on EVERY page that needs a blood group,
// so the user can never type a wrong value.
import { bloodGroups } from "../services/constants";
import { inputClass } from "./FormField";

// firstOption = text of the empty option, for example "Select Blood Group" or "All Blood Groups"
function BloodGroupSelect({ name, value, onChange, error, firstOption, disabled }) {
  return (
    <select name={name} value={value} onChange={onChange} disabled={disabled} className={inputClass(error)}>
      <option value="">{firstOption || "Select Blood Group"}</option>
      {bloodGroups.map(function (group) {
        return (
          <option key={group} value={group}>
            {group}
          </option>
        );
      })}
    </select>
  );
}


export default BloodGroupSelect;
