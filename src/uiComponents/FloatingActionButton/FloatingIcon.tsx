import {
  CustomerServiceFilled, CustomerServiceOutlined, CustomerServiceTwoTone,
  DownCircleFilled, DownCircleOutlined, DownCircleTwoTone, EditFilled, EditOutlined, EditTwoTone,
  MessageFilled, MessageOutlined, MessageTwoTone, UpCircleFilled, UpCircleTwoTone, VerticalAlignTopOutlined,
} from "@ant-design/icons";

const icons = {
  message: { outlined: MessageOutlined, filled: MessageFilled, twotone: MessageTwoTone },
  service: { outlined: CustomerServiceOutlined, filled: CustomerServiceFilled, twotone: CustomerServiceTwoTone },
  edit: { outlined: EditOutlined, filled: EditFilled, twotone: EditTwoTone },
  down: { outlined: DownCircleOutlined, filled: DownCircleFilled, twotone: DownCircleTwoTone },
  top: { outlined: VerticalAlignTopOutlined, filled: UpCircleFilled, twotone: UpCircleTwoTone },
};
export type FloatingIconName = keyof typeof icons;
export type FloatingIconStyle = keyof typeof icons.message;

export function FloatingIcon({ name, variant = "outlined", secondaryColor = "#93c5fd" }: {
  name: FloatingIconName; variant?: FloatingIconStyle; secondaryColor?: string;
}) {
  const Icon = icons[name][variant];
  return variant === "twotone" ? <Icon aria-hidden twoToneColor={["currentColor", secondaryColor]} /> : <Icon aria-hidden />;
}
