import { of } from 'rxjs';
import { ModalServiceService } from '@services/modal/modal-service.service';
import { CheckboxGroupEditComponent } from './checkbox-group-edit/checkbox-group-edit.component';
import { getInputGroups } from '@pages/edit/config/edit-data-config';
import { TranslateService } from '@ngx-translate/core';
import { appConfig } from '@app/app.config';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { CheckboxGroupComponent } from '@components/checkbox-group/checkbox-group.component';

describe('CheckboxGroupComponent', () => {
  let component: CheckboxGroupComponent;
  let fixture: ComponentFixture<CheckboxGroupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CheckboxGroupComponent],
      providers: appConfig.providers,
    }).compileComponents();

    fixture = TestBed.createComponent(CheckboxGroupComponent);
    component = fixture.componentInstance;
    const formInput = getInputGroups(TestBed.inject(TranslateService)).find(
      (input) => input.type === 'CheckboxGroupComponent',
    )!;
    fixture.componentRef.setInput('data', formInput.data);
    fixture.autoDetectChanges();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('settles after rendering and updates checked options without repeated model writes', async () => {
    await fixture.whenStable();
    const inputs: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('input[type="checkbox"]');
    expect(inputs[0].checked).toBeFalse();

    const option: HTMLLabelElement = fixture.nativeElement.querySelector('label[nz-checkbox]');
    option.click();
    await fixture.whenStable();
    expect(component.data.defaultValue?.[0].checked).toBeTrue();
    expect(inputs[0].checked).toBeTrue();
    const selected = component.selectedValues;
    expect(component.selectedValues).toBe(selected);

    component.data.defaultValue = [{ value: 3, label: 'Replacement', checked: true }];
    expect(component.selectedValues).toEqual([3]);
    expect(component.selectedValues).not.toBe(selected);
  });

  it('reports an empty required selection after an option is cleared', () => {
    component.data.required = true;
    component.data.requiredMessage = 'Choose at least one';
    component.data.defaultValue = [{ value: 1, label: 'Option 1', checked: true }];

    component.onSelectionChange([]);
    expect(component.data.defaultValue[0].checked).toBeFalse();
    expect(component.hasRequiredError).toBeTrue();

    component.onSelectionChange([1]);
    expect(component.data.defaultValue[0].checked).toBeTrue();
    expect(component.hasRequiredError).toBeFalse();
  });

  it('opens its editor and publishes changes only when saved', () => {
    const open = spyOn(TestBed.inject(ModalServiceService), 'openModal').and.returnValue(
      of(undefined),
    );
    const edited = spyOn(component.edited, 'emit');
    component.edit();
    expect(open).toHaveBeenCalledWith(
      jasmine.objectContaining({
        modalContent: CheckboxGroupEditComponent,
        modalData: component.data,
      }),
    );
    expect(edited).not.toHaveBeenCalled();
    open.and.returnValue(of(true));
    component.edit();
    expect(edited).toHaveBeenCalledOnceWith(component.data);
  });
});
