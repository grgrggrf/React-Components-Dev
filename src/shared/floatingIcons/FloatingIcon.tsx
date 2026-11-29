import {
  CustomerServiceFilled, CustomerServiceOutlined, CustomerServiceTwoTone,
  DownCircleFilled, DownCircleOutlined, DownCircleTwoTone, EditFilled, EditOutlined, EditTwoTone,
  MessageFilled, MessageOutlined, MessageTwoTone, UpCircleFilled, UpCircleTwoTone, VerticalAlignTopOutlined,
} from "@ant-design/icons";
import styles from "./FloatingIcon.module.css";

const icons = {
  message: { outlined: MessageOutlined, filled: MessageFilled, twotone: MessageTwoTone },
  service: { outlined: CustomerServiceOutlined, filled: CustomerServiceFilled, twotone: CustomerServiceTwoTone },
  edit: { outlined: EditOutlined, filled: EditFilled, twotone: EditTwoTone },
  down: { outlined: DownCircleOutlined, filled: DownCircleFilled, twotone: DownCircleTwoTone },
  top: { outlined: VerticalAlignTopOutlined, filled: UpCircleFilled, twotone: UpCircleTwoTone },
};
export type FloatingIconName = keyof typeof icons;
export type FloatingIconStyle = keyof typeof icons.message;

export function FloatingIcon({ name, variant = "outlined", secondaryColor = "#93c5fd", pulse = false }: {
  name: FloatingIconName; variant?: FloatingIconStyle; secondaryColor?: string; pulse?: boolean;
}) {
  const Icon = icons[name][variant];
  return <Icon aria-hidden className={pulse ? styles.pulse : undefined}
    twoToneColor={variant === "twotone" ? ["currentColor", secondaryColor] : undefined} />;
}
