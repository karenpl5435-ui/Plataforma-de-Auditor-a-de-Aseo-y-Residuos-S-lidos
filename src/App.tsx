import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Download,
  FileBarChart2,
  FlaskConical,
  GitBranch,
  Layers,
  LayoutDashboard,
  Menu,
  Plus,
  Recycle,
  Search,
  Settings2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { AuditPanel } from './components/AuditPanel';
import { BatchUploadPanel } from './components/BatchUploadPanel';
import { EnvironmentCard } from './components/EnvironmentCard';
import { EnvironmentFormModal } from './components/EnvironmentFormModal';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { ExportButtons } from './components/ExportButtons';
import { FunctionManualPanel } from './components/FunctionManualPanel';
import { OperationsChecklistPanel } from './components/OperationsChecklistPanel';
import { PhotoLightboxModal } from './components/PhotoLightboxModal';
import { PhotoManagerModal } from './components/PhotoManagerModal';
import { PhvaCharacterizationPanel } from './components/PhvaCharacterizationPanel';
import { ReportsExportPanel } from './components/ReportsExportPanel';
import { RoleLoginModal } from './components/RoleLoginModal';
import { SuppliesDosagePanel } from './components/SuppliesDosagePanel';
import { SystemAdminPanel } from './components/SystemAdminPanel';
import { WasteManagementPanel } from './components/WasteManagementPanel';
import type {
  ActiveModule,
  AreaEnvironment,
  AreaType,
  AuditRecord,
  ChangeHistoryEntry,
  ChecklistTaskExecution,
  FloorZone,
  KitDeliveryRecord,
  KpiIndicator,
  PacReprocessRecord,
  PhotoAsset,
  ProcessCharacterization,
  RoleFunctionManual,
  ShiftId,
  ShiftSchedule,
  SupplyProduct,
  UserSession,
  WasteLogRecord,
} from './types/cleanaudit';
import { exportToExcel, type ExportDocumentPayload } from './utils/exporters';
import { formatSqm, generateId } from './utils/format';
import {
  createDefaultWorkspaceState,
  loadWorkspaceState,
  processImageFile,
  purgeWorkspaceForUninstall,
  saveWorkspaceState,
  type WorkspaceState,
} from './utils/storage';

const ROLE_DISPLAY: Record<UserSession['role'], string> = {
  coordinacion: 'Coordinación / Admin',
  supervision: 'Supervisión / Auditoría',
  operario: 'Operario Aseo',
};

const MODULE_TITLE: Record<ActiveModule, string> = {
  dashboard: 'Tablero Ejecutivo (KPI)',
  areas: 'Niveles y Áreas (Sótano–P10)',
  operacion: 'Ejecución y Check-list',
  upload: 'Carga Directa Fotos',
  insumos: 'Insumos, Dosificación y FDS',
  residuos: 'Residuos Sólidos (PGIRS)',
  audits: 'Auditoría ISO 19011 y PAC',
  phva: 'Ciclo PHVA y CESGE-GA-CP-01',
  informes: 'Informes (PDF / Excel / Word)',
  manual: 'Manual de Funciones',
  sistema: 'Edición, Instalación y Sistema',
};

export default function App() {
  const initialDefault = useMemo(() => createDefaultWorkspaceState(), []);
  const [floors, setFloors] = useState<FloorZone[]>(initialDefault.floors);
  const [environments, setEnvironments] = useState<AreaEnvironment[]>(initialDefault.environments);
  const [audits, setAudits] = useState<AuditRecord[]>(initialDefault.audits);
  const [shifts, setShifts] = useState<ShiftSchedule[]>(initialDefault.shifts);
  const [supplies, setSupplies] = useState<SupplyProduct[]>(initialDefault.supplies);
  const [kitDeliveries, setKitDeliveries] = useState<KitDeliveryRecord[]>(
    initialDefault.kitDeliveries
  );
  const [executions, setExecutions] = useState<ChecklistTaskExecution[]>(
    initialDefault.checklistExecutions
  );
  const [wasteLogs, setWasteLogs] = useState<WasteLogRecord[]>(initialDefault.wasteLogs);
  const [pacs, setPacs] = useState<PacReprocessRecord[]>(initialDefault.pacs);
  const [kpis, setKpis] = useState<KpiIndicator[]>(initialDefault.kpis);
  const [characterization, setCharacterization] = useState<ProcessCharacterization>(
    initialDefault.characterization
  );
  const [roleManuals, setRoleManuals] = useState<RoleFunctionManual[]>(initialDefault.roleManuals);
  const [changeHistory, setChangeHistory] = useState<ChangeHistoryEntry[]>(
    initialDefault.changeHistory
  );
  const [session, setSession] = useState<UserSession>(initialDefault.session);
  const [installedAt, setInstalledAt] = useState<string>(initialDefault.installedAt);
  const [isLoaded, setIsLoaded] = useState(false);

  const [activeModule, setActiveModule] = useState<ActiveModule>('dashboard');
  const [selectedFloorId, setSelectedFloorId] = useState<string>('piso-2');
  const [selectedAreaType, setSelectedAreaType] = useState<'all' | AreaType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [photoManagerEnvId, setPhotoManagerEnvId] = useState<string | null>(null);
  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    env?: AreaEnvironment;
  }>({ open: false, mode: 'create' });
  const [lightboxState, setLightboxState] = useState<{
    envId: string;
    index: number;
  } | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3500);
  };

  const logChange = (module: string, action: string, detail: string) => {
    const entry: ChangeHistoryEntry = {
      id: generateId('chg'),
      timestamp: new Date().toISOString(),
      actorName: session.name,
      actorRole: session.role,
      module,
      action,
      detail,
    };
    setChangeHistory((prev) => [entry, ...prev]);
  };

  useEffect(() => {
    let active = true;
    loadWorkspaceState().then((state) => {
      if (!active) return;
      setFloors(state.floors);
      setEnvironments(state.environments);
      setAudits(state.audits);
      setShifts(state.shifts);
      setSupplies(state.supplies);
      setKitDeliveries(state.kitDeliveries);
      setExecutions(state.checklistExecutions);
      setWasteLogs(state.wasteLogs);
      setPacs(state.pacs);
      setKpis(state.kpis);
      setCharacterization(state.characterization);
      setRoleManuals(state.roleManuals);
      setChangeHistory(state.changeHistory);
      setSession(state.session);
      setInstalledAt(state.installedAt);
      setIsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    const state: WorkspaceState = {
      floors,
      environments,
      audits,
      shifts,
      supplies,
      kitDeliveries,
      checklistExecutions: executions,
      wasteLogs,
      pacs,
      kpis,
      characterization,
      roleManuals,
      changeHistory,
      session,
      installedAt,
    };
    saveWorkspaceState(state);
  }, [
    floors,
    environments,
    audits,
    shifts,
    supplies,
    kitDeliveries,
    executions,
    wasteLogs,
    pacs,
    kpis,
    characterization,
    roleManuals,
    changeHistory,
    session,
    installedAt,
    isLoaded,
  ]);

  const sortedFloors = useMemo(() => floors.slice().sort((a, b) => a.order - b.order), [floors]);
  const activeFloor = floors.find((f) => f.id === selectedFloorId) ?? null;

  const officialTotalSqm = useMemo(
    () =>
      environments
        .filter((e) => e.countsInOfficial61)
        .reduce((sum, e) => sum + e.areaSqm, 0),
    [environments]
  );

  const categoriesForCurrentScope = useMemo(() => {
    const scoped =
      selectedFloorId === 'all'
        ? environments
        : environments.filter((e) => e.floorId === selectedFloorId);
    return Array.from(new Set(scoped.map((e) => e.category))).sort();
  }, [environments, selectedFloorId]);

  const filteredEnvironments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return environments.filter((env) => {
      if (selectedFloorId !== 'all' && env.floorId !== selectedFloorId) return false;
      if (selectedAreaType !== 'all' && env.areaType !== selectedAreaType) return false;
      if (selectedCategory !== 'all' && env.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        env.code.toLowerCase().includes(q) ||
        env.name.toLowerCase().includes(q) ||
        env.category.toLowerCase().includes(q) ||
        env.requirements.toLowerCase().includes(q)
      );
    });
  }, [environments, selectedFloorId, selectedAreaType, selectedCategory, searchQuery]);

  const scopeTotalSqm = useMemo(
    () => filteredEnvironments.reduce((sum, e) => sum + e.areaSqm, 0),
    [filteredEnvironments]
  );

  const canAdminEdit = session.role === 'coordinacion';

  // Handlers
  const handleSavePhotos = (environmentId: string, photos: PhotoAsset[]) => {
    setEnvironments((prev) =>
      prev.map((env) =>
        env.id === environmentId
          ? { ...env, photos, updatedAt: new Date().toISOString() }
          : env
      )
    );
    showToast('Fotografías actualizadas en plataforma.');
  };

  const handleQuickDropFiles = async (env: AreaEnvironment, files: FileList) => {
    try {
      const processed = await Promise.all(Array.from(files).map((f) => processImageFile(f)));
      const now = new Date().toISOString();
      const newPhotos: PhotoAsset[] = processed.map((item, idx) => ({
        id: generateId('photo'),
        url: item.dataUrl,
        label: item.fileName.replace(/\.[^.]+$/, '') || 'Fotografía estándar',
        isPrimary: idx === 0,
        uploadedAt: now,
        source: 'upload',
        dimensions: item.dimensions,
      }));

      setEnvironments((prev) =>
        prev.map((item) => {
          if (item.id !== env.id) return item;
          const prevCleared = item.photos.map((p) => ({ ...p, isPrimary: false }));
          return {
            ...item,
            photos: [...newPhotos, ...prevCleared],
            updatedAt: now,
          };
        })
      );
      showToast(`Se cargó ${newPhotos.length} foto(s) en ${env.code}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo cargar la imagen.');
    }
  };

  const handleSaveEnvironment = (saved: AreaEnvironment) => {
    const exists = environments.some((e) => e.id === saved.id);
    setEnvironments((prev) =>
      exists ? prev.map((e) => (e.id === saved.id ? saved : e)) : [...prev, saved]
    );
    logChange(
      'Niveles y Áreas',
      exists ? `Actualización de ${saved.code}` : `Creación de ${saved.code}`,
      `${saved.name} (${formatSqm(saved.areaSqm)})`
    );
    setSelectedFloorId(saved.floorId);
    showToast(`${saved.code} guardado correctamente.`);
  };

  const handleDeleteEnvironment = (environmentId: string) => {
    const target = environments.find((e) => e.id === environmentId);
    setEnvironments((prev) => prev.filter((e) => e.id !== environmentId));
    if (target) {
      logChange('Niveles y Áreas', `Eliminación de ${target.code}`, target.name);
    }
    showToast('Espacio eliminado del inventario.');
  };

  const handleApplyBatch = (
    updates: { environmentId: string; photo: PhotoAsset; insertMode: 'replace_primary' | 'add' }[],
    creations: AreaEnvironment[]
  ) => {
    const now = new Date().toISOString();
    setEnvironments((prev) => {
      let next = prev.map((env) => {
        const envUpdates = updates.filter((u) => u.environmentId === env.id);
        if (envUpdates.length === 0) return env;
        let currentPhotos = [...env.photos];
        for (const u of envUpdates) {
          if (u.insertMode === 'replace_primary') {
            currentPhotos = [
              { ...u.photo, isPrimary: true },
              ...currentPhotos.map((p) => ({ ...p, isPrimary: false })),
            ];
          } else {
            const hasPrimary = currentPhotos.some((p) => p.isPrimary);
            currentPhotos = [...currentPhotos, { ...u.photo, isPrimary: !hasPrimary }];
          }
        }
        return { ...env, photos: currentPhotos, updatedAt: now };
      });
      if (creations.length > 0) next = [...next, ...creations];
      return next;
    });
    showToast('Imágenes guardadas en la plataforma.');
  };

  const handleExportFullJson = () => {
    const payload: WorkspaceState = {
      floors,
      environments,
      audits,
      shifts,
      supplies,
      kitDeliveries,
      checklistExecutions: executions,
      wasteLogs,
      pacs,
      kpis,
      characterization,
      roleManuals,
      changeHistory,
      session,
      installedAt,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cesge-aseo-residuos-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo completo JSON descargado.');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as Partial<WorkspaceState>;
        if (Array.isArray(parsed.floors) && Array.isArray(parsed.environments)) {
          setFloors(parsed.floors);
          setEnvironments(parsed.environments);
          if (Array.isArray(parsed.audits)) setAudits(parsed.audits);
          if (Array.isArray(parsed.shifts)) setShifts(parsed.shifts);
          if (Array.isArray(parsed.supplies)) setSupplies(parsed.supplies);
          if (Array.isArray(parsed.wasteLogs)) setWasteLogs(parsed.wasteLogs);
          if (Array.isArray(parsed.pacs)) setPacs(parsed.pacs);
          showToast('Respaldo restaurado correctamente.');
        } else {
          showToast('El archivo no tiene un formato válido de respaldo CESGE.');
        }
      } catch {
        showToast('Error al leer el archivo de respaldo.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const buildInventoryExportPayload = (): ExportDocumentPayload => ({
    fileNameBase: `Inventario-CESGE-${selectedFloorId}`,
    documentTitle:
      selectedFloorId === 'all'
        ? 'Inventario Completo CESGE (Sótano a Piso 10)'
        : `Inventario ${activeFloor?.name ?? 'Nivel'} — CESGE`,
    subtitle: `61 ambientes oficiales (2.862,69 m²) + Baños y Zonas Comunes · Filtro actual: ${filteredEnvironments.length} espacios`,
    metadataLines: [
      `Centro de Servicios y Gestión Empresarial (CESGE) — SENA`,
      `Total metraje mostrado: ${formatSqm(scopeTotalSqm)}`,
    ],
    sections: [
      {
        title: 'Detalle de Espacios y Requerimientos',
        headers: ['Nivel', 'Código', 'Nombre', 'Tipología', 'Categoría', 'Área (m²)', 'Requerimientos Especiales'],
        rows: filteredEnvironments.map((e) => [
          floors.find((f) => f.id === e.floorId)?.name ?? e.floorId,
          e.code,
          e.name,
          e.areaType,
          e.category,
          e.areaSqm > 0 ? e.areaSqm.toFixed(2) : 'N/A',
          e.requirements,
        ]),
      },
    ],
  });

  const handleToggleShiftClose = (shiftId: ShiftId) => {
    setShifts((prev) =>
      prev.map((s) => {
        if (s.id !== shiftId) return s;
        const nextClosed = !s.closedToday;
        return {
          ...s,
          closedToday: nextClosed,
          closedAt: nextClosed ? new Date().toISOString() : undefined,
          closedBy: nextClosed ? session.name : undefined,
        };
      })
    );
    showToast('Estado de cierre de turno actualizado.');
  };

  const photoManagerEnv = photoManagerEnvId
    ? environments.find((e) => e.id === photoManagerEnvId) ?? null
    : null;
  const lightboxEnv = lightboxState
    ? environments.find((e) => e.id === lightboxState.envId) ?? null
    : null;

  const navItems: {
    group: string;
    items: { id: ActiveModule; label: string; icon: React.ReactNode; badge?: string }[];
  }[] = [
    {
      group: 'Operación (Pasos 1–6)',
      items: [
        {
          id: 'dashboard',
          label: 'Tablero Ejecutivo',
          icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'areas',
          label: 'Pisos y Fichas m²',
          icon: <Layers className="w-4 h-4 shrink-0" />,
          badge: String(environments.length),
        },
        {
          id: 'operacion',
          label: 'Check-list y Turnos',
          icon: <ClipboardList className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'insumos',
          label: 'Insumos y FDS',
          icon: <FlaskConical className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'residuos',
          label: 'Residuos PGIRS',
          icon: <Recycle className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'audits',
          label: 'Auditoría ISO y PAC',
          icon: <ClipboardCheck className="w-4 h-4 shrink-0" />,
          badge: String(pacs.filter((p) => p.status !== 'cerrado').length),
        },
      ],
    },
    {
      group: 'Gestión y Documentación',
      items: [
        {
          id: 'phva',
          label: 'PHVA y Caracterización',
          icon: <GitBranch className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'informes',
          label: 'Informes y Descargas',
          icon: <FileBarChart2 className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'manual',
          label: 'Manual de Funciones',
          icon: <BookOpen className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'sistema',
          label: 'Edición e Instalación',
          icon: <Settings2 className="w-4 h-4 shrink-0" />,
        },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveModule('dashboard');
              setMobileMenuOpen(false);
            }}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            CESGE Aseo y PGIRS
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Cerrar menú"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navItems.map((section) => (
            <div key={section.group}>
              <div className="px-2.5 mb-1.5 text-[11px] font-semibold text-slate-400">
                {section.group}
              </div>
              <nav className="space-y-0.5">
                {section.items.map((item) => {
                  const active = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveModule(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        {item.icon}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            active ? 'text-slate-300' : 'text-slate-400'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}

          {/* Quick Floors Navigation (Sótano to Piso 10) */}
          <div>
            <div className="px-2.5 mb-1.5 text-[11px] font-semibold text-slate-400">
              Niveles (Sótano a Piso 10)
            </div>
            <div className="space-y-0.5">
              {sortedFloors.map((floor) => {
                const count = environments.filter((e) => e.floorId === floor.id).length;
                const isSelected = activeModule === 'areas' && selectedFloorId === floor.id;
                return (
                  <button
                    key={floor.id}
                    type="button"
                    onClick={() => {
                      setSelectedFloorId(floor.id);
                      setSelectedCategory('all');
                      setActiveModule('areas');
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full px-3 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-teal-50 text-teal-900 font-semibold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="truncate">{floor.name}</span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-400">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Role & Backup Controls */}
        <div className="p-3 border-t border-slate-200 space-y-1.5 bg-slate-50/70">
          <button
            type="button"
            onClick={() => setRoleModalOpen(true)}
            className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-teal-600 text-left transition-colors cursor-pointer"
          >
            <div className="text-[11px] font-bold text-slate-900 truncate flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span className="truncate">{ROLE_DISPLAY[session.role]}</span>
            </div>
            <div className="text-[10px] text-slate-500 truncate mt-0.5">
              {session.name} · Cambiar rol
            </div>
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleExportFullJson}
              className="px-2 py-1.5 rounded-md text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 flex items-center justify-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Respaldo
            </button>

            <input
              ref={importInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportBackup}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="px-2 py-1.5 rounded-md text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 flex items-center justify-center gap-1 cursor-pointer"
            >
              <Upload className="w-3 h-3" />
              Restaurar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (3-zone contract) */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir navegación"
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate flex items-center gap-2">
              <span className="font-semibold text-slate-900 whitespace-nowrap">
                {MODULE_TITLE[activeModule]}
              </span>
              {activeModule === 'areas' && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    /
                  </span>
                  <span className="truncate">
                    {selectedFloorId === 'all' ? 'Todos (Sótano–P10)' : activeFloor?.name}
                  </span>
                  <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden sm:inline font-mono text-xs text-emerald-700 font-semibold tabular-nums whitespace-nowrap">
                    {formatSqm(scopeTotalSqm)}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserCheck className="w-3.5 h-3.5 text-teal-700" />
              <span className="hidden sm:inline">{ROLE_DISPLAY[session.role]}</span>
              <span className="sm:hidden">Rol</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeModule === 'dashboard' && (
            <ExecutiveDashboard
              session={session}
              floors={floors}
              environments={environments}
              shifts={shifts}
              audits={audits}
              supplies={supplies}
              kitDeliveries={kitDeliveries}
              wasteLogs={wasteLogs}
              executions={executions}
              pacs={pacs}
              onNavigate={(mod, floorId) => {
                if (floorId) setSelectedFloorId(floorId);
                setActiveModule(mod);
              }}
              onToggleShiftClose={handleToggleShiftClose}
              onOpenRoleModal={() => setRoleModalOpen(true)}
            />
          )}

          {activeModule === 'areas' && (
            <div className="space-y-5">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div>
                  <h1 className="text-[22px] sm:text-2xl font-bold text-slate-900 tracking-tight">
                    {selectedFloorId === 'all'
                      ? `Inventario Completo Sótano a Piso 10 (${filteredEnvironments.length} espacios)`
                      : `${activeFloor?.name ?? 'Nivel'} (${filteredEnvironments.length} espacios)`}
                  </h1>
                  <p className="text-sm text-slate-500 mt-0.5">
                    {activeFloor?.description ??
                      'Medidas en m², tipología (Baños, Ambientes, Zonas Comunes), fotografía estándar y requerimientos.'}
                  </p>
                  {activeFloor && (
                    <p className="text-xs text-teal-800 mt-1 font-medium">
                      Requerimientos de nivel: {activeFloor.specialRequirements}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <ExportButtons
                    compact
                    buildPayload={buildInventoryExportPayload}
                    onExported={(fmt) => showToast(`Inventario exportado en ${fmt}.`)}
                  />
                  {canAdminEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormModalState({ open: true, mode: 'create', env: undefined })
                      }
                      className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Agregar Espacio</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Search & Typology Filter */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar código, ambiente o protocolo..."
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                    {(
                      [
                        { id: 'all', label: 'Todos' },
                        { id: 'ambiente', label: 'Ambientes' },
                        { id: 'bano', label: 'Baños' },
                        { id: 'zona_comun', label: 'Zonas Comunes' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedAreaType(t.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                          selectedAreaType === t.id
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {categoriesForCurrentScope.length > 1 && (
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg cursor-pointer"
                    >
                      <option value="all">Todas las categorías</option>
                      {categoriesForCurrentScope.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveModule('upload')}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Carga masiva de fotografías
                </button>
              </div>

              {/* Floor quick-tabs Sótano to Piso 10 */}
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
                {sortedFloors.map((floor) => {
                  const count = environments.filter((e) => e.floorId === floor.id).length;
                  const active = selectedFloorId === floor.id;
                  return (
                    <button
                      key={floor.id}
                      type="button"
                      onClick={() => {
                        setSelectedFloorId(floor.id);
                        setSelectedCategory('all');
                      }}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {floor.shortName} ({count})
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFloorId('all');
                    setSelectedCategory('all');
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedFloorId === 'all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Todos ({environments.length})
                </button>
              </div>

              {filteredEnvironments.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl py-12 px-6 text-center">
                  <p className="text-sm font-semibold text-slate-800">
                    No se encontraron espacios con este filtro.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                      setSelectedAreaType('all');
                    }}
                    className="mt-3 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium cursor-pointer"
                  >
                    Limpiar filtros
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {filteredEnvironments.map((env) => (
                    <EnvironmentCard
                      key={env.id}
                      environment={env}
                      canEdit={canAdminEdit}
                      onOpenPhotoManager={(target) => setPhotoManagerEnvId(target.id)}
                      onOpenEditModal={(target) =>
                        setFormModalState({ open: true, mode: 'edit', env: target })
                      }
                      onOpenLightbox={(target, idx = 0) =>
                        setLightboxState({ envId: target.id, index: idx })
                      }
                      onQuickDropFiles={handleQuickDropFiles}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeModule === 'operacion' && (
            <OperationsChecklistPanel
              session={session}
              floors={floors}
              environments={environments}
              shifts={shifts}
              executions={executions}
              onAddExecution={(exec) => {
                setExecutions((prev) => [exec, ...prev]);
                if (exec.hasNovelty) {
                  setPacs((prev) => [
                    {
                      id: generateId('pac'),
                      createdAt: new Date().toISOString(),
                      floorId: exec.floorId,
                      environmentId: exec.environmentId,
                      shiftId: exec.shiftId,
                      severity: 'Novedad Locativa',
                      finding: exec.noveltyDescription ?? 'Novedad reportada en turno.',
                      rootCause: 'Reportado por operario en ejecución de turno.',
                      correctiveAction: 'Validar por Supervisión y escalar a Mantenimiento.',
                      responsible: exec.operatorName,
                      dueDate: new Date().toISOString().slice(0, 10),
                      status: 'abierto',
                    },
                    ...prev,
                  ]);
                }
                showToast('Check-list operativo registrado.');
              }}
              onUpdateExecutionStatus={(executionId, status, validatorName) => {
                setExecutions((prev) =>
                  prev.map((ex) =>
                    ex.id === executionId
                      ? {
                          ...ex,
                          status,
                          validatedBy: validatorName,
                          validatedAt: new Date().toISOString(),
                        }
                      : ex
                  )
                );
                showToast(`Estado actualizado a ${status}.`);
              }}
              onOpenBatchUpload={() => setActiveModule('upload')}
            />
          )}

          {activeModule === 'upload' && (
            <BatchUploadPanel
              floors={sortedFloors}
              environments={environments}
              activeFloorId={selectedFloorId}
              onApplyBatch={handleApplyBatch}
              onNavigateToAreas={(floorId) => {
                if (floorId) setSelectedFloorId(floorId);
                setActiveModule('areas');
              }}
            />
          )}

          {activeModule === 'insumos' && (
            <SuppliesDosagePanel
              session={session}
              floors={floors}
              environments={environments}
              supplies={supplies}
              kitDeliveries={kitDeliveries}
              onRegisterKit={(kit) => {
                setKitDeliveries((prev) => [kit, ...prev]);
                showToast('Entrega de kit y verificación EPP/FDS registrada.');
              }}
              onUpdateSupply={(updated) => {
                setSupplies((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
                logChange(
                  'Insumos y Stock',
                  `Actualización de ${updated.name}`,
                  `Stock: ${updated.currentStock} ${updated.unit}, Consumo: ${updated.consumedThisMonth}`
                );
                showToast('Stock e insumo actualizados.');
              }}
            />
          )}

          {activeModule === 'residuos' && (
            <WasteManagementPanel
              session={session}
              floors={floors}
              wasteLogs={wasteLogs}
              onAddWasteLog={(log) => {
                setWasteLogs((prev) => [log, ...prev]);
                showToast('Pesaje PGIRS guardado correctamente.');
              }}
              onMarkDelivered={(id, managerName, manifestCode) => {
                setWasteLogs((prev) =>
                  prev.map((w) =>
                    w.id === id
                      ? { ...w, deliveredToManager: true, managerName, manifestCode }
                      : w
                  )
                );
                showToast(`Entrega registrada con manifiesto ${manifestCode}.`);
              }}
            />
          )}

          {activeModule === 'audits' && (
            <AuditPanel
              session={session}
              floors={floors}
              environments={environments}
              audits={audits}
              pacs={pacs}
              onAddAudit={(record, autoPacs) => {
                setAudits((prev) => [record, ...prev]);
                if (autoPacs && autoPacs.length > 0) {
                  setPacs((prev) => [...autoPacs, ...prev]);
                  showToast(
                    `Auditoría guardada. Se abrieron ${autoPacs.length} orden(es) de reproceso / PAC.`
                  );
                } else {
                  showToast('Auditoría registrada correctamente.');
                }
              }}
              onUpdatePac={(updated) => {
                setPacs((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
                showToast('Plan de Acción Correctiva (PAC) actualizado.');
              }}
              onAddPac={(pac) => {
                setPacs((prev) => [pac, ...prev]);
                showToast('Alerta de reproceso inmediato emitida.');
              }}
            />
          )}

          {activeModule === 'phva' && (
            <PhvaCharacterizationPanel
              session={session}
              characterization={characterization}
              kpis={kpis}
              onUpdateCharacterization={(updated) => {
                setCharacterization(updated);
                logChange(
                  'Caracterización',
                  'Actualización Ficha CESGE-GA-CP-01',
                  `Responsable: ${updated.leader}`
                );
                showToast('Caracterización actualizada.');
              }}
              onUpdateKpi={(updated) => {
                setKpis((prev) => prev.map((k) => (k.id === updated.id ? updated : k)));
                logChange('Indicadores KPI', `Modificación ${updated.name}`, `Meta: ${updated.targetLabel}`);
                showToast('Indicador KPI actualizado.');
              }}
              onExported={(msg) => showToast(msg)}
            />
          )}

          {activeModule === 'informes' && (
            <ReportsExportPanel
              floors={floors}
              environments={environments}
              shifts={shifts}
              executions={executions}
              audits={audits}
              supplies={supplies}
              kitDeliveries={kitDeliveries}
              wasteLogs={wasteLogs}
              pacs={pacs}
              kpis={kpis}
              onExported={(msg) => showToast(msg)}
            />
          )}

          {activeModule === 'manual' && (
            <FunctionManualPanel
              session={session}
              manuals={roleManuals}
              onUpdateManual={(updated) => {
                setRoleManuals((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
                logChange('Manual de Funciones', `Actualización ${updated.roleTitle}`, 'Responsabilidades actualizadas en tiempo real.');
                showToast('Manual de funciones actualizado.');
              }}
              onExported={(msg) => showToast(msg)}
            />
          )}

          {activeModule === 'sistema' && (
            <SystemAdminPanel
              session={session}
              floors={floors}
              shifts={shifts}
              changeHistory={changeHistory}
              installedAt={installedAt}
              environmentsCount={environments.length}
              totalOfficialSqm={officialTotalSqm}
              auditsCount={audits.length}
              wasteLogsCount={wasteLogs.length}
              onUpdateFloor={(updated) => {
                setFloors((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
                logChange('Configuración Niveles', `Edición ${updated.name}`, updated.specialRequirements);
                showToast(`Nivel ${updated.name} actualizado.`);
              }}
              onUpdateShift={(updated) => {
                setShifts((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
                logChange('Jornadas', `Edición jornada ${updated.name}`, updated.schedule);
                showToast(`Jornada ${updated.name} actualizada.`);
              }}
              onExportFullJson={handleExportFullJson}
              onExportFullExcel={() => {
                exportToExcel(buildInventoryExportPayload());
                showToast('Consolidado Excel exportado.');
              }}
              onReinitializeBaseData={() => {
                const fresh = createDefaultWorkspaceState();
                setFloors(fresh.floors);
                setEnvironments(fresh.environments);
                setSupplies(fresh.supplies);
                setKpis(fresh.kpis);
                setCharacterization(fresh.characterization);
                setRoleManuals(fresh.roleManuals);
                logChange('Sistema', 'Recarga de Datos Maestros CESGE', 'Conservando registros históricos operativos.');
                showToast('Datos maestros CESGE recargados conservando históricos.');
              }}
              onCleanUninstall={async () => {
                await purgeWorkspaceForUninstall();
                showToast('Base de datos local y caché purgadas limpiamente.');
              }}
            />
          )}
        </main>
      </div>

      {/* Role Login Modal */}
      {roleModalOpen && (
        <RoleLoginModal
          currentSession={session}
          onClose={() => setRoleModalOpen(false)}
          onLogin={(nextSession) => {
            setSession(nextSession);
            showToast(`Sesión iniciada como ${ROLE_DISPLAY[nextSession.role]}.`);
          }}
        />
      )}

      {/* Photo Manager Modal */}
      {photoManagerEnv && (
        <PhotoManagerModal
          environment={photoManagerEnv}
          onClose={() => setPhotoManagerEnvId(null)}
          onSavePhotos={handleSavePhotos}
        />
      )}

      {/* Environment Create/Edit Modal */}
      {formModalState.open && (
        <EnvironmentFormModal
          mode={formModalState.mode}
          initialFloorId={selectedFloorId}
          floors={floors}
          environment={formModalState.env}
          onClose={() => setFormModalState({ open: false, mode: 'create' })}
          onSave={handleSaveEnvironment}
          onDelete={handleDeleteEnvironment}
        />
      )}

      {/* Fullscreen Photo Lightbox */}
      {lightboxEnv && (
        <PhotoLightboxModal
          environment={lightboxEnv}
          initialIndex={lightboxState?.index ?? 0}
          onClose={() => setLightboxState(null)}
          onManagePhotos={(target) => setPhotoManagerEnvId(target.id)}
        />
      )}

      {/* Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-lg shadow-lg text-xs font-medium flex items-center gap-2 border border-slate-700"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
