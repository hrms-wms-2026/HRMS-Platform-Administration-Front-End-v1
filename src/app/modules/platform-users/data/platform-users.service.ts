import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_ENDPOINTS } from '../../../core/config/api-endpoints';
import { environment } from '../../../../environments/environment';
import { PlatformUser, PlatformUserDetail } from './platform-user.model';
import { PlatformRoleSummary } from './platform-role-summary.model';
import { PlatformUserSession } from './platform-user-session.model';

@Injectable({ providedIn: 'root' })
export class PlatformUsersService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  list(): Observable<PlatformUser[]> {
    return this.http.get<PlatformUser[]>(`${this.baseUrl}${API_ENDPOINTS.platformUsers.list}`, {
      withCredentials: true,
    });
  }

  invite(email: string, fullName: string, roleIds: string[]): Observable<void> {
    return this.http.post<void>(
      `${this.baseUrl}${API_ENDPOINTS.platformUsers.invite}`,
      { email, fullName, roleIds },
      { withCredentials: true },
    );
  }

  revokeInvite(platformUserId: string): Observable<void> {
    return this.http.post<void>(
      `${this.baseUrl}${API_ENDPOINTS.platformUsers.revokeInvite(platformUserId)}`,
      {},
      { withCredentials: true },
    );
  }

  listRoles(): Observable<PlatformRoleSummary[]> {
    return this.http.get<PlatformRoleSummary[]>(`${this.baseUrl}${API_ENDPOINTS.platformRoles.list}`, {
      withCredentials: true,
    });
  }

  getUserById(id: string): Observable<PlatformUserDetail> {
    return this.http.get<PlatformUserDetail>(`${this.baseUrl}${API_ENDPOINTS.platformUsers.byId(id)}`, {
      withCredentials: true,
    });
  }

  updateUserRoles(id: string, roleIds: string[]): Observable<void> {
    return this.http.put<void>(
      `${this.baseUrl}${API_ENDPOINTS.platformUsers.updateRoles(id)}`,
      { roleIds },
      { withCredentials: true },
    );
  }

  /**
   * F-02 recovery (D2): clears another admin's MFA so they enroll a new authenticator at next
   * sign-in, and revokes their sessions. The backend refuses the caller's own account.
   */
  resetMfa(platformUserId: string): Observable<void> {
    return this.http.post<void>(
      `${this.baseUrl}${API_ENDPOINTS.platformUsers.resetMfa(platformUserId)}`,
      {},
      { withCredentials: true },
    );
  }

  /** Deactivating signs them out everywhere; reactivating restores their roles and MFA. */
  setActive(platformUserId: string, active: boolean): Observable<void> {
    const { reactivate, deactivate } = API_ENDPOINTS.platformUsers;
    const path = active ? reactivate(platformUserId) : deactivate(platformUserId);
    return this.http.post<void>(`${this.baseUrl}${path}`, {}, { withCredentials: true });
  }

  listSessions(platformUserId: string): Observable<PlatformUserSession[]> {
    return this.http.get<PlatformUserSession[]>(
      `${this.baseUrl}${API_ENDPOINTS.platformUsers.sessions.list(platformUserId)}`,
      { withCredentials: true },
    );
  }

  revokeSession(platformUserId: string, sessionId: string): Observable<void> {
    return this.http.post<void>(
      `${this.baseUrl}${API_ENDPOINTS.platformUsers.sessions.revoke(platformUserId, sessionId)}`,
      {},
      { withCredentials: true },
    );
  }

  revokeAllSessions(platformUserId: string): Observable<void> {
    return this.http.post<void>(
      `${this.baseUrl}${API_ENDPOINTS.platformUsers.sessions.revokeAll(platformUserId)}`,
      {},
      { withCredentials: true },
    );
  }
}
