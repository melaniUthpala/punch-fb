import { queryOptions } from "@tanstack/react-query";
import { getOwnerData, getStaffData, getWorkspace } from "@/lib/punch.functions";

export const workspaceQueryOptions = queryOptions({
  queryKey: ["workspace"],
  queryFn: () => getWorkspace(),
});

export const ownerDataQueryOptions = queryOptions({
  queryKey: ["owner-data"],
  queryFn: () => getOwnerData(),
});

export const staffDataQueryOptions = queryOptions({
  queryKey: ["staff-data"],
  queryFn: () => getStaffData(),
});
