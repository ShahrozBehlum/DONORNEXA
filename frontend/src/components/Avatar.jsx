// Round profile picture. If the donor has no photo, the first letter of the name is shown.
import { fileUrl } from "../services/api";

function Avatar({ photo, name, size }) {
  const sizeClass = size || "h-16 w-16";

  if (photo) {
    return <img src={fileUrl(photo)} alt={"Profile photo of " + name} className={"rounded-full object-cover " + sizeClass} />;
  }

  const firstLetter = name ? name.charAt(0).toUpperCase() : "?";
  return (
    <div className={"flex items-center justify-center rounded-full bg-gold text-2xl font-bold text-ink " + sizeClass} aria-hidden="true">
      {firstLetter}
    </div>
  );
}

export default Avatar;
