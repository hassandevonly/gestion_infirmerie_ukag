export type AppRole = 'Admin' | 'Medecin' | 'Logistique' | 'Gestionnaire';

export function normalizeRole(role: string | null): string | null {
  if (!role) {
    return null;
  }
  if (role === 'Médecin') {
    return 'Medecin';
  }
  return role;
}

export function canViewRapports(role: string | null): boolean {
  const r = normalizeRole(role);
  return r === 'Admin' || r === 'Gestionnaire';
}

export function canViewNotifications(role: string | null): boolean {
  const r = normalizeRole(role);
  return r === 'Admin' || r === 'Logistique' || r === 'Gestionnaire';
}

export function canManageConsultations(role: string | null): boolean {
  const r = normalizeRole(role);
  return r === 'Medecin' || r === 'Admin' || r === 'Gestionnaire';
}

export function canViewMedicaments(role: string | null): boolean {
  const r = normalizeRole(role);
  return r === 'Medecin' || r === 'Admin' || r === 'Gestionnaire' || r === 'Logistique';
}

export function canManageMedicaments(role: string | null): boolean {
  const r = normalizeRole(role);
  return r === 'Admin' || r === 'Gestionnaire' || r === 'Logistique';
}

export function canManageUsers(role: string | null): boolean {
  const r = normalizeRole(role);
  return r === 'Admin' || r === 'Gestionnaire';
}

export function canViewParametres(role: string | null): boolean {
  return normalizeRole(role) === 'Admin';
}
