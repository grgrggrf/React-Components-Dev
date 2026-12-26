import { Favorites } from "../../src/uiComponents/Favorites";
import { useTestLibrary } from "./FavoriteData";

export default function Library() {
  const library = useTestLibrary();
  return <Favorites library={library} emptyText="独立收藏夹为空" compact />;
}
