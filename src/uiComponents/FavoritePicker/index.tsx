import { PickerPanel, type PickerProps } from "../../shared/favorites/Editors";
import { theme } from "../../shared/favorites/Parts";
import s from "../../shared/favorites/favorites.module.css";

export type FavoritePickerProps = PickerProps;

export function FavoritePicker(props: FavoritePickerProps) {
  const { library, work } = props;
  const ready = !library.loading && !library.loadError;
  return <div className={s.root} style={theme(props)}>
    <PickerPanel key={JSON.stringify([work.id, ready])} {...props} />
  </div>;
}
