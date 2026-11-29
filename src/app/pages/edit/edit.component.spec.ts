import { appConfig } from '@app/app.config';
import { FormBuilderStore } from '@app/core/form-builder.store';
import { inputFixture, mockStorage, projectFixture, sectionFixture } from '@app/testing/fixtures';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { CdkDrag, CdkDropList } from '@angular/cdk/drag-drop';
import type { FormInputData } from '@interfaces/form-input-data';
import { ComponentService } from '@services/component.service';
import { EditComponent } from '@pages/edit/edit.component';
import type { EditList } from './interfaces/edit-list';

describe('EditComponent', () => {
  let component: EditComponent;
  let fixture: ComponentFixture<EditComponent>;
  let store: FormBuilderStore;

  beforeEach(() => {
    mockStorage();
    TestBed.configureTestingModule({
      imports: [EditComponent],
      providers: appConfig.providers,
    });
    fixture = TestBed.createComponent(EditComponent);
    component = fixture.componentInstance;
    store = TestBed.inject(FormBuilderStore);
    fixture.componentRef.setInput('inlineEdit', { enabled: true });
    fixture.detectChanges();
  });

  it('starts with no components when the store has no project', () => {
    expect(component.editList()).toEqual([]);
    expect(component.names()).toEqual([]);
  });

  it('reactively mirrors the current project edit list', () => {
    const editList: EditList[] = [
      { id: 'input', data: inputFixture('input', { customTitle: 'Question' }) },
      { id: 'section', data: sectionFixture('section') },
    ];

    store.project.set(projectFixture({ editList }));
    fixture.detectChanges();

    expect(component.editList()).toEqual(editList);
    expect(component.names()).toEqual(['Question']);
    expect(TestBed.inject(ComponentService).component$.value).toEqual(editList);
  });

  it('pushes editor removals back into the project store', () => {
    const editList: EditList[] = [{ id: 'input', data: inputFixture('input') }];
    store.project.set(projectFixture({ editList }));
    fixture.detectChanges();

    component.removeEditComponent(component.editList()[0]);

    expect(component.editList()).toEqual([]);
    expect(store.project()?.editList).toEqual([]);
  });

  it('clears editor state when the active project has no components', () => {
    store.project.set(projectFixture({ editList: [{ id: 'input', data: inputFixture('input') }] }));
    fixture.detectChanges();
    store.project.set(projectFixture({ editList: [] }));
    fixture.detectChanges();

    expect(component.editList()).toEqual([]);
    expect(component.getAllFormInputs()).toEqual([]);
  });

  it('tracks names inside sections and releases them when their questions are removed', () => {
    const section = sectionFixture('section', [
      inputFixture('nested', { customTitle: 'nestedName' }),
    ]);
    section.customTitle = 'sectionName';
    store.project.set(projectFixture({ editList: [{ id: 'section', data: section }] }));
    fixture.detectChanges();

    expect(component.names()).toEqual(['sectionName', 'nestedName']);
    component.removeSectionComponent(component.editList()[0].data as typeof section, 'nested');
    expect(component.names()).toEqual(['sectionName']);
  });

  it('keeps editor references when its own updates are reflected by the store', () => {
    store.project.set(projectFixture({ editList: [{ id: 'input', data: inputFixture('input') }] }));
    fixture.detectChanges();
    const entry = component.editList()[0];

    component.pushToStore();
    fixture.detectChanges();

    expect(component.editList()[0]).toBe(entry);
    entry.data.customTitle = 'newName';
    component.updateName();
    fixture.detectChanges();
    expect(store.project()?.editList?.[0].data.customTitle).toBe('newName');
    expect(TestBed.inject(ComponentService).component$.value[0].data.customTitle).toBe('newName');
  });

  it('rejects drops into locked sections and drops from them', () => {
    const section = sectionFixture('locked', [inputFixture('nested')]);
    section.reorderEnabled = true;
    store.project.set(projectFixture({ editList: [{ id: 'locked', data: section }] }));
    fixture.detectChanges();

    const draggable = {
      data: inputFixture('palette-item'),
      dropContainer: { id: 'sectionDropList' },
    } as CdkDrag;
    const lockedList = { id: 'locked' } as CdkDropList<FormInputData[]>;
    const formList = { id: 'sectionDropList' } as CdkDropList<FormInputData[]>;

    expect(component.sectionDropListEnterPredicate(draggable, lockedList)).toBeFalse();

    const draggableFromLockedSection = {
      data: inputFixture('nested'),
      dropContainer: lockedList,
    } as CdkDrag;
    expect(
      component.sectionDropListEnterPredicate(draggableFromLockedSection, formList),
    ).toBeFalse();
  });
});
