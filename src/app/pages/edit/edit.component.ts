import type { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { CommonModule } from '@angular/common';
import type { OnChanges, OnInit, QueryList, SimpleChanges } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  Input,
  signal,
  ViewChildren,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';

import { InputHolderComponent } from '@components/input-holder/input-holder.component';
import type { FormInputData } from '@interfaces/form-input-data';
import type { InlineEdit } from '@interfaces/inline-edit';
import type { InputData } from '@interfaces/input-data';
import type { Project } from '@interfaces/project';
import { getSideBarData } from '@pages/edit/config/edit-data-config';
import type { EditList } from '@pages/edit/interfaces/edit-list';
import { LayoutEnum } from '@pages/edit/interfaces/layout-enum';
import type { RepeatedSectionList, SectionList } from '@pages/edit/interfaces/section-list';
import { ProjectService } from '@services/project.service';
import { UndoRedoService } from '@services/undo-redo.service';
import { cloneDeep } from 'lodash-es';
import { v4 as uuidv4 } from 'uuid';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { UndoRedoEnum } from '@app/shared/interfaces/undo-redo-type.enum';
import { InstanceOfSectionListPipe } from '@app/shared/pipes/instance-of-section-list.pipe';
import { InstanceOfFormInputDataPipe } from '@app/shared/pipes/instance-of-form-input-data.pipe';
import { NzContentComponent, NzLayoutComponent, NzSiderComponent } from 'ng-zorro-antd/layout';
import { SidebarComponent } from '@app/shared/components/sidebar/sidebar.component';
import { NzCardComponent } from 'ng-zorro-antd/card';
import { EditNameComponent } from '@app/shared/components/edit-name/edit-name.component';
import { NzOptionComponent, NzSelectComponent } from 'ng-zorro-antd/select';
import { InstanceOfRepeatedSectionPipe } from '@app/shared/pipes/instance-of-repeated-section.pipe';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzCollapseComponent, NzCollapsePanelComponent } from 'ng-zorro-antd/collapse';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { ComponentIconsPipe } from '@app/shared/pipes/used-component-icons.pipe';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzSwitchComponent } from 'ng-zorro-antd/switch';
import { NzInputNumberComponent } from 'ng-zorro-antd/input-number';
import { NzPopoverModule } from 'ng-zorro-antd/popover';
import { ComponentService } from '@app/shared/services/component.service';
import { ModalService } from '@app/shared/services/modal.service';
import { NzTooltipDirective } from 'ng-zorro-antd/tooltip';

@Component({
  selector: 'app-edit',
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.less'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    NzLayoutComponent,
    NzSiderComponent,
    SidebarComponent,
    NzContentComponent,
    DragDropModule,
    InstanceOfSectionListPipe,
    NzCardComponent,
    EditNameComponent,
    TranslatePipe,
    NzSelectComponent,
    InstanceOfRepeatedSectionPipe,
    NzOptionComponent,
    NzPopconfirmModule,
    NzPopoverModule,
    NzDrawerModule,
    InputHolderComponent,
    InstanceOfFormInputDataPipe,
    NzCollapseComponent,
    NzCollapsePanelComponent,
    NzIconModule,
    ComponentIconsPipe,
    NzButtonComponent,
    NzInputNumberComponent,
    NzSwitchComponent,
    NzTooltipDirective,
  ],
})
export class EditComponent implements OnInit, OnChanges {
  private modalService = inject(ModalService);
  private projectService = inject<ProjectService<Project>>(ProjectService);
  private undoRedoService = inject<UndoRedoService<EditList[]>>(UndoRedoService);
  private componentService = inject(ComponentService);
  private translate = inject(TranslateService);
  private instanceOfSectionListPipe = inject(InstanceOfSectionListPipe);
  private instanceOfFormInputDataPipe = inject(InstanceOfFormInputDataPipe);

  @Input() inlineEdit!: InlineEdit;
  @Input() projectId?: string;
  @Input() versionNum?: number;

  @ViewChildren(InputHolderComponent) inputComponents!: QueryList<InputHolderComponent>;

  sideBarData = getSideBarData(this, this.translate);

  private readonly editListState = signal<EditList[]>([]);
  private initialized = false;
  get editList(): EditList[] {
    return this.editListState();
  }
  set editList(value: EditList[]) {
    this.editListState.set(value);
  }
  names: string[] = [];
  isMobileView = false;
  repeatedSettingsDrawerVisible = false;
  activeRepeatedSection: RepeatedSectionList | null = null;

  LayoutEnum = LayoutEnum;

  constructor() {
    this.componentService.component$
      .pipe(takeUntilDestroyed())
      .subscribe((list) => this.editListState.set([...list]));
  }

  ngOnInit() {
    this.initialized = true;
    this.sideBarData = getSideBarData(this, this.translate);
    this.updateViewMode();
    this.loadProject();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (this.initialized && (changes['projectId'] || changes['versionNum'])) {
      this.loadProject();
    }
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.updateViewMode();
  }

  getSectionIds: () => string[] = () =>
    this.editList
      .filter((edit) => this.instanceOfSectionListPipe.transform(edit.data))
      .map((sect) => sect.id);

  private isLockedSection(sectionId: string): boolean {
    return this.editList.some(
      (edit) =>
        this.instanceOfSectionListPipe.transform(edit.data) &&
        (edit.id === sectionId || edit.data.sectionId === sectionId) &&
        edit.data.reorderEnabled,
    );
  }

  getAllFormInputs: () => FormInputData[] = () => {
    return this.editList.flatMap((edit) => this.collectFormInputs(edit.data));
  };

  sectionDropListEnterPredicate: (item: CdkDrag, list: CdkDropList<FormInputData[]>) => boolean = (
    item,
    list,
  ) =>
    item.data &&
    !this.isLockedSection(item.dropContainer?.id ?? '') &&
    !this.isLockedSection(list.id) &&
    (this.instanceOfFormInputDataPipe.transform(item.data) ||
      this.instanceOfFormInputDataPipe.transform(item.data.data));

  /**
   * Saves the current state of the form inputs to the project.
   * It then calls the project service to persist the updated project data.
   * @returns {void}
   */
  saveForm(): void {
    const project = this.projectService.searchData(this.projectId!)[0];
    if (project) {
      project.editList = [];
      for (const edit of this.editList) {
        project.editList.push(cloneDeep(edit));
      }
      this.names = this.getCustomTitles();
      this.projectService.update(this.projectId!, project);
    }
  }

  /**
   * Loads project form inputs based on the current project ID and version number.
   * If a project and its form inputs are found, it updates the formInputs array with the project's form inputs.
   * @returns {void}
   */
  private loadProject(): void {
    const project =
      this.projectId !== undefined
        ? this.projectService.getProjectVersion(this.projectId, this.versionNum ?? 1)
        : undefined;
    this.editList = this.cleanCorruptedData(cloneDeep(project?.editList ?? []));
    this.names = this.getCustomTitles();
    this.closeRepeatedSettingsDrawer();
    this.undoRedoService.clearHistory();
    this.undoRedoService.saveState(this.editList);
    this.componentService.component$.next(this.editList);
  }

  /**
   * This method will find old bad data (empty IDs or bad packaging)
   * and completely fix it on load!
   */
  private cleanCorruptedData(list: EditList[]): EditList[] {
    for (const edit of list) {
      if (!edit.id || edit.id === '') {
        edit.id = uuidv4();
      }

      if (this.instanceOfFormInputDataPipe.transform(edit.data)) {
        const inputData = edit.data as FormInputData;
        if (inputData.data && (!inputData.data.id || inputData.data.id === '')) {
          inputData.data.id = uuidv4();
        }
      }

      if (this.instanceOfSectionListPipe.transform(edit.data)) {
        const section = edit.data as SectionList;
        if (!section.sectionInputs) {
          section.sectionInputs = [];
        }

        section.sectionInputs = section.sectionInputs.map((input: FormInputData | EditList) => {
          // Older projects may wrap section inputs in an EditList entry.
          const cleaned = 'type' in input ? input : (input.data as FormInputData);

          if (cleaned.data && (!cleaned.data.id || cleaned.data.id === '')) {
            cleaned.data.id = uuidv4();
          }

          return cleaned;
        });
      }
    }
    return list;
  }

  undoRedo(undoRedoEvent: UndoRedoEnum): void {
    if (undoRedoEvent === UndoRedoEnum.UNDO) {
      this.editList = this.undoRedoService.undo() ?? [];
      this.names = this.getCustomTitles();
      this.componentService.component$.next(this.editList);
    } else {
      this.editList = this.undoRedoService.redo() ?? [];
      this.names = this.getCustomTitles();
      this.componentService.component$.next(this.editList);
    }
  }

  dropIntoEdit(
    event: CdkDragDrop<EditList[], EditList[] | FormInputData[], EditList | FormInputData>,
  ): void {
    if (
      this.isLockedSection(event.previousContainer.id) ||
      this.isLockedSection(event.container.id)
    ) {
      return;
    }

    // Check if the item was moved within the same container
    if (event.previousContainer === event.container) {
      // Move the item within the array
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else if (
      this.instanceOfFormInputDataPipe.transform(event.item.data) &&
      !event.item.data.data?.id
    ) {
      const droppedInput: FormInputData = event.item.data;
      if (droppedInput.title === 'SECTION') {
        const newSectionId = uuidv4();
        const newSectionEdit: EditList = {
          id: newSectionId,
          data: {
            sectionId: newSectionId,
            layout: LayoutEnum.VERTICAL,
            reorderEnabled: false,
            sectionInputs: [],
            type: droppedInput.type,
            data: {
              id: newSectionId,
              sectionId: newSectionId,
            },
            codeEditor: {
              enabled: false,
            },
          },
        };
        this.names = this.getCustomTitles();
        event.container.data.splice(event.currentIndex, 0, newSectionEdit);
      } else {
        // Create a deep copy of the dropped item with updated ID
        const newItemId = uuidv4();
        const newItem: FormInputData = cloneDeep(droppedInput);

        // Initialize data if it's null
        if (!newItem.data) {
          newItem.data = {};
        }

        newItem.codeEditor = {
          enabled: droppedInput.codeEditor?.enabled ?? false,
        };

        if (droppedInput.customTitle && droppedInput.customTitle !== '') {
          newItem.customTitle = droppedInput.customTitle;
        }

        newItem.data.id = newItemId;
        newItem.data.sectionId = event.container.id;
        newItem.data.draft = true;
        const newInputEdit: EditList = {
          id: newItemId,
          data: newItem,
        };

        this.names = this.getCustomTitles();

        event.container.data.splice(event.currentIndex, 0, newInputEdit);
      }
    } else if (this.instanceOfFormInputDataPipe.transform(event.item.data)) {
      // Initialize data if it's null
      if (!event.item.data.data) {
        event.item.data.data = {};
      }

      if (event.item.data.codeEditor) {
        event.item.data.codeEditor.enabled = false;
      }

      event.item.data.data.sectionId = event.container.id;
      const transferredInput: EditList = {
        id: event.item.data.data.id!,
        data: event.item.data,
      };
      this.names = this.getCustomTitles();
      event.container.data.splice(event.currentIndex, 0, transferredInput);
      event.previousContainer.data.splice(event.previousIndex, 1);
    }

    this.updateRepeated();
    this.undoRedoService.saveState(this.editList);
    this.componentService.component$.next(this.editList);
  }

  dropIntoSection(
    event: CdkDragDrop<FormInputData[], EditList[] | FormInputData[], EditList | FormInputData>,
  ): void {
    if (
      this.isLockedSection(event.previousContainer.id) ||
      this.isLockedSection(event.container.id)
    ) {
      return;
    }

    const eventData: CdkDragDrop<FormInputData[]> = event as CdkDragDrop<FormInputData[]>;
    const draggable: CdkDrag = eventData.item;
    const data: EditList = draggable.data;
    const innerData: FormInputData = data.data as FormInputData;
    // Check if the item was moved within the same container
    if (event.previousContainer === event.container) {
      // Move the item within the array
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else if (
      this.getSectionIds().includes(event.container.id) &&
      this.getSectionIds().includes(event.previousContainer.id)
    ) {
      // Move items between sections
      const sectionList = data.data as SectionList;
      sectionList.sectionId = event.container.id;
      event.container.data.splice(event.currentIndex, 0, draggable.data as FormInputData);
      event.previousContainer.data.splice(event.previousIndex, 1);
    } else if (!innerData.data?.id) {
      // Add a completely new item to any drop list
      const droppedInput: FormInputData = draggable.data;
      const newItemId = uuidv4();
      const newItem: FormInputData = cloneDeep(droppedInput);
      newItem.data!.id = newItemId;
      newItem.data!.sectionId = event.container.id;
      event.container.data.splice(event.currentIndex, 0, newItem);
    } else {
      // Move existing item from edit area to section or from section to edit area
      const droppedInput: FormInputData | EditList = draggable.data;
      const movedItem = cloneDeep(droppedInput);

      let toMove: FormInputData;

      if ('type' in movedItem && this.instanceOfFormInputDataPipe.transform(movedItem)) {
        toMove = movedItem;
      } else {
        toMove = movedItem.data as FormInputData;
      }

      toMove.data!.sectionId = event.container.id;
      event.container.data.splice(event.currentIndex, 0, toMove);
      event.previousContainer.data.splice(event.previousIndex, 1);
    }
    this.updateRepeated();
    this.undoRedoService.saveState(this.editList);
    this.componentService.component$.next(this.editList);
  }

  getEditDropListConnectedTo(): string[] {
    return this.getSectionIds();
  }

  getSectionDropListConnectedTo(sect: SectionList): string[] {
    if (sect.reorderEnabled) {
      return [];
    }
    return this.getSectionIds().concat(['sectionDropList']);
  }

  removeEditComponent(edit: EditList): void {
    this.editList = this.editList.filter((e) => e.id !== edit.id);
    this.names = this.getCustomTitles();

    this.updateRepeated();
    this.undoRedoService.saveState(this.editList);
    this.componentService.component$.next(this.editList);
  }

  removeSectionComponent(sect: SectionList, componentId: string): void {
    sect.sectionInputs = sect.sectionInputs.filter((input) => input.data!.id !== componentId);

    this.updateRepeated();
    this.undoRedoService.saveState(this.editList);
    this.componentService.component$.next(this.editList);
  }

  getSectionInputStyle(sect: SectionList): Record<string, string> {
    let width: number;
    if (
      sect.sectionInputs.some((edit) => this.instanceOfSectionListPipe.transform(edit)) ||
      sect.layout === LayoutEnum.VERTICAL
    ) {
      width = 100;
    } else {
      width = 100 / sect.sectionInputs.length - 1;
    }
    return {
      width: `${width.toString()}%`,
    };
  }

  sectionEdit(sectionData: SectionList): void {
    this.modalService.openSectionModal(sectionData);
  }

  sectionLayoutChange(sect: SectionList): void {
    if (sect.layout === LayoutEnum.VERTICAL) {
      sect.layout = LayoutEnum.HORIZONTAL;
    } else {
      sect.layout = LayoutEnum.VERTICAL;
    }
    this.undoRedoService.saveState(this.editList);
    this.componentService.component$.next(this.editList);
  }

  openRepeatedSettings(section: RepeatedSectionList): void {
    this.updateRepeated();
    this.activeRepeatedSection = section;
    if (this.isMobileView) {
      this.repeatedSettingsDrawerVisible = true;
    }
  }

  closeRepeatedSettingsDrawer(): void {
    this.repeatedSettingsDrawerVisible = false;
    this.activeRepeatedSection = null;
  }

  onRepeatedPopoverVisibleChange(visible: boolean, section: RepeatedSectionList): void {
    if (visible) {
      this.openRepeatedSettings(section);
    }
  }

  getRepeatedSettingsSummary(section: RepeatedSectionList): string {
    if (section.repeatByOther) {
      return (
        section.referencedInput || this.translate.instant('COMPONENTS.SECTION.REPEATED.UNSPECIFIED')
      );
    }

    return `${section.repeatTimes}x`;
  }

  hasRepeatedSettingsError(section: RepeatedSectionList): boolean {
    if (!section.repeatByOther) {
      return !section.repeatTimes || section.repeatTimes < 1;
    }

    const referencedInput = section.referencedInput?.trim();
    if (!referencedInput) {
      return true;
    }

    return !section.referencableInputs?.includes(referencedInput);
  }

  hasRepeatedSettingsErrorForEdit(edit: EditList): boolean {
    if (
      !this.instanceOfSectionListPipe.transform(edit.data) ||
      edit.data.type !== 'RepeatedSectionComponent'
    ) {
      return false;
    }

    return this.hasRepeatedSettingsError(edit.data as RepeatedSectionList);
  }

  isFormInvalid(): boolean {
    this.updateRepeated();

    const hasRepeatedValidationError = this.editList.some((edit) =>
      this.hasRepeatedSettingsErrorForEdit(edit),
    );
    return (
      this.getAllFormInputs().length === 0 ||
      this.inputComponents.some((inp) => !inp.isValid()) ||
      hasRepeatedValidationError
    );
  }

  isComponentInvalid(edit: EditList): boolean {
    if (this.instanceOfSectionListPipe.transform(edit.data)) {
      return this.collectFormInputs(edit.data).some((inp) => this.isInputInvalid(inp));
    }

    return this.isInputInvalid(edit.data as FormInputData);
  }

  isComponentDraft(edit: EditList): boolean {
    if (this.instanceOfSectionListPipe.transform(edit.data)) {
      return false;
    }

    return (edit.data as FormInputData).data?.draft ?? false;
  }

  isInputInvalid(input: FormInputData): boolean {
    if (!input?.data) return true;
    const val = input.data.questionValue;
    return (!val || val.trim().length === 0) && !input.data.draft;
  }

  /**
   * Handles the event when the value of a form input changes.
   * This method updates the corresponding form input's value based on the selection made by the user.
   * @param sect
   * @param event - The event object containing the new value of the form input.
   * @returns {void}
   */
  onValueChanged<D extends InputData<T>, T>(_event: D): void {
    this.undoRedoService.saveState(this.editList);
    this.componentService.component$.next(this.editList);
  }

  scrollToElement(elementId: string): void {
    const element = document.getElementById(elementId);
    if (element) {
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }

  updateName(): void {
    this.names = this.getCustomTitles();
    this.updateRepeated();
  }

  public isLogicEnabled(item: FormInputData | SectionList | null | undefined): boolean {
    return !!item?.codeEditor?.enabled;
  }

  public getConditionTooltip(item: FormInputData | SectionList | null | undefined): string {
    const code = item?.codeEditor?.data?.code;
    if (code && code.trim() !== '') {
      return code;
    }
    return this.translate.instant('COMPONENTS.CODE_MIRROR');
  }

  private getCustomTitles(): string[] {
    const collectTitles = (item: EditList['data']): string[] => {
      if (this.instanceOfSectionListPipe.transform(item)) {
        return [
          ...(item.customTitle ? [item.customTitle] : []),
          ...item.sectionInputs.flatMap((input) =>
            this.instanceOfSectionListPipe.transform(input)
              ? collectTitles(input)
              : input.customTitle
                ? [input.customTitle]
                : [],
          ),
        ];
      }
      return item.customTitle ? [item.customTitle] : [];
    };

    return this.editList.flatMap((edit) => collectTitles(edit.data));
  }

  private collectFormInputs(item: SectionList | FormInputData): FormInputData[] {
    if (!this.instanceOfSectionListPipe.transform(item)) {
      return [item];
    }

    return item.sectionInputs.flatMap((input) =>
      this.instanceOfSectionListPipe.transform(input)
        ? this.collectFormInputs(input)
        : [input],
    );
  }

  returnChildren(sect: SectionList): { title: string; id: string }[] {
    const returnVal: { title: string; id: string }[] = [];
    for (const input of sect.sectionInputs) {
      const id: string = input.data?.id || '';
      returnVal.push({
        title: input.title,
        id: id,
      });
    }

    return returnVal;
  }

  private isReferencable(input: FormInputData): input is FormInputData & { customTitle: string } {
    return (
      (input.type === 'CheckboxGroupComponent' || input.type === 'NumberInputComponent') &&
      !!input.customTitle
    );
  }

  private getReferencables(id: string): string[] {
    const ind = this.editList.findIndex((item) => item.id === id);

    const list: EditList[] = cloneDeep(this.editList);
    list.splice(ind);

    return list.flatMap((input) => {
      const isSectionList = this.instanceOfSectionListPipe.transform(input.data);

      if (isSectionList) {
        return (input.data as SectionList).sectionInputs
          .filter((item) => this.isReferencable(item))
          .map((item) => item.customTitle);
      }

      return this.isReferencable(input.data as FormInputData) && input.data.customTitle
        ? [input.data.customTitle]
        : [];
    });
  }

  private updateRepeated() {
    this.editList
      .filter((item) => item.data.type === 'RepeatedSectionComponent')
      .forEach((item) => {
        const repeatedSection = item.data as RepeatedSectionList;
        repeatedSection.referencableInputs = this.getReferencables(item.id);
      });
  }

  private updateViewMode(): void {
    this.isMobileView = window.innerWidth <= 1200;
    if (!this.isMobileView && this.repeatedSettingsDrawerVisible) {
      this.closeRepeatedSettingsDrawer();
    }
  }
}
