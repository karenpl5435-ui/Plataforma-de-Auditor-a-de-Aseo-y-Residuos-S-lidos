import {
  DEFAULT_AUDITS,
  DEFAULT_CHANGE_HISTORY,
  DEFAULT_CHARACTERIZATION,
  DEFAULT_CHECKLIST_EXECUTIONS,
  DEFAULT_ENVIRONMENTS,
  DEFAULT_FLOORS,
  DEFAULT_KIT_DELIVERIES,
  DEFAULT_KPIS,
  DEFAULT_PACS,
  DEFAULT_ROLE_MANUALS,
  DEFAULT_SHIFTS,
  DEFAULT_SUPPLIES,
  DEFAULT_WASTE_LOGS,
} from '../data/cesgeData';
import type {
  AreaEnvironment,
  AuditRecord,
  ChangeHistoryEntry,
  ChecklistTaskExecution,
  FloorZone,
  KitDeliveryRecord,
  KpiIndicator,
  PacReprocessRecord,
  ProcessCharacterization,
  RoleFunctionManual,
  ShiftSchedule,
  SupplyProduct,
  UserSession,
  WasteLogRecord,
} from '../types/cleanaudit';

const DB_NAME = 'cesge_aseo_pgirs_db_v2';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'cesge_workspace_v2';

export interface WorkspaceState {
  floors: FloorZone[];
  environments: AreaEnvironment[];
  audits: AuditRecord[];
  shifts: ShiftSchedule[];
  supplies: SupplyProduct[];
  kitDeliveries: KitDeliveryRecord[];
  checklistExecutions: ChecklistTaskExecution[];
  wasteLogs: WasteLogRecord[];
  pacs: PacReprocessRecord[];
  kpis: KpiIndicator[];
  characterization: ProcessCharacterization;
  roleManuals: RoleFunctionManual[];
  changeHistory: ChangeHistoryEntry[];
  session: UserSession;
  installedAt: string;
}

export function createDefaultWorkspaceState(): WorkspaceState {
  return {
    floors: DEFAULT_FLOORS,
    environments: DEFAULT_ENVIRONMENTS,
    audits: DEFAULT_AUDITS,
    shifts: DEFAULT_SHIFTS,
    supplies: DEFAULT_SUPPLIES,
    kitDeliveries: DEFAULT_KIT_DELIVERIES,
    checklistExecutions: DEFAULT_CHECKLIST_EXECUTIONS,
    wasteLogs: DEFAULT_WASTE_LOGS,
    pacs: DEFAULT_PACS,
    kpis: DEFAULT_KPIS,
    characterization: DEFAULT_CHARACTERIZATION,
    roleManuals: DEFAULT_ROLE_MANUALS,
    changeHistory: DEFAULT_CHANGE_HISTORY,
    session: {
      role: 'coordinacion',
      name: 'Coordinación Servicios Generales',
      email: 'coordinacion.cesge@sena.edu.co',
      documentId: 'CC 43.820.114',
      shiftId: 'manana',
    },
    installedAt: new Date().toISOString(),
  };
}

function hydrateState(partial?: Partial<WorkspaceState> | null): WorkspaceState {
  const def = createDefaultWorkspaceState();
  if (!partial || !Array.isArray(partial.environments) || !Array.isArray(partial.floors)) {
    return def;
  }
  return {
    floors: partial.floors.length > 0 ? partial.floors : def.floors,
    environments: partial.environments.length > 0 ? partial.environments : def.environments,
    audits: Array.isArray(partial.audits) ? partial.audits : def.audits,
    shifts: Array.isArray(partial.shifts) && partial.shifts.length > 0 ? partial.shifts : def.shifts,
    supplies:
      Array.isArray(partial.supplies) && partial.supplies.length > 0 ? partial.supplies : def.supplies,
    kitDeliveries: Array.isArray(partial.kitDeliveries) ? partial.kitDeliveries : def.kitDeliveries,
    checklistExecutions: Array.isArray(partial.checklistExecutions)
      ? partial.checklistExecutions
      : def.checklistExecutions,
    wasteLogs: Array.isArray(partial.wasteLogs) ? partial.wasteLogs : def.wasteLogs,
    pacs: Array.isArray(partial.pacs) ? partial.pacs : def.pacs,
    kpis: Array.isArray(partial.kpis) && partial.kpis.length > 0 ? partial.kpis : def.kpis,
    characterization: partial.characterization?.code ? partial.characterization : def.characterization,
    roleManuals:
      Array.isArray(partial.roleManuals) && partial.roleManuals.length > 0
        ? partial.roleManuals
        : def.roleManuals,
    changeHistory: Array.isArray(partial.changeHistory) ? partial.changeHistory : def.changeHistory,
    session: partial.session?.role ? partial.session : def.session,
    installedAt: partial.installedAt || def.installedAt,
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadWorkspaceState(): Promise<WorkspaceState> {
  const fallback = createDefaultWorkspaceState();
  try {
    const db = await openDB();
    return await new Promise<WorkspaceState>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => {
        const result = req.result as Partial<WorkspaceState> | undefined;
        resolve(hydrateState(result));
      };
      req.onerror = () => resolve(fallback);
    });
  } catch {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) {
        return hydrateState(JSON.parse(raw) as Partial<WorkspaceState>);
      }
    } catch {
      // ignore
    }
    return fallback;
  }
}

export async function saveWorkspaceState(state: WorkspaceState): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(state, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }
}

export async function purgeWorkspaceForUninstall(): Promise<void> {
  try {
    localStorage.removeItem(STATE_KEY);
    localStorage.removeItem('workspace_v1');
  } catch {
    // ignore
  }
  if (typeof indexedDB !== 'undefined') {
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    });
    try {
      indexedDB.deleteDatabase('cleanaudit_db_v1');
    } catch {
      // ignore
    }
  }
  if (typeof caches !== 'undefined') {
    try {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    } catch {
      // ignore
    }
  }
}

export interface ProcessedImageResult {
  dataUrl: string;
  dimensions: string;
  fileName: string;
}

export function processImageFile(file: File, maxDimension = 1600): Promise<ProcessedImageResult> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error(`El archivo "${file.name}" no es una imagen válida.`));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`No se pudo leer "${file.name}".`));
    reader.onload = () => {
      const rawResult = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error(`Formato de imagen no compatible para "${file.name}".`));
      img.onload = () => {
        let targetWidth = img.naturalWidth || img.width;
        let targetHeight = img.naturalHeight || img.height;

        if (targetWidth > maxDimension || targetHeight > maxDimension) {
          if (targetWidth >= targetHeight) {
            targetHeight = Math.round((targetHeight * maxDimension) / targetWidth);
            targetWidth = maxDimension;
          } else {
            targetWidth = Math.round((targetWidth * maxDimension) / targetHeight);
            targetHeight = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            dataUrl: rawResult,
            dimensions: `${img.naturalWidth}×${img.naturalHeight}`,
            fileName: file.name,
          });
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const outputMime = file.type === 'image/png' && file.size < 450_000 ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(outputMime, 0.88);
        resolve({
          dataUrl,
          dimensions: `${targetWidth}×${targetHeight}`,
          fileName: file.name,
        });
      };
      img.src = rawResult;
    };
    reader.readAsDataURL(file);
  });
}
