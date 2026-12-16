import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AppNotification } from 'src/app/models/notifications/notification';
import { NotificationsService } from 'src/app/services/notifications/notifications.service';
import {
  getNotificationActionLabel,
  getNotificationActionLink,
  getNotificationTypeLabel
} from 'src/app/utils/notification.util';

@Component({
  selector: 'app-notifications-page',
  templateUrl: './notifications-page.component.html',
  styleUrls: ['./notifications-page.component.scss']
})
export class NotificationsPageComponent implements OnInit {
  notifications: AppNotification[] = [];
  selected?: AppNotification;

  getTypeLabel = getNotificationTypeLabel;
  getActionLabel = getNotificationActionLabel;
  getActionLink = getNotificationActionLink;

  constructor(
    private notificationsService: NotificationsService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.notificationsService.getAll().subscribe(list => {
      this.notifications = list;
      const id = this.route.snapshot.queryParamMap.get('id');
      if (id) {
        const found = list.find(n => n.id === id);
        if (found) {
          this.ouvrirNotification(found);
        }
      } else if (list.length) {
        this.selected = list[0];
      }
    });
  }

  ouvrirNotification(n: AppNotification): void {
    this.selected = n;
    if (n.id) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { id: n.id },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });
    }
    if (n.id && !n.lu) {
      this.notificationsService.markAsRead(n.id);
      n.lu = true;
    }
  }

  allerVersPage(n: AppNotification): void {
    this.router.navigateByUrl(getNotificationActionLink(n));
  }

  toutMarquerLu(): void {
    this.notificationsService.markAllAsRead().then(() => {
      this.notifications.forEach(n => n.lu = true);
    });
  }
}
