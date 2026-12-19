import { useEffect, useState, type ImgHTMLAttributes, type ReactNode } from "react";
import { useRequest } from "./context";

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  operation: string;
  fallback: (retry: () => void) => ReactNode;
};

export function ResourceImage({ operation, fallback, ...props }: Props) {
  const run = useRequest();
  const [revision, setRevision] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (failed || loaded || props.loading === "lazy") return;
    const timer = setTimeout(() => setFailed(true), 20000);
    return () => clearTimeout(timer);
  }, [failed, loaded, props.loading, revision]);
  if (failed && !loaded)
    return fallback(() => {
      setRevision((n) => n + 1);
      setFailed(false);
    });
  return (
    <img
      {...props}
      key={revision}
      onError={() => setFailed(true)}
      onLoad={(event) => {
        const image = event.currentTarget;
        if (props.loading === "lazy" || image.closest(".slick-cloned")) {
          setLoaded(true);
          return;
        }
        void run(operation, () => true, { read: true }).then(
          () => {
            if (image.isConnected) setLoaded(true);
          },
          () => {
            if (image.isConnected) setFailed(true);
          },
        );
      }}
    />
  );
}
