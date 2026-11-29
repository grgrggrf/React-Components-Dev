import http401 from "./mascots/http-401.webp";
import http403 from "./mascots/http-403.webp";
import http404 from "./mascots/http-404.webp";
import http410 from "./mascots/http-410.webp";
import http429 from "./mascots/http-429.webp";
import http500 from "./mascots/http-500.webp";
import http502 from "./mascots/http-502.webp";
import http503 from "./mascots/http-503.webp";
import http504 from "./mascots/http-504.webp";
import failure401 from "./mascots/http-401-failure.webp";
import failure403 from "./mascots/http-403-failure.webp";
import failure404 from "./mascots/http-404-failure.webp";
import failure410 from "./mascots/http-410-failure.webp";
import failure429 from "./mascots/http-429-failure.webp";
import failure502 from "./mascots/http-502-failure.webp";
import failure503 from "./mascots/http-503-failure.webp";

export const cartoonMascots = [
  { name: "status-cartoon-401", label: "钥匙工牌", src: http401, description: "HTTP 401 状态码，登录、身份验证，举着钥匙的蓝色工牌" },
  { name: "status-cartoon-403", label: "守门小锁", src: http403, description: "HTTP 403 状态码，访问受限、权限，手持盾牌的红色挂锁" },
  { name: "status-cartoon-404", label: "寻页猫", src: http404, description: "HTTP 404 状态码，找不到页面，拿放大镜查看文件夹的猫咪" },
  { name: "status-cartoon-410", label: "告别档案盒", src: http410, description: "HTTP 410 状态码，内容下线、归档，挥手送别纸页的档案盒" },
  { name: "status-cartoon-429", label: "沙漏蜗牛", src: http429, description: "HTTP 429 状态码，限流、等待，背着沙漏的小蜗牛" },
  { name: "status-cartoon-500", label: "故障机器人", src: http500, description: "HTTP 500 状态码，服务出错，眼冒圈圈的服务器机器人" },
  { name: "status-cartoon-502", label: "失联插头", src: http502, description: "HTTP 502 状态码，网关连接异常，两只断开连接的网络插头" },
  { name: "status-cartoon-503", label: "维修工具箱", src: http503, description: "HTTP 503 状态码，维护、服务不可用，举着扳手的工具箱" },
  { name: "status-cartoon-504", label: "超时秒表", src: http504, description: "HTTP 504 状态码，网关超时，指针走动的焦急秒表" },
  { name: "status-cartoon-failure-401", label: "核验工牌", src: failure401, description: "HTTP 401 状态码，未登录、身份验证失败，皱眉核对钥匙的工牌" },
  { name: "status-cartoon-failure-403", label: "警戒门锁", src: failure403, description: "HTTP 403 状态码，禁止访问、权限不足，严肃举盾的挂锁" },
  { name: "status-cartoon-failure-404", label: "惊讶寻页猫", src: failure404, description: "HTTP 404 状态码，找不到页面，用放大镜查看空文件夹的小猫" },
  { name: "status-cartoon-failure-410", label: "伤心档案盒", src: failure410, description: "HTTP 410 状态码，内容已移除、资源下线，低头看着纸页飘走的档案盒" },
  { name: "status-cartoon-failure-429", label: "焦急沙漏蜗牛", src: failure429, description: "HTTP 429 状态码，请求过多、限流等待，背着沙漏流汗的蜗牛" },
  { name: "status-cartoon-failure-502", label: "惊慌断线插头", src: failure502, description: "HTTP 502 状态码，网关错误、连接失败，两只惊慌望向对方的断线插头" },
  { name: "status-cartoon-failure-503", label: "专注维修箱", src: failure503, description: "HTTP 503 状态码，服务不可用、系统维护，握紧扳手专注抢修的工具箱" },
] as const;
