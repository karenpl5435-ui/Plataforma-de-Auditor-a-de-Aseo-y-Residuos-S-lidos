export type UserRole = 'coordinacion' | 'supervision' | 'operario';

export interface UserSession {
  role: UserRole;
  name: string;
  email: string;
  documentId: string;
  shiftId?: ShiftId;
}

export type ShiftId = 'manana' | 'tarde' | 'noche';

export type AreaType = 'ambiente' | 'bano' | 'zona_comun';

export interface PhotoAsset {
  id: string;
  url: string;
  label: string;
  isPrimary: boolean;
  uploadedAt: string;
  source: 'preset' | 'upload' | 'url';
  notes?: string;
  dimensions?: string;
}

export interface FloorZone {
  id: string;
  order: number;
  name: string;
  shortName: string;
  description: string;
  photoStandardSummary: string;
  specialRequirements: string;
}

export interface AreaEnvironment {
  id: string;
  code: string;
  name: string;
  floorId: string;
  areaType: AreaType;
  category: string;
  areaSqm: number;
  countsInOfficial61: boolean;
  requirements: string;
  photos: PhotoAsset[];
  updatedAt: string;
}

export interface ShiftSchedule {
  id: ShiftId;
  name: string;
  schedule: string;
  focus: string;
  banosScope: string;
  ambientesScope: string;
  zonasComunesScope: string;
  controlProtocol: string;
  assignedOperators: string[];
  coveredFloors: string[];
  closedToday?: boolean;
  closedAt?: string;
  closedBy?: string;
}

export interface SupplyProduct {
  id: string;
  category: string;
  name: string;
  usageArea: string;
  dosageFormula: string;
  dosageMlPerSqm: number; // 0 if unit-based (rolls/bags)
  unit: string;
  estimatedMonthlyMin: number;
  estimatedMonthlyMax: number;
  currentStock: number;
  minStockAlert: number;
  consumedThisMonth: number;
  sstNotes: string;
  fdsCode: string;
  fdsAvailable: boolean;
}

export interface KitDeliveryRecord {
  id: string;
  date: string;
  shiftId: ShiftId;
  operatorName: string;
  floorIds: string[];
  totalSqmCovered: number;
  itemsDelivered: { productId: string; productName: string; quantity: string }[];
  eppVerified: boolean;
  eppChecklist: string[];
  fdsVerified: boolean;
  notes: string;
}

export interface ChecklistTaskExecution {
  id: string;
  date: string;
  shiftId: ShiftId;
  floorId: string;
  environmentId: string;
  areaType: AreaType;
  operatorName: string;
  tasks: { id: string; label: string; done: boolean }[];
  evidencePhotoUrl?: string;
  hasNovelty: boolean;
  noveltyDescription?: string;
  status: 'completado' | 'pendiente_validacion' | 'reproceso' | 'validado';
  validatedBy?: string;
  validatedAt?: string;
}

export type WasteColorType = 'blanca' | 'negra' | 'verde' | 'roja' | 'raee';

export interface WasteLogRecord {
  id: string;
  date: string;
  shiftId: ShiftId;
  floorId: string;
  originArea: string;
  operatorName: string;
  weightsKg: {
    blanca: number; // Aprovechables
    negra: number; // Ordinarios / No aprovechables
    verde: number; // Orgánicos
    roja: number; // Biosanitarios / RESPEL
    raee: number; // RAEE / Especiales
  };
  deliveredToManager: boolean;
  managerName?: string;
  manifestCode?: string;
  notes: string;
}

export type IsoScore = 'C' | 'OM' | 'NCm' | 'NCM';

export interface IsoChecklistAnswer {
  itemId: string;
  code: string;
  component: string;
  question: string;
  criterion: string;
  score: IsoScore;
  points: number;
  observation: string;
}

export interface AuditChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface AuditRecord {
  id: string;
  environmentId: string;
  floorId?: string;
  shiftId?: ShiftId;
  date: string;
  inspector: string;
  status: 'conforme' | 'observacion' | 'no_conforme';
  globalScorePct?: number;
  isoItems?: IsoChecklistAnswer[];
  checklist: AuditChecklistItem[];
  evidencePhotoUrl?: string;
  notes: string;
}

export interface PacReprocessRecord {
  id: string;
  createdAt: string;
  auditId?: string;
  floorId: string;
  environmentId?: string;
  shiftId: ShiftId;
  severity: 'Reproceso Inmediato' | 'NCm' | 'NCM' | 'Novedad Locativa';
  finding: string;
  rootCause: string;
  correctiveAction: string;
  responsible: string;
  dueDate: string;
  status: 'abierto' | 'en_reproceso' | 'cerrado';
  closureNotes?: string;
  closurePhotoUrl?: string;
  closedAt?: string;
}

export interface KpiIndicator {
  id: string;
  name: string;
  formula: string;
  targetLabel: string;
  targetValue: number;
  comparator: 'gte' | 'lte' | 'eq';
  frequency: string;
  riskAndControl: string;
}

export interface RoleFunctionManual {
  id: string;
  roleTitle: string;
  linkedSystemRole: UserRole;
  objective: string;
  dailyResponsibilities: string[];
  shiftResponsibilities: {
    manana: string;
    tarde: string;
    noche: string;
  };
  areaResponsibilities: {
    banos: string;
    ambientes: string;
    zonasComunes: string;
  };
  safetyResponsibilities: string[];
}

export interface ChangeHistoryEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  module: string;
  action: string;
  detail: string;
}

export interface ProcessCharacterization {
  code: string;
  version: string;
  processName: string;
  classification: string;
  leader: string;
  objective: string;
  scope: string;
  infrastructureSummary: string;
  workEnvironment: string;
  sipoc: {
    suppliers: string[];
    inputs: string[];
    phvaActivities: string[];
    outputs: string[];
    clients: string[];
  };
  normativity: {
    category: string;
    norm: string;
    issuer: string;
    application: string;
  }[];
}

export type ActiveModule =
  | 'dashboard'
  | 'areas'
  | 'operacion'
  | 'upload'
  | 'insumos'
  | 'residuos'
  | 'audits'
  | 'phva'
  | 'informes'
  | 'manual'
  | 'sistema';
