import { createContext, useContext } from "react";
import { runRequest } from "../../utils/network/request";

export const RequestContext = createContext(runRequest);
export function useRequest() {
  return useContext(RequestContext);
}
