import { useState } from "react";
import { FavoritePicker } from "../../src/uiComponents/FavoritePicker";
import { useTestLibrary, work } from "./FavoriteData";

export default function Picker() {
  const library = useTestLibrary();
  const [open, setOpen] = useState(true);
  return open ? <FavoritePicker library={library} work={work} inline onClose={() => setOpen(false)} />
    : <output>{library.data.entries[0]?.note}</output>;
}
