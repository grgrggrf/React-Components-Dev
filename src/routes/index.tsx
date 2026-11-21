import { createBrowserRouter } from "react-router";
import App from "../App";
import { showcaseCatalog } from "./showcaseCatalog";

// 各地址使用同一个工作台；/tabs 兼容原有直达地址。
const router = createBrowserRouter(
  showcaseCatalog.flatMap(item =>
    (item.path === "/" ? ["/", "/tabs"] : [item.path]).map(path => ({
      path, handle: item, element: <App />,
    })),
  ),
);

export default router;
