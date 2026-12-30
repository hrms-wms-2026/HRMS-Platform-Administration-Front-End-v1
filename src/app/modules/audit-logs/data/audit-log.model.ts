export interface AuditLogEntry {
  id: string;
  userId: string | null;
  userEmail: string | null;
  userFullName: string | null;
  eventType: string;
  sourceIp: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface SignInEventsPage {
  items: AuditLogEntry[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface SignInEventsQuery {
  page: number;
  pageSize: number;
  eventType?: string;
  /** Part of the admin's name or e-mail, the IP address or the user agent. */
  search?: string;
  from?: Date | null;
  to?: Date | null;
}
