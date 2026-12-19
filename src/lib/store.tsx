'use client';

import React, { createContext, useContext, useEffect, useReducer, useCallback } from 'react';
import {
  ScanRecord,
  InvestigationRecord,
  ThreatIntelIndicator,
  FalsePositiveReport,
  AnalystCase,
  AdminUser,
  DetectionRule,
  MessagingAlert,
  BrowserProtectionEvent,
  AuditLogEntry,
  ModelInfo,
  DatasetInfo,
  IncidentInfo,
  SystemIntegration,
  BackupSnapshot,
  ScannerSettings,
  FeedbackItem,
} from '@/types';
import { useAuth } from '@/lib/auth';

const DEFAULT_SETTINGS: ScannerSettings = {
  maxFileSizeMb: '50',
  supportedExtensions: '.pdf, .docx, .xlsx, .exe, .zip, .dll, .ps1, .jar, .scr, .msi',
  scanTimeoutSec: '15',
  guestScanLimitPerHour: '10',
  urlRateLimitPerMin: '60',
  highRiskThreshold: '68',
  mediumRiskThreshold: '32',
  historyRetentionDays: '90',
};

interface AppState {
  scans: ScanRecord[];
  investigations: InvestigationRecord[];
  threatIntel: ThreatIntelIndicator[];
  falsePositives: FalsePositiveReport[];
  cases: AnalystCase[];
  users: AdminUser[];
  detectionRules: DetectionRule[];
  integrations: SystemIntegration[];
  auditLogs: AuditLogEntry[];
  models: ModelInfo[];
  datasets: DatasetInfo[];
  incidents: IncidentInfo[];
  messagingAlerts: MessagingAlert[];
  browserEvents: BrowserProtectionEvent[];
  backups: BackupSnapshot[];
  scannerSettings: ScannerSettings;
  feedback: FeedbackItem[];
  isHydrated: boolean;
}

type AppAction =
  | { type: 'HYDRATE_STATE'; payload: Partial<AppState> }
  | { type: 'ADD_SCAN'; payload: ScanRecord }
  | { type: 'DELETE_SCAN'; payload: string }
  | { type: 'UPDATE_INVESTIGATION'; payload: Partial<InvestigationRecord> & { id: string } }
  | { type: 'ADD_INVESTIGATION'; payload: InvestigationRecord }
  | { type: 'UPDATE_USER'; payload: Partial<AdminUser> & { id: string } }
  | { type: 'UPDATE_RULE'; payload: Partial<DetectionRule> & { id: string } }
  | { type: 'UPDATE_FALSE_POSITIVE'; payload: Partial<FalsePositiveReport> & { id: string } }
  | { type: 'UPDATE_CASE'; payload: Partial<AnalystCase> & { id: string } }
  | { type: 'UPDATE_MESSAGING_ALERT'; payload: Partial<MessagingAlert> & { id: string } }
  | { type: 'UPDATE_FEEDBACK'; payload: Partial<FeedbackItem> & { id: string } }
  | { type: 'UPDATE_INCIDENT'; payload: Partial<IncidentInfo> & { id: string } }
  | { type: 'DELETE_DATASET'; payload: string }
  | { type: 'RESET_DEMO_DATA' };

function getEmptyState(): AppState {
  return {
    scans: [],
    investigations: [],
    threatIntel: [],
    falsePositives: [],
    cases: [],
    users: [],
    detectionRules: [],
    integrations: [],
    auditLogs: [],
    models: [],
    datasets: [],
    incidents: [],
    messagingAlerts: [],
    browserEvents: [],
    backups: [],
    scannerSettings: DEFAULT_SETTINGS,
    feedback: [],
    isHydrated: false,
  };
}

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'HYDRATE_STATE':
      return { ...state, ...action.payload, isHydrated: true };
    case 'ADD_SCAN': {
      const exists = state.scans.some((s) => s.id === action.payload.id);
      if (exists) return state;
      return { ...state, scans: [action.payload, ...state.scans] };
    }
    case 'DELETE_SCAN':
      return { ...state, scans: state.scans.filter((s) => s.id !== action.payload) };
    case 'UPDATE_INVESTIGATION':
      return {
        ...state,
        investigations: state.investigations.map((inv) =>
          inv.id === action.payload.id ? { ...inv, ...action.payload } : inv
        ),
      };
    case 'ADD_INVESTIGATION':
      return { ...state, investigations: [action.payload, ...state.investigations] };
    case 'UPDATE_USER':
      return {
        ...state,
        users: state.users.map((u) => (u.id === action.payload.id ? { ...u, ...action.payload } : u)),
      };
    case 'UPDATE_RULE':
      return {
        ...state,
        detectionRules: state.detectionRules.map((r) =>
          r.id === action.payload.id ? { ...r, ...action.payload } : r
        ),
      };
    case 'UPDATE_FALSE_POSITIVE':
      return {
        ...state,
        falsePositives: state.falsePositives.map((fp) =>
          fp.id === action.payload.id ? { ...fp, ...action.payload } : fp
        ),
      };
    case 'UPDATE_CASE':
      return {
        ...state,
        cases: state.cases.map((c) => (c.id === action.payload.id ? { ...c, ...action.payload } : c)),
      };
    case 'UPDATE_MESSAGING_ALERT':
      return {
        ...state,
        messagingAlerts: state.messagingAlerts.map((a) =>
          a.id === action.payload.id ? { ...a, ...action.payload } : a
        ),
      };
    case 'UPDATE_FEEDBACK':
      return {
        ...state,
        feedback: state.feedback.map((fb) =>
          fb.id === action.payload.id ? { ...fb, ...action.payload } : fb
        ),
      };
    case 'UPDATE_INCIDENT':
      return {
        ...state,
        incidents: state.incidents.map((inc) =>
          inc.id === action.payload.id ? { ...inc, ...action.payload } : inc
        ),
      };
    case 'DELETE_DATASET':
      return { ...state, datasets: state.datasets.filter((d) => d.id !== action.payload) };
    case 'RESET_DEMO_DATA':
      return getEmptyState();
    default:
      return state;
  }
}

const AppStateContext = createContext<AppState | null>(null);
const AppDispatchContext = createContext<React.Dispatch<AppAction> | null>(null);
const AppRefreshContext = createContext<(() => Promise<void>) | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(appReducer, getEmptyState());
  const { user } = useAuth();

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        rawDispatch({
          type: 'HYDRATE_STATE',
          payload: {
            scans: data.scans ?? [],
            investigations: data.investigations ?? [],
            threatIntel: data.threatIntel ?? [],
            falsePositives: data.falsePositives ?? [],
            cases: data.cases ?? [],
            users: data.users ?? [],
            detectionRules: data.detectionRules ?? [],
            integrations: data.integrations ?? [],
            auditLogs: data.auditLogs ?? [],
            models: data.models ?? [],
            datasets: data.datasets ?? [],
            incidents: data.incidents ?? [],
            messagingAlerts: data.messagingAlerts ?? [],
            browserEvents: data.browserEvents ?? [],
            backups: data.backups ?? [],
            scannerSettings: data.scannerSettings ?? DEFAULT_SETTINGS,
            feedback: data.feedback ?? [],
          },
        });
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (user) {
      refreshState();
    } else {
      rawDispatch({ type: 'HYDRATE_STATE', payload: getEmptyState() });
    }
  }, [user, refreshState]);

  const dispatch: React.Dispatch<AppAction> = useCallback(
    (action: AppAction) => {
      rawDispatch(action);

      (async () => {
        try {
          if (action.type === 'ADD_SCAN') {
            await fetch('/api/scans', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ scan: action.payload }),
            });
          } else if (action.type === 'DELETE_SCAN') {
            await fetch(`/api/scans/${encodeURIComponent(action.payload)}`, { method: 'DELETE' });
          } else if (action.type === 'UPDATE_INVESTIGATION') {
            const { id, ...rest } = action.payload;
            await fetch(`/api/analyst/investigations/${encodeURIComponent(id)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(rest),
            });
          } else if (action.type === 'UPDATE_USER') {
            const { id, ...rest } = action.payload;
            await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(rest),
            });
          } else if (action.type === 'UPDATE_RULE') {
            const { id, ...rest } = action.payload;
            await fetch(`/api/admin/detection-rules/${encodeURIComponent(id)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(rest),
            });
          } else if (action.type === 'UPDATE_FALSE_POSITIVE') {
            const { id, ...rest } = action.payload;
            await fetch(`/api/analyst/false-positives/${encodeURIComponent(id)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(rest),
            });
          } else if (action.type === 'UPDATE_CASE') {
            const { id, ...rest } = action.payload;
            await fetch(`/api/analyst/cases/${encodeURIComponent(id)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(rest),
            });
          } else if (action.type === 'UPDATE_MESSAGING_ALERT') {
            const { id, ...rest } = action.payload;
            await fetch(`/api/messaging-alerts/${encodeURIComponent(id)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(rest),
            });
          } else if (action.type === 'UPDATE_FEEDBACK') {
            const { id, ...rest } = action.payload;
            await fetch(`/api/analyst/feedback/${encodeURIComponent(id)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(rest),
            });
          } else if (action.type === 'UPDATE_INCIDENT') {
            const { id, ...rest } = action.payload;
            await fetch(`/api/admin/incidents/${encodeURIComponent(id)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(rest),
            });
          } else if (action.type === 'DELETE_DATASET') {
            await fetch(`/api/admin/datasets/${encodeURIComponent(action.payload)}`, { method: 'DELETE' });
          } else if (action.type === 'RESET_DEMO_DATA') {
            await fetch('/api/admin/reset', { method: 'POST' });
          }
          await refreshState();
        } catch {
          /* ignore */
        }
      })();
    },
    [refreshState]
  );

  return (
    <AppStateContext.Provider value={state}>
      <AppDispatchContext.Provider value={dispatch}>
        <AppRefreshContext.Provider value={refreshState}>
          {children}
        </AppRefreshContext.Provider>
      </AppDispatchContext.Provider>
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppProvider');
  return ctx;
}

export function useAppDispatch() {
  const ctx = useContext(AppDispatchContext);
  if (!ctx) throw new Error('useAppDispatch must be used within AppProvider');
  return ctx;
}

export function useRefreshAppState() {
  const ctx = useContext(AppRefreshContext);
  if (!ctx) throw new Error('useRefreshAppState must be used within AppProvider');
  return ctx;
}
