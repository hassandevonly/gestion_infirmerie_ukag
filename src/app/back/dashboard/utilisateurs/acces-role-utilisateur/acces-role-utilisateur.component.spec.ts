import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AccesRoleUtilisateurComponent } from './acces-role-utilisateur.component';

describe('AccesRoleUtilisateurComponent', () => {
  let component: AccesRoleUtilisateurComponent;
  let fixture: ComponentFixture<AccesRoleUtilisateurComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AccesRoleUtilisateurComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AccesRoleUtilisateurComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
