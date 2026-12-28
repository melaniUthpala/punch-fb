import { queryOptions } from "@tanstack/react-query";
import { getAuditLogs, getOwnerData, getStaffData, getWorkspace } from "@/lib/punch.functions";

export const workspaceQueryOptions = queryOptions({
  queryKey: ["workspace"],
  queryFn: () => getWorkspace(),
});

export const ownerDataQueryOptions = queryOptions({
  queryKey: ["owner-data"],
  queryFn: () => getOwnerData(),
});

export const auditLogsQueryOptions = queryOptions({
  queryKey: ["audit-logs"],
  queryFn: () => getAuditLogs(),
});

export const staffDataQueryOptions = queryOptions({
  queryKey: ["staff-data"],
  queryFn: () => getStaffData(),
});
