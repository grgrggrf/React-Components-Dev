import { useEffect, useRef } from "react";
import type { ButtonHTMLAttributes } from "react";
import { IconGlyph } from "../icons/IconGlyph";
import type { CommonIconName } from "../icons/commonIconCatalog";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import type { ChatMessage } from "./types";

export function IconButton({
  name,
  label,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { name: CommonIconName; label: string }) {
  return (
    <button type="button" aria-label={label} title={label} className={"chat-icon " + className} {...rest}>
      <IconGlyph name={name} size={17} />
    </button>
  );
}

export function Face({ name, icon, online }: { name: string; icon?: CommonIconName; online?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={"chat-face" + (online ? " is-online" : "")}
      data-tone={(name.codePointAt(0) ?? 0) % 5}
    >
      {icon ? <IconGlyph name={icon} size={19} /> : Array.from(name)[0]}
    </span>
  );
}

function Poster() {
  return (
    <span className="print" role="img" aria-label="海岸来信，落日下的灯塔">
      <span className="sun" />
      <span className="cloud" />
      <span className="range" />
      <span className="sea">
        {Array.from({ length: 48 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 57.87) % 100) + "%",
              top: ((i * i * 5.11) % 99) + "%",
              width: 1 + ((i * 4.3) % 8) + "%",
              opacity: 0.18 + ((i * 0.33) % 0.65),
            }}
          />
        ))}
      </span>
      <span className="tower" />
      <span className="lamp" />
      <span className="cape" />
      <span className="rock" />
      <span className="bird" style={{ top: "23%", left: "49%" }} />
      <span className="bird" style={{ top: "32%", left: "52%" }} />
      <span className="shade" />
      <span className="letter">海岸来信</span>
      <span className="en">COASTAL LETTERS</span>
    </span>
  );
}

function LocalPhoto({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img ref={image} alt={file.name} />;
}

export function Attachment({ item }: { item: ChatMessage }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { file, attachment, cover } = item;
  const url = resolveHttpUrl(attachment?.url);
  const graphic = cover ? (
    <Poster />
  ) : file && /^image\/(png|gif|webp|jpeg|avif)$/i.test(file.type) ? (
    <LocalPhoto file={file} />
  ) : attachment?.image && url ? (
    <img src={url} alt={attachment.name} loading="lazy" referrerPolicy="no-referrer" />
  ) : null;
  if (graphic)
    return (
      <>
        <button
          type="button"
          className="chat-photo"
          aria-label="放大图片"
          onClick={() => dialog.current?.showModal()}
        >
          {graphic}
        </button>
        <dialog
          className="chat-zoom"
          aria-label="图片预览"
          ref={dialog}
          onClick={() => dialog.current?.close()}
        >
          <IconButton name="close" label="关闭图片" />
          {graphic}
        </dialog>
      </>
    );
  if (!file && !attachment) return null;
  const content = (
    <>
      <IconGlyph name="file" size={18} />
      {file?.name ?? attachment?.name}
    </>
  );
  return url ? (
    <a className="chat-file" href={url} rel="noopener noreferrer" target="_blank">
      {content}
    </a>
  ) : (
    <span className="chat-file">{content}</span>
  );
}
