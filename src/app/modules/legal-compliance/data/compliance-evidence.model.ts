/** One recorded answer to a legal document. Names are null when the user was deleted; the ids always stay. */
export interface LegalAcceptance {
  id: string;
  decidedAt: string;
  tenantId: string;
  tenantName: string | null;
  userId: string;
  userName: string | null;
  userEmail: string | null;
  documentType: string;
  documentVersion: string;
  decision: string;
  required: boolean;
  ipAddress: string | null;
  userAgent: string | null;
  source: string;
}

/** One time an employee agreed to the tray monitoring notice, with what they allowed at that moment. */
export interface MonitoringConsent {
  id: string;
  acceptedAt: string;
  tenantId: string;
  tenantName: string | null;
  employeeId: string;
  employeeNumber: string | null;
  employeeName: string | null;
  employeeEmail: string | null;
  deviceRegistrationId: string;
  deviceName: string | null;
  deviceOs: string | null;
  screenMonitoring: boolean;
  appTracking: boolean;
  locationAccess: boolean;
  cameraAccess: boolean;
  notifications: boolean;
  keyboardMouse: boolean;
}

export interface EvidencePage<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface EvidenceFilters {
  tenantId?: string;
  search?: string;
  documentType?: string;
  documentVersion?: string;
  from?: Date | null;
  to?: Date | null;
}

export interface EvidenceQuery extends EvidenceFilters {
  page: number;
  pageSize: number;
}

const CONSENT_PERMISSIONS: { key: keyof MonitoringConsent; label: string }[] = [
  { key: 'screenMonitoring', label: 'Screen' },
  { key: 'appTracking', label: 'Apps' },
  { key: 'keyboardMouse', label: 'Keyboard and mouse' },
  { key: 'cameraAccess', label: 'Camera' },
  { key: 'locationAccess', label: 'Location' },
  { key: 'notifications', label: 'Notifications' },
];

/** What the employee allowed, for example "Screen, Apps, Camera". */
export function allowedPermissionsLabel(consent: MonitoringConsent): string {
  const allowed = CONSENT_PERMISSIONS.filter((permission) => consent[permission.key] === true);
  return allowed.length === 0 ? 'Nothing' : allowed.map((permission) => permission.label).join(', ');
}
