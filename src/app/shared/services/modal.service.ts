import { Injectable, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import type { NzModalRef } from 'ng-zorro-antd/modal';
import { NzModalService } from 'ng-zorro-antd/modal';
import type { CodeEditorVariable } from '../interfaces/code-editor.interface';
import type { SectionList } from '@app/pages/edit/interfaces/section-list';
import { CodeEditorModalComponent } from '../components/code-editor/code-editor-modal/code-editor-modal.component';
import { VariableModalComponent } from '../components/code-editor/variable-modal/variable-modal.component';

@Injectable({
  providedIn: 'root',
})
export class ModalService {
  private modal = inject(NzModalService);
  private translate = inject(TranslateService);

  openVariableModal(
    selectedVariables: CodeEditorVariable[],
    allVariables: CodeEditorVariable[],
  ): NzModalRef<VariableModalComponent, CodeEditorVariable[]> {
    return this.modal.create({
      nzTitle: this.translate.instant('COMPONENTS.CONDITION_SETTINGS.VARIABLE_MODAL.TITLE'),
      nzContent: VariableModalComponent,
      nzData: { selectedVariables, allVariables },
    });
  }

  openSectionModal(section: SectionList): NzModalRef {
    return this.modal.create({
      nzTitle: this.translate.instant('COMPONENTS.SECTION.MODAL_RADIO_GROUP_TITLE'),
      nzContent: CodeEditorModalComponent,
      nzData: { elementId: section.sectionId ?? section.data?.id },
    });
  }
}
