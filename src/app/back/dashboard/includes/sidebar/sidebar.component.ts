import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import {
  canManageConsultations,
  canManageMedicaments,
  canViewMedicaments,
  canManageUsers,
  canViewNotifications,
  canViewParametres,
  canViewRapports
} from 'src/app/constants/role-permissions';
import { AppNotification } from 'src/app/models/notifications/notification';
import { AuthService } from 'src/app/services/auth/auth.service';
import { NotificationsService } from 'src/app/services/notifications/notifications.service';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent implements OnInit, OnDestroy {
  private readonly mobileBreakpoint = 992;
  mobileMenuOpen = false;
  userRole$: Observable<string | null>;
  currentUserName$: Observable<string>;
  notifications$: Observable<AppNotification[]>;
  unreadCount$: Observable<number>;

  constructor(
    public authService: AuthService,
    private route: Router,
    private cdr: ChangeDetectorRef,
    private notificationsService: NotificationsService
  ) {
    this.userRole$ = this.authService.getUserRole();
    this.currentUserName$ = this.authService.watchCurrentUserDisplayName();
    this.notifications$ = this.notificationsService.getAll();
    this.unreadCount$ = this.notificationsService.getUnreadCount();
  }

  ngOnInit(): void {
    this.mobileMenuOpen = document.body.classList.contains('sidebar-open');
    this.syncLayoutForViewport();
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    this.closeMobileSidebar();
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.syncLayoutForViewport();
  }

  toggleSidebar(event: Event): void {
    event.preventDefault();

    if (this.isMobileViewport()) {
      const body = document.body;
      if (body.classList.contains('sidebar-open')) {
        this.closeMobileSidebar();
      } else {
        this.openMobileSidebar();
      }
      return;
    }

    const body = document.body;
    body.classList.toggle('sidebar-collapse');
    localStorage.setItem(
      'ukag-sidebar-collapse',
      body.classList.contains('sidebar-collapse') ? '1' : '0'
    );
  }

  closeSidebarIfMobile(): void {
    if (this.isMobileViewport()) {
      this.closeMobileSidebar();
    }
  }

  onSidebarNavClick(event: Event): void {
    if (!this.isMobileViewport()) {
      return;
    }

    const anchor = (event.target as HTMLElement).closest('a.nav-link, a.brand-link');
    if (!anchor) {
      return;
    }

    const href = anchor.getAttribute('href');
    if (href && href.startsWith('/')) {
      this.closeMobileSidebar();
    }
  }

  private isMobileViewport(): boolean {
    return window.innerWidth < this.mobileBreakpoint;
  }

  private openMobileSidebar(): void {
    const body = document.body;
    body.classList.remove('sidebar-collapse');
    body.classList.add('sidebar-open');
    this.mobileMenuOpen = true;
  }

  private closeMobileSidebar(): void {
    document.body.classList.remove('sidebar-open');
    this.mobileMenuOpen = false;
  }

  private syncLayoutForViewport(): void {
    const body = document.body;

    if (this.isMobileViewport()) {
      body.classList.remove('sidebar-collapse');
      if (!body.classList.contains('sidebar-open')) {
        this.closeMobileSidebar();
      }
      return;
    }

    this.closeMobileSidebar();
    if (localStorage.getItem('ukag-sidebar-collapse') === '1') {
      body.classList.add('sidebar-collapse');
    } else {
      body.classList.remove('sidebar-collapse');
    }
  }

  ouvrirNotification(n: AppNotification, event: Event): void {
    event.preventDefault();
    if (n.id && !n.lu) {
      this.notificationsService.markAsRead(n.id);
    }
    this.route.navigate(['/dashboard/notifications'], { queryParams: { id: n.id } });
  }

  onLogout(): void {
    this.authService.deconnexion().then(() => {
      this.route.navigate(['/login']);
    }).catch(error => console.log('Erreur lors de la déconnexion', error));
  }

  canViewRapports = canViewRapports;
  canViewNotifications = canViewNotifications;
  canManageMedicaments = canManageMedicaments;
  canViewMedicaments = canViewMedicaments;
  canManageConsultations = canManageConsultations;
  canManageUsers = canManageUsers;
  canViewParametres = canViewParametres;
}
