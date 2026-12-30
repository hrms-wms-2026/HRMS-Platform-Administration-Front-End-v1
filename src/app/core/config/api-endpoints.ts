export const API_ENDPOINTS = {
  auth: {
    login: '/auth/login',
    logout: '/auth/logout',
    context: '/auth/me',
    mfaEnable: '/auth/mfa/enable',
    mfaConfirmSetup: '/auth/mfa/confirm-setup',
    mfaVerify: '/auth/mfa/verify',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
    acceptInvite: '/auth/accept-invite',
  },
  platformUsers: {
    list: '/platform-access/users',
    invite: '/platform-access/users/invite',
    revokeInvite: (platformUserId: string) => `/platform-access/users/${platformUserId}/revoke-invite`,
    byId: (platformUserId: string) => `/platform-access/users/${platformUserId}`,
    updateRoles: (platformUserId: string) => `/platform-access/users/${platformUserId}/roles`,
    resetMfa: (platformUserId: string) => `/platform-access/users/${platformUserId}/mfa/reset`,
    sessions: {
      list: (platformUserId: string) => `/platform-access/users/${platformUserId}/sessions`,
      revoke: (platformUserId: string, sessionId: string) =>
        `/platform-access/users/${platformUserId}/sessions/${sessionId}/revoke`,
      revokeAll: (platformUserId: string) => `/platform-access/users/${platformUserId}/sessions/revoke-all`,
    },
  },
  platformRoles: {
    list: '/platform-access/roles',
  },
  tenants: {
    list: '/tenants',
    byId: (id: string) => `/tenants/${id}`,
    update: (id: string) => `/tenants/${id}`,
    status: (id: string) => `/tenants/${id}/status`,
    validate: '/tenants/validate',
    provisioningSummary: (id: string) => `/tenants/${id}/provisioning-summary`,
    confirmProvisioning: (id: string) => `/tenants/${id}/provision/confirm`,
    inviteAdmin: (id: string) => `/tenants/${id}/invite-admin`,
    rateLimits: (id: string) => `/tenants/${id}/rate-limits`,
    roles: {
      list: (tenantId: string) => `/tenants/${tenantId}/roles`,
      create: (tenantId: string) => `/tenants/${tenantId}/roles`,
      updatePermissions: (tenantId: string, roleId: string) =>
        `/tenants/${tenantId}/roles/${roleId}/permissions`,
    },
    roleTemplates: {
      apply: (tenantId: string, templateId: string) =>
        `/tenants/${tenantId}/role-templates/${templateId}/apply`,
    },
    permissions: {
      catalog: (tenantId: string) => `/tenants/${tenantId}/permissions/catalog`,
    },
    sessions: {
      list: (tenantId: string) => `/tenants/${tenantId}/sessions`,
      revoke: (tenantId: string, sessionId: string) => `/tenants/${tenantId}/sessions/${sessionId}/revoke`,
    },
    auditLog: {
      list: (tenantId: string) => `/tenants/${tenantId}/audit-log`,
      export: (tenantId: string) => `/tenants/${tenantId}/audit-log/export`,
    },
  },
  tenantSubscriptions: {
    get: (tenantId: string) => `/tenants/${tenantId}/subscription`,
    update: (tenantId: string) => `/tenants/${tenantId}/subscription`,
  },
  roles: {
    list: '/platform-access/roles',
    byId: (id: string) => `/platform-access/roles/${id}`,
    permissions: '/platform-access/permissions',
    updatePermissions: (id: string) => `/platform-access/roles/${id}/permissions`,
  },
  subscriptionPlans: {
    list: '/subscription-plans',
    byId: (id: string) => `/subscription-plans/${id}`,
    create: '/subscription-plans',
    update: (id: string) => `/subscription-plans/${id}`,
    archive: (id: string) => `/subscription-plans/${id}`,
    rateLimits: (id: string) => `/subscription-plans/${id}/rate-limits`,
  },
  invoices: {
    list: '/invoices',
    byId: (id: string) => `/invoices/${id}`,
    listByTenant: (tenantId: string) => `/tenants/${tenantId}/invoices`,
    create: '/invoices',
    markPaid: (id: string) => `/invoices/${id}/mark-paid`,
    void: (id: string) => `/invoices/${id}/void`,
    resendEmail: (id: string) => `/invoices/${id}/resend-email`,
  },
  moduleCatalog: {
    list: '/modules/catalog',
    byId: (moduleKey: string) => `/modules/catalog/${moduleKey}`,
    features: (moduleKey: string) => `/modules/catalog/${moduleKey}/features`,
    permissions: (moduleKey: string) => `/modules/catalog/${moduleKey}/permissions`,
  },
  roleTemplates: {
    list: '/role-templates',
    create: '/role-templates',
    update: (id: string) => `/role-templates/${id}`,
  },
  legalDocuments: {
    list: '/legal-document-versions',
    byId: (id: string) => `/legal-document-versions/${id}`,
    create: '/legal-document-versions',
    update: (id: string) => `/legal-document-versions/${id}`,
    publish: (id: string) => `/legal-document-versions/${id}/publish`,
    archive: (id: string) => `/legal-document-versions/${id}/archive`,
  },
  complianceEvidence: {
    acceptances: '/compliance/acceptances',
    exportAcceptances: '/compliance/acceptances/export',
    monitoringConsents: '/compliance/monitoring-consents',
    exportMonitoringConsents: '/compliance/monitoring-consents/export',
  },
  notificationEvents: {
    list: '/notification-events',
  },
  notificationTemplates: {
    list: '/notification-templates',
    byId: (id: string) => `/notification-templates/${id}`,
    draft: (id: string) => `/notification-templates/${id}/draft`,
    preview: (id: string) => `/notification-templates/${id}/preview`,
    publish: (id: string) => `/notification-templates/${id}/publish`,
    restore: (id: string, versionId: string) => `/notification-templates/${id}/versions/${versionId}/restore`,
    test: (id: string) => `/notification-templates/${id}/test`,
  },
  configurationTemplates: {
    list: '/configuration-templates',
    byId: (id: string) => `/configuration-templates/${id}`,
    create: '/configuration-templates',
    update: (id: string) => `/configuration-templates/${id}`,
    deactivate: (id: string) => `/configuration-templates/${id}`,
    clone: (id: string) => `/configuration-templates/${id}/clone`,
  },
  tenantConfigurationTemplates: {
    apply: (tenantId: string, templateId: string) =>
      `/tenants/${tenantId}/configuration-templates/${templateId}/apply`,
  },
  auditLogs: {
    adminActions: '/audit-logs',
    signInEvents: '/audit-logs/sign-in-events',
    exportAdminActions: '/audit-logs/export',
    exportSignInEvents: '/audit-logs/sign-in-events/export',
  },
  trayReleases: {
    list: '/tray-releases',
    create: '/tray-releases',
    update: (id: string) => `/tray-releases/${id}`,
  },
  appCatalog: {
    list: '/app-catalog',
    byId: (id: string) => `/app-catalog/${id}`,
    logo: (id: string) => `/app-catalog/${id}/logo`,
  },
  systemConfig: {
    rateLimits: {
      list: '/system-config/rate-limits',
      changes: '/system-config/rate-limits/changes',
      byName: (limitName: string) => `/system-config/rate-limits/${limitName}`,
    },
    oauthApps: {
      list: '/system-config/oauth-apps',
      byId: (provider: string) => `/system-config/oauth-apps/${provider}`,
      configure: (provider: string) => `/system-config/oauth-apps/${provider}`,
      rotateSecret: (provider: string) => `/system-config/oauth-apps/${provider}/rotate-secret`,
      activate: (provider: string) => `/system-config/oauth-apps/${provider}/activate`,
      deactivate: (provider: string) => `/system-config/oauth-apps/${provider}/deactivate`,
      validateConfig: (provider: string) => `/system-config/oauth-apps/${provider}/validate-config`,
    },
    serviceKeys: {
      list: '/system-config/service-keys',
      providers: '/system-config/service-key-providers',
      create: '/system-config/service-keys',
      update: (serviceKey: string) => `/system-config/service-keys/${serviceKey}`,
      rotateKey: (serviceKey: string) => `/system-config/service-keys/${serviceKey}/rotate-key`,
      verify: (serviceKey: string) => `/system-config/service-keys/${serviceKey}/verify`,
      activate: (serviceKey: string) => `/system-config/service-keys/${serviceKey}/activate`,
      deactivate: (serviceKey: string) => `/system-config/service-keys/${serviceKey}/deactivate`,
    },
    providers: {
      list: '/system-config/providers',
    },
    integrations: {
      list: '/system-config/integrations',
      byKey: (integrationKey: string) => `/system-config/integrations/${integrationKey}`,
      create: '/system-config/integrations',
      update: (integrationKey: string) => `/system-config/integrations/${integrationKey}`,
      activate: (integrationKey: string) => `/system-config/integrations/${integrationKey}/activate`,
      deactivate: (integrationKey: string) => `/system-config/integrations/${integrationKey}/deactivate`,
      linkModule: (integrationKey: string, moduleKey: string) =>
        `/system-config/integrations/${integrationKey}/modules/${moduleKey}`,
      unlinkModule: (integrationKey: string, moduleKey: string) =>
        `/system-config/integrations/${integrationKey}/modules/${moduleKey}`,
    },
    paymentGateways: {
      list: '/system-config/payment-gateways',
      providers: '/system-config/payment-gateway-providers',
      verify: '/system-config/payment-gateways/verify',
      create: '/system-config/payment-gateways',
      update: (id: string) => `/system-config/payment-gateways/${id}`,
      rotateCredentials: (id: string) => `/system-config/payment-gateways/${id}/credentials/rotate`,
      resolve: '/payment-gateways/resolve',
    },
    tenantIntegrations: {
      list: '/system-config/tenant-integrations',
      byId: (id: string) => `/system-config/tenant-integrations/${id}`,
      disconnect: (id: string) => `/system-config/tenant-integrations/${id}/disconnect`,
    },
  },
  support: {
    announcements: {
      list: '/support/announcements',
      create: '/support/announcements',
      byId: (announcementId: string) => `/support/announcements/${announcementId}`,
      publish: (announcementId: string) => `/support/announcements/${announcementId}/publish`,
      unpublish: (announcementId: string) => `/support/announcements/${announcementId}/unpublish`,
      active: '/announcements/active',
    },
    tickets: {
      list: '/support/tickets',
      byId: (ticketId: string) => `/support/tickets/${ticketId}`,
      update: (ticketId: string) => `/support/tickets/${ticketId}`,
      create: '/support/tickets',
      updateStatus: (ticketId: string) => `/support/tickets/${ticketId}/status`,
      assign: (ticketId: string) => `/support/tickets/${ticketId}/assignee`,
      addComment: (ticketId: string) => `/support/tickets/${ticketId}/comments`,
      uploadAttachment: (ticketId: string) => `/support/tickets/${ticketId}/attachments`,
      attachmentDownloadUrl: (ticketId: string, attachmentId: string) =>
        `/support/tickets/${ticketId}/attachments/${attachmentId}/download-url`,
    },
    assignees: '/support/assignees',
    summary: '/support/summary',
  },
  logs: {
    create: '/logs',
  },
  reference: {
    countryDefaults: (countryCode: string) => `/reference/countries/${countryCode}/defaults`,
  },
} as const;
