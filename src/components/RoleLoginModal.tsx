import React, { useState } from 'react';
import { Check, KeyRound, ShieldCheck, UserCheck, X } from 'lucide-react';
import type { ShiftId, UserRole, UserSession } from '../types/cleanaudit';

interface RoleLoginModalProps {
  currentSession: UserSession;
  onClose: () => void;
  onLogin: (session: UserSession) => void;
}

const ROLE_PRESETS: {
  role: UserRole;
  title: string;
  defaultName: string;
  defaultEmail: string;
  defaultDoc: string;
  permissions: string[];
}[] = [
  {
    role: 'coordinacion',
    title: 'Coordinación / Administrador',
    defaultName: 'Coordinación Servicios Generales',
    defaultEmail: 'coordinacion.cesge@sena.edu.co',
    defaultDoc: 'CC 43.820.114',
    permissions: [
      'Configuración y edición en tiempo real de pisos, ambientes, m², insumos y KPIs',
      'Edición del Manual de Funciones, Caracterización e Historial de Cambios',
      'Gestión de instalación, respaldos, purga limpia y exportación total (PDF/Excel/Word)',
    ],
  },
  {
    role: 'supervision',
    title: 'Supervisión / Auditoría',
    defaultName: 'Supervisión Operativa CESGE',
    defaultEmail: 'supervision.cesge@sena.edu.co',
    defaultDoc: 'CC 71.315.490',
    permissions: [
      'Auditoría en campo Lista ISO 19011 y validación fotográfica por piso/jornada',
      'Emisión de órdenes de reproceso inmediato y cierre de Planes de Acción (PAC)',
      'Validación del 100% de áreas, cierre de turno e informes ejecutivos',
    ],
  },
  {
    role: 'operario',
    title: 'Operario de Aseo y Residuos',
    defaultName: 'Luz Marina Gómez',
    defaultEmail: 'operario.cesge@sena.edu.co',
    defaultDoc: 'CC 1.037.612.845',
    permissions: [
      'Consulta de fichas fotográficas, medidas en m² y requerimientos especiales por piso',
      'Solicitud y dosificación de kits químicos con verificación de EPP y FDS',
      'Ejecución de check-list digital, carga de fotos en tiempo real y pesaje de residuos',
    ],
  },
];

export const RoleLoginModal: React.FC<RoleLoginModalProps> = ({
  currentSession,
  onClose,
  onLogin,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(currentSession.role);
  const preset = ROLE_PRESETS.find((r) => r.role === selectedRole) ?? ROLE_PRESETS[0];

  const [name, setName] = useState(
    currentSession.role === selectedRole ? currentSession.name : preset.defaultName
  );
  const [email, setEmail] = useState(
    currentSession.role === selectedRole ? currentSession.email : preset.defaultEmail
  );
  const [documentId, setDocumentId] = useState(
    currentSession.role === selectedRole ? currentSession.documentId : preset.defaultDoc
  );
  const [shiftId, setShiftId] = useState<ShiftId>(currentSession.shiftId ?? 'manana');
  const [accessKey, setAccessKey] = useState('CESGE-SENA-2026');
  const [error, setError] = useState<string | null>(null);

  const handleSelectRole = (role: UserRole) => {
    setSelectedRole(role);
    const p = ROLE_PRESETS.find((item) => item.role === role)!;
    setName(p.defaultName);
    setEmail(p.defaultEmail);
    setDocumentId(p.defaultDoc);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !email.includes('@')) {
      setError('Ingresa nombre completo y correo institucional SENA/CESGE válido.');
      return;
    }
    if (!accessKey.trim()) {
      setError('Ingresa la clave institucional de acceso.');
      return;
    }

    onLogin({
      role: selectedRole,
      name: name.trim(),
      email: email.trim(),
      documentId: documentId.trim() || 'SENA-CESGE',
      shiftId,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="role-login-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0" />
            <div>
              <h2 id="role-login-title" className="text-base font-bold text-slate-900">
                Paso 1 · Inicio de Sesión y Selección de Rol (SENA / CESGE)
              </h2>
              <p className="text-xs text-slate-500">
                Habilitación automática de permisos según perfil institucional.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar acceso institucional"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {ROLE_PRESETS.map((item) => {
              const active = selectedRole === item.role;
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => handleSelectRole(item.role)}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-teal-700 bg-teal-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{item.title}</span>
                    {active && <Check className="w-4 h-4 text-teal-700 shrink-0" />}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                    {item.permissions[0]}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Permissions preview */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="text-xs font-semibold text-slate-800 mb-2">
              Permisos habilitados para {preset.title}
            </div>
            <ul className="space-y-1.5">
              {preset.permissions.map((perm, idx) => (
                <li key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                  <UserCheck className="w-3.5 h-3.5 text-teal-700 mt-0.5 shrink-0" />
                  <span>{perm}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nombre completo
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Correo institucional (SENA / CESGE)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Documento / Identificación
              </label>
              <input
                type="text"
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jornada operativa asignada
              </label>
              <select
                value={shiftId}
                onChange={(e) => setShiftId(e.target.value as ShiftId)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="manana">Mañana (06:00 a.m. – 02:00 p.m.)</option>
                <option value="tarde">Tarde (02:00 p.m. – 10:00 p.m.)</option>
                <option value="noche">Noche (10:00 p.m. – 06:00 a.m.)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Credencial de acceso institucional
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={accessKey}
                onChange={(e) => setAccessKey(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer"
            >
              Ingresar como {preset.title}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
