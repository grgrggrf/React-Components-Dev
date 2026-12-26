import { FavoriteButton } from "../../src/uiComponents/FavoriteButton";
import { useTestLibrary, work } from "./FavoriteData";

export default function Button() {
  const library = useTestLibrary();
  return <FavoriteButton library={library} work={work} icon="bookmark" />;
}
