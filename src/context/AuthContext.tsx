import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AccountRequest,
  AccountStatus,
  AppNotification,
  UserProfile,
} from '../types';
import { httpJson } from '../utils/http';

export interface AuthActionResult {
  success: boolean;
  error?: string;
  code?: string;
}

export interface StudentRegistrationPayload {
  firstName: string;
  lastName: string;
  classLevel: string;
  email: string;
  password: string;
  phone: string;
}

export interface TeacherRegistrationPayload {
  firstName: string;
  lastName: string;
  subject: string;
  email: string;
  password: string;
  phone?: string;
}

export interface AdminSetupPayload {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
}

interface AdminMarker {
  uid: string;
  email: string;
  name: string;
  isPrimary?: boolean;
}

interface BootstrapStatus {
  adminClaimed: boolean;
  envPasscodeConfigured: boolean;
}

interface AuthContextValue {
  currentUser: UserProfile | null;
  isAdmin: boolean;
  isApproved: boolean;
  loading: boolean;
  authConnectionError: string | null;
  bootstrapStatus: BootstrapStatus;
  clearAuthConnectionError: () => void;
  getAuthHeaders: () => Record<string, string>;
  allUsers: UserProfile[];
  teachers: UserProfile[];
  studentUsers: UserProfile[];
  adminsList: AdminMarker[];
  accountRequests: AccountRequest[];
  personalNotifications: AppNotification[];
  adminNotifications: AppNotification[];
  login: (identifier: string, password: string) => Promise<AuthActionResult>;
  setupInitialAdmin: (payload: AdminSetupPayload) => Promise<AuthActionResult>;
  refreshAuthUser: () => Promise<AuthActionResult>;
  logout: () => Promise<void>;
  registerStudent: (payload: StudentRegistrationPayload) => Promise<AuthActionResult>;
  registerTeacher: (payload: TeacherRegistrationPayload) => Promise<AuthActionResult>;
  approveAccountRequest: (uid: string) => Promise<AuthActionResult>;
  rejectAccountRequest: (uid: string, reason: string) => Promise<AuthActionResult>;
  updateAccountStatus: (
    uid: string,
    status: AccountStatus,
    reason?: string
  ) => Promise<AuthActionResult>;
  revokeAdmin: (uid: string) => Promise<AuthActionResult>;
  createTeacherByAdmin: (payload: TeacherRegistrationPayload) => Promise<AuthActionResult>;
  deleteUserAccount: (uid: string) => Promise<AuthActionResult>;
  updateMyProfile: (data: {
    firstName: string;
    lastName: string;
    phone?: string;
  }) => Promise<AuthActionResult>;
  changeMyPassword: (newPassword: string) => Promise<AuthActionResult>;
  markNotificationAsRead: (notifId: string) => Promise<void>;
  markAllNotificationsAsRead: (scope: 'admin' | 'personal') => Promise<void>;
  deleteNotification: (notifId: string) => Promise<void>;
  clearAllNotifications: (scope: 'admin' | 'personal') => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Bearer token held strictly in JavaScript memory (never localStorage/sessionStorage)
  const tokenRef = useRef<string | null>(null);
  const [hasSession, setHasSession] = useState(false);

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authConnectionError, setAuthConnectionError] = useState<string | null>(null);
  const [bootstrapStatus, setBootstrapStatus] = useState<BootstrapStatus>({
    adminClaimed: true,
    envPasscodeConfigured: false,
  });

  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [adminsList, setAdminsList] = useState<AdminMarker[]>([]);
  const [accountRequests, setAccountRequests] = useState<AccountRequest[]>([]);
  const [personalNotifications, setPersonalNotifications] = useState<AppNotification[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<AppNotification[]>([]);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    if (!tokenRef.current) return {};
    return { Authorization: `Bearer ${tokenRef.current}` };
  }, []);

  const apiFetchJson = useCallback(
    (url: string, init?: RequestInit) => httpJson(url, init),
    []
  );

  const fetchBootstrapStatus = useCallback(async () => {
    try {
      const result = await apiFetchJson('/api/auth/bootstrap-status');
      if (result.ok) {
        setBootstrapStatus({
          adminClaimed: Boolean(result.data.adminClaimed),
          envPasscodeConfigured: Boolean(result.data.envPasscodeConfigured),
        });
        setAuthConnectionError(null);
      } else if (typeof result.data.error === 'string' && result.data.error) {
        setAuthConnectionError(result.data.error);
      }
    } catch {
      setAuthConnectionError(
        "Impossible de joindre le serveur d'authentification. Rechargez la page puis réessayez."
      );
    } finally {
      setLoading(false);
    }
  }, [apiFetchJson]);

  useEffect(() => {
    fetchBootstrapStatus();
  }, [fetchBootstrapStatus]);

  const syncSessionData = useCallback(async () => {
    if (!tokenRef.current) return;
    try {
      const meRes = await apiFetchJson('/api/auth/me', {
        headers: { Authorization: `Bearer ${tokenRef.current}` },
      });
      if (meRes.status === 401) {
        tokenRef.current = null;
        setHasSession(false);
        setCurrentUser(null);
        setAllUsers([]);
        setAdminsList([]);
        setAccountRequests([]);
        setPersonalNotifications([]);
        setAdminNotifications([]);
        return;
      }
      if (!meRes.ok) {
        throw new Error(
          (meRes.data.error as string | undefined) ||
            'Impossible de synchroniser votre profil.'
        );
      }
      setAuthConnectionError(null);
      const user = meRes.data.user as UserProfile;
      setCurrentUser(user);
      setPersonalNotifications(
        Array.isArray(meRes.data.personalNotifications)
          ? (meRes.data.personalNotifications as AppNotification[])
          : []
      );

      if (user.role === 'admin' && user.status === 'approved') {
        const dirRes = await apiFetchJson('/api/admin/directory', {
          headers: { Authorization: `Bearer ${tokenRef.current}` },
        });
        if (dirRes.ok) {
          setAllUsers(
            Array.isArray(dirRes.data.users)
              ? (dirRes.data.users as UserProfile[])
              : []
          );
          setAccountRequests(
            Array.isArray(dirRes.data.accountRequests)
              ? (dirRes.data.accountRequests as AccountRequest[])
              : []
          );
          setAdminsList(
            Array.isArray(dirRes.data.admins)
              ? (dirRes.data.admins as AdminMarker[])
              : []
          );
          setAdminNotifications(
            Array.isArray(dirRes.data.adminNotifications)
              ? (dirRes.data.adminNotifications as AppNotification[])
              : []
          );
        }
      } else if (user.role === 'teacher' && user.status === 'approved') {
        const tRes = await apiFetchJson('/api/teacher/student-users', {
          headers: { Authorization: `Bearer ${tokenRef.current}` },
        });
        if (tRes.ok) {
          setAllUsers(
            Array.isArray(tRes.data.studentUsers)
              ? (tRes.data.studentUsers as UserProfile[])
              : []
          );
        }
        setAccountRequests([]);
        setAdminsList([]);
        setAdminNotifications([]);
      } else {
        setAllUsers([]);
        setAccountRequests([]);
        setAdminsList([]);
        setAdminNotifications([]);
      }
    } catch (err) {
      setAuthConnectionError(
        err instanceof Error ? err.message : 'Erreur réseau lors de la synchronisation.'
      );
    }
  }, [apiFetchJson]);

  useEffect(() => {
    if (!hasSession) return;
    syncSessionData();
    const timer = window.setInterval(syncSessionData, 5000);
    return () => window.clearInterval(timer);
  }, [hasSession, syncSessionData]);

  const isAdmin = Boolean(
    currentUser?.role === 'admin' && currentUser?.status === 'approved'
  );
  const isApproved = Boolean(
    currentUser?.status === 'approved' || isAdmin
  );

  const teachers = useMemo(
    () => allUsers.filter((u) => u.role === 'teacher'),
    [allUsers]
  );
  const studentUsers = useMemo(
    () => allUsers.filter((u) => u.role === 'student'),
    [allUsers]
  );

  const login = async (
    identifier: string,
    password: string
  ): Promise<AuthActionResult> => {
    try {
      setAuthConnectionError(null);
      const result = await apiFetchJson('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      if (!result.ok) {
        return {
          success: false,
          error:
            (result.data.error as string | undefined) || 'Identifiants incorrects.',
          code: result.data.code as string | undefined,
        };
      }
      tokenRef.current = String(result.data.token || '');
      setCurrentUser(result.data.user as UserProfile);
      setHasSession(true);
      await syncSessionData();
      return { success: true };
    } catch {
      return {
        success: false,
        error:
          'Serveur momentanément indisponible. Patientez quelques secondes puis réessayez.',
      };
    }
  };

  const setupInitialAdmin = async (
    payload: AdminSetupPayload
  ): Promise<AuthActionResult> => {
    try {
      setAuthConnectionError(null);
      const result = await apiFetchJson('/api/auth/admin-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!result.ok) {
        if (result.data.code === 'ADMIN_ALREADY_CLAIMED') {
          await fetchBootstrapStatus();
        }
        return {
          success: false,
          code: result.data.code as string | undefined,
          error:
            (result.data.error as string | undefined) ||
            "Impossible d'activer le compte administrateur.",
        };
      }
      tokenRef.current = String(result.data.token || '');
      setCurrentUser(result.data.user as UserProfile);
      setBootstrapStatus((prev) => ({ ...prev, adminClaimed: true }));
      setHasSession(true);
      await syncSessionData();
      return { success: true };
    } catch {
      return {
        success: false,
        error:
          "Impossible de joindre le serveur d'authentification. Rechargez la page ou vérifiez qu'aucune extension navigateur ne bloque la requête.",
      };
    }
  };

  const refreshAuthUser = async (): Promise<AuthActionResult> => {
    if (!tokenRef.current) {
      return { success: false, error: 'Non connecté.' };
    }
    await syncSessionData();
    return { success: true };
  };

  const logout = async (): Promise<void> => {
    tokenRef.current = null;
    setHasSession(false);
    setCurrentUser(null);
    setAllUsers([]);
    setAdminsList([]);
    setAccountRequests([]);
    setPersonalNotifications([]);
    setAdminNotifications([]);
    setAuthConnectionError(null);
  };

  const registerStudent = async (
    payload: StudentRegistrationPayload
  ): Promise<AuthActionResult> => {
    try {
      const result = await apiFetchJson('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'student',
          firstName: payload.firstName,
          lastName: payload.lastName,
          classLevel: payload.classLevel,
          email: payload.email,
          phone: payload.phone,
          password: payload.password,
        }),
      });
      if (!result.ok) {
        return {
          success: false,
          error:
            (result.data.error as string | undefined) ||
            "Erreur lors de l'inscription.",
        };
      }
      tokenRef.current = String(result.data.token || '');
      setCurrentUser(result.data.user as UserProfile);
      setHasSession(true);
      await syncSessionData();
      return { success: true };
    } catch {
      return {
        success: false,
        error:
          "Serveur momentanément indisponible lors de l'envoi de votre demande.",
      };
    }
  };

  const registerTeacher = async (
    payload: TeacherRegistrationPayload
  ): Promise<AuthActionResult> => {
    try {
      const result = await apiFetchJson('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'teacher',
          firstName: payload.firstName,
          lastName: payload.lastName,
          subject: payload.subject,
          email: payload.email,
          phone: payload.phone || '',
          password: payload.password,
        }),
      });
      if (!result.ok) {
        return {
          success: false,
          error:
            (result.data.error as string | undefined) ||
            'Erreur lors de l’envoi de la demande.',
        };
      }
      tokenRef.current = String(result.data.token || '');
      setCurrentUser(result.data.user as UserProfile);
      setHasSession(true);
      await syncSessionData();
      return { success: true };
    } catch {
      return {
        success: false,
        error:
          "Serveur momentanément indisponible lors de l'envoi de votre demande.",
      };
    }
  };

  const approveAccountRequest = async (uid: string): Promise<AuthActionResult> => {
    if (!tokenRef.current || !isAdmin) {
      return { success: false, error: 'Action réservée à l’administrateur.' };
    }
    try {
      const result = await apiFetchJson(
        `/api/admin/requests/${encodeURIComponent(uid)}/approve`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
        }
      );
      if (!result.ok) {
        return {
          success: false,
          error: (result.data.error as string | undefined) || 'Erreur.',
        };
      }
      await syncSessionData();
      return { success: true };
    } catch {
      return { success: false, error: 'Erreur réseau.' };
    }
  };

  const rejectAccountRequest = async (
    uid: string,
    reason: string
  ): Promise<AuthActionResult> => {
    if (!tokenRef.current || !isAdmin) {
      return { success: false, error: 'Action réservée à l’administrateur.' };
    }
    try {
      const result = await apiFetchJson(
        `/api/admin/requests/${encodeURIComponent(uid)}/reject`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
          body: JSON.stringify({ reason }),
        }
      );
      if (!result.ok) {
        return {
          success: false,
          error: (result.data.error as string | undefined) || 'Erreur.',
        };
      }
      await syncSessionData();
      return { success: true };
    } catch {
      return { success: false, error: 'Erreur réseau.' };
    }
  };

  const updateAccountStatus = async (
    uid: string,
    status: AccountStatus,
    reason?: string
  ): Promise<AuthActionResult> => {
    if (!tokenRef.current || !isAdmin) {
      return { success: false, error: 'Action réservée à l’administrateur.' };
    }
    try {
      const result = await apiFetchJson(
        `/api/admin/users/${encodeURIComponent(uid)}/status`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
          body: JSON.stringify({ status, reason }),
        }
      );
      if (!result.ok) {
        return {
          success: false,
          error: (result.data.error as string | undefined) || 'Erreur.',
        };
      }
      await syncSessionData();
      return { success: true };
    } catch {
      return { success: false, error: 'Erreur réseau.' };
    }
  };

  const revokeAdmin = async (uid: string): Promise<AuthActionResult> => {
    if (!tokenRef.current || !isAdmin) {
      return { success: false, error: 'Accès refusé.' };
    }
    try {
      const result = await apiFetchJson(
        `/api/admin/admins/${encodeURIComponent(uid)}/revoke`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
        }
      );
      if (!result.ok) {
        return {
          success: false,
          error: (result.data.error as string | undefined) || 'Erreur.',
        };
      }
      await syncSessionData();
      return { success: true };
    } catch {
      return { success: false, error: 'Erreur réseau.' };
    }
  };

  const createTeacherByAdmin = async (
    payload: TeacherRegistrationPayload
  ): Promise<AuthActionResult> => {
    if (!tokenRef.current || !isAdmin) {
      return { success: false, error: 'Action réservée à l’administrateur.' };
    }
    try {
      const result = await apiFetchJson('/api/admin/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(payload),
      });
      if (!result.ok) {
        return {
          success: false,
          error: (result.data.error as string | undefined) || 'Erreur.',
        };
      }
      await syncSessionData();
      return { success: true };
    } catch {
      return { success: false, error: 'Erreur réseau.' };
    }
  };

  const deleteUserAccount = async (uid: string): Promise<AuthActionResult> => {
    if (!tokenRef.current || !isAdmin) {
      return { success: false, error: 'Accès refusé.' };
    }
    try {
      const result = await apiFetchJson(
        `/api/admin/users/${encodeURIComponent(uid)}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
        }
      );
      if (!result.ok) {
        return {
          success: false,
          error: (result.data.error as string | undefined) || 'Erreur.',
        };
      }
      await syncSessionData();
      return { success: true };
    } catch {
      return { success: false, error: 'Erreur réseau.' };
    }
  };

  const updateMyProfile = async (data: {
    firstName: string;
    lastName: string;
    phone?: string;
  }): Promise<AuthActionResult> => {
    if (!tokenRef.current || !currentUser) {
      return { success: false, error: 'Non connecté.' };
    }
    try {
      const result = await apiFetchJson('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(data),
      });
      if (!result.ok) {
        return {
          success: false,
          error: (result.data.error as string | undefined) || 'Erreur.',
        };
      }
      setCurrentUser(result.data.user as UserProfile);
      return { success: true };
    } catch {
      return { success: false, error: 'Erreur réseau.' };
    }
  };

  const changeMyPassword = async (newPassword: string): Promise<AuthActionResult> => {
    if (!tokenRef.current) {
      return { success: false, error: 'Non connecté.' };
    }
    try {
      const result = await apiFetchJson('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ newPassword }),
      });
      if (!result.ok) {
        return {
          success: false,
          error: (result.data.error as string | undefined) || 'Erreur.',
        };
      }
      return { success: true };
    } catch {
      return { success: false, error: 'Erreur réseau.' };
    }
  };

  const markNotificationAsRead = async (notifId: string): Promise<void> => {
    if (!tokenRef.current) return;
    await apiFetchJson(`/api/notifications/${encodeURIComponent(notifId)}/read`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    await syncSessionData();
  };

  const markAllNotificationsAsRead = async (
    scope: 'admin' | 'personal'
  ): Promise<void> => {
    if (!tokenRef.current) return;
    await apiFetchJson('/api/notifications/read-all', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ scope }),
    });
    await syncSessionData();
  };

  const deleteNotification = async (notifId: string): Promise<void> => {
    if (!tokenRef.current) return;
    await apiFetchJson(`/api/notifications/${encodeURIComponent(notifId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await syncSessionData();
  };

  const clearAllNotifications = async (scope: 'admin' | 'personal'): Promise<void> => {
    if (!tokenRef.current) return;
    await apiFetchJson(`/api/notifications?scope=${scope}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await syncSessionData();
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAdmin,
        isApproved,
        loading,
        authConnectionError,
        bootstrapStatus,
        clearAuthConnectionError: () => setAuthConnectionError(null),
        getAuthHeaders,
        allUsers,
        teachers,
        studentUsers,
        adminsList,
        accountRequests,
        personalNotifications,
        adminNotifications,
        login,
        setupInitialAdmin,
        refreshAuthUser,
        logout,
        registerStudent,
        registerTeacher,
        approveAccountRequest,
        rejectAccountRequest,
        updateAccountStatus,
        revokeAdmin,
        createTeacherByAdmin,
        deleteUserAccount,
        updateMyProfile,
        changeMyPassword,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        deleteNotification,
        clearAllNotifications,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
