import { AppNotification, NotificationType } from 'src/app/models/notifications/notification';

export function getNotificationTypeLabel(type: NotificationType): string {
  const labels: Record<NotificationType, string> = {
    stock_critique: 'Stock critique',
    rupture: 'Rupture de stock',
    expiration: 'Expiration proche',
    consultation: 'Consultation',
    ajustement_stock: 'Ajustement de stock',
    rendez_vous: 'Rendez-vous'
  };
  return labels[type] || 'Notification';
}

export function getNotificationActionLink(n: AppNotification): string {
  switch (n.type) {
    case 'stock_critique':
    case 'rupture':
    case 'expiration':
      return '/dashboard/medicaments/list-medicament';
    case 'ajustement_stock':
      return '/dashboard/medicaments/histo-approvisionnement';
    case 'consultation':
      return '/dashboard/consultation/all-consultation';
    default:
      return '/dashboard/home';
  }
}

export function getNotificationActionLabel(type: NotificationType): string {
  switch (type) {
    case 'stock_critique':
    case 'rupture':
    case 'expiration':
      return 'Voir les médicaments';
    case 'ajustement_stock':
      return 'Voir l\'historique de stock';
    case 'consultation':
      return 'Voir les consultations';
    default:
      return 'Aller au tableau de bord';
  }
}
