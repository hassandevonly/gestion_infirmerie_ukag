import { roleAccessGuard } from './role-access.guard';

export const consultationAccessGuard = roleAccessGuard(['Medecin', 'Admin', 'Gestionnaire']);
