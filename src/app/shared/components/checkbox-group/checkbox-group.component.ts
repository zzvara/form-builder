import { AbstractInput } from '@abstract-classes/abstract-input';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CheckboxGroupEditComponent } from '@components/checkbox-group/checkbox-group-edit/checkbox-group-edit.component';
import type {
  CheckboxGroupData,
  CheckboxOptions,
} from '@components/checkbox-group/interfaces/checkbox-group-data';
import { NzCheckboxGroupComponent, NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzFormItemComponent } from 'ng-zorro-antd/form';

@Component({
  selector: 'app-checkbox-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkbox-group.component.html',
  styleUrl: './checkbox-group.component.less',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzFormItemComponent,
    NzCheckboxGroupComponent,
    NzCheckboxModule,
  ],
})
export class CheckboxGroupComponent extends AbstractInput<
  CheckboxOptions[],
  CheckboxGroupData,
  CheckboxGroupEditComponent
> {
  private hasInteracted = false;
  private selectedValuesCache: number[] = [];

  get selectedValues(): number[] {
    const values = (this.data.defaultValue ?? [])
      .filter((option) => option.checked)
      .map((option) => option.value);
    // Keep ngModel stable: writing a fresh array updates the group's signal and schedules another render.
    if (
      values.length !== this.selectedValuesCache.length ||
      values.some((value, index) => value !== this.selectedValuesCache[index])
    ) {
      this.selectedValuesCache = values;
    }
    return this.selectedValuesCache;
  }

  get hasRequiredError(): boolean {
    return (
      this.data.required &&
      this.hasInteracted &&
      !(this.data.defaultValue ?? []).some((option) => option.checked)
    );
  }

  onSelectionChange(values: number[]): void {
    const selected = new Set(values);
    for (const option of this.data.defaultValue ?? []) {
      option.checked = selected.has(option.value);
    }
    this.hasInteracted = true;
    this.onEdit(this.data);
  }

  override edit(): void {
    this.modalService
      .openModal({
        modalTitle: this.translate.instant('COMPONENTS.CHECKBOX_GROUP.MODAL_CHECKBOX_GROUP_TITLE'),
        modalContent: CheckboxGroupEditComponent,
        modalData: this.data,
      })
      .subscribe(this.defaultOnEditSubscribeEvent);
  }
}
