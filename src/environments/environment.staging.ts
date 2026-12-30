import { buildAdminApiUrl, buildAdminWsUrl } from './environment-url.helper';

const { protocol, hostname } = window.location;

export const environment = {
  production: false,
  apiUrl: buildAdminApiUrl(protocol, hostname),
  wsUrl: buildAdminWsUrl(protocol, hostname),
  enableDebugLogs: true,
  appName: 'Platform Administration (Staging)',
};
