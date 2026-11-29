import { createBrowserRouter, Navigate, type RouteObject } from "react-router";
import App from "../App";
import RouteErrorPage from "./RouteErrorPage";
import { showcaseCatalog } from "./showcaseCatalog";

// 各地址使用同一个工作台；/tabs 兼容原有直达地址。
const routes: RouteObject[] = showcaseCatalog.flatMap(item =>
  (item.path === "/" ? ["/", "/tabs"] : [item.path]).map(path => ({
    path, handle: item, element: <App />,
  })),
);

if (!showcaseCatalog.some(item => item.path === "/")) {
  const first = showcaseCatalog[0];
  routes.push({
    index: true,
    element: first ? <Navigate to={first.path} replace /> : <main>当前没有组件调试页。</main>,
  });
}

const router = createBrowserRouter([{ path: "/", ErrorBoundary: RouteErrorPage, children: routes }]);

export default router;
