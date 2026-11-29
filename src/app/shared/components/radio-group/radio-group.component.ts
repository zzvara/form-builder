import { AbstractInput } from '@abstract-classes/abstract-input';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { RadioGroupData } from '@components/radio-group/interfaces/radio-group-data';
import { RadioGroupEditComponent } from '@components/radio-group/radio-group-edit/radio-group-edit.component';
import { NzFormItemComponent } from 'ng-zorro-antd/form';
import { NzRadioGroupComponent, NzRadioModule } from 'ng-zorro-antd/radio';

@Component({
  selector: 'app-radio-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './radio-group.component.html',
  styleUrl: './radio-group.component.less',
  standalone: true,
  imports: [CommonModule, FormsModule, NzFormItemComponent, NzRadioGroupComponent, NzRadioModule],
})
export class RadioGroupComponent extends AbstractInput<
  number,
  RadioGroupData,
  RadioGroupEditComponent
> {
  private hasInteracted = false;

  get hasRequiredError(): boolean {
    return this.data.required && this.hasInteracted && this.data.defaultValue == null;
  }

  onSelectionChange(value: number): void {
    this.data.defaultValue = value;
    this.hasInteracted = true;
    this.onEdit(this.data);
  }

  onGroupBlur(): void {
    this.hasInteracted = true;
    this.onEdit(this.data);
  }

  override edit(): void {
    this.modalService
      .openModal({
        modalTitle: this.translate.instant('COMPONENTS.RADIO_GROUP.MODAL_RADIO_GROUP_TITLE'),
        modalContent: RadioGroupEditComponent,
        modalData: this.data,
      })
      .subscribe(this.defaultOnEditSubscribeEvent);
  }
}
