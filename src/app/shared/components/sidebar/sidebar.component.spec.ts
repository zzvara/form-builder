import { appConfig } from '@app/app.config';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { SidebarComponent } from '@components/sidebar/sidebar.component';
import { inputFixture } from '@app/testing/fixtures';
import { TranslateService } from '@ngx-translate/core';

describe('SidebarComponent', () => {
  let component: SidebarComponent;
  let fixture: ComponentFixture<SidebarComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: appConfig.providers,
    });
    fixture = TestBed.createComponent(SidebarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('filters case-insensitively, hides empty groups, and restores them when cleared', () => {
    const groups = [
      {
        groupName: 'Text',
        active: true,
        dropListConnectedTo: () => [],
        groupContents: [inputFixture('text', { title: 'Text input' })],
      },
      {
        groupName: 'Dates',
        active: true,
        dropListConnectedTo: () => [],
        groupContents: [inputFixture('date', { title: 'Date picker' })],
      },
    ];
    component.sidebarData = groups;
    expect(component.sidebarData).toBe(groups);
    component.searchTerm.set('TEXT');
    component.filterItems();
    expect(component.filteredData()).toEqual([groups[0]]);
    expect(groups).toHaveSize(2);
    component.searchTerm.set('missing');
    component.filterItems();
    expect(component.filteredData()).toEqual([]);
    component.clearSearch();
    expect(component.searchTerm()).toBe('');
    expect(component.filteredData()).toEqual(groups);
  });

  it('searches translated component labels', () => {
    const translate = TestBed.inject(TranslateService);
    spyOn(translate, 'instant').and.returnValue('Számmező');
    component.sidebarData = [
      {
        groupName: 'Numbers',
        active: true,
        dropListConnectedTo: () => [],
        groupContents: [inputFixture('number', { title: 'COMPONENTS.NUMBER_INPUT.TITLE' })],
      },
    ];

    component.searchTerm.set('Számmező');
    component.filterItems();

    expect(component.filteredData()[0].groupContents).toHaveSize(1);
  });
});
