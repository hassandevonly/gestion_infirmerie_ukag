export type NotificationType =
  | 'stock_critique'
  | 'rupture'
  | 'expiration'
  | 'consultation'
  | 'ajustement_stock'
  | 'rendez_vous';

export interface AppNotification {
  id?: string;
  titre: string;
  message: string;
  type: NotificationType;
  date: string;
  lu: boolean;
  user_id?: string;
  roles?: string[];
}
