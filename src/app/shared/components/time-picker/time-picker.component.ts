import { AbstractFieldLikeInputs } from '@abstract-classes/abstract-fieldlike-inputs';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { TimePickerComponentData } from '@components/time-picker/interfaces/time-picker-component-data';
import { TimePickerEditComponent } from '@components/time-picker/time-picker-edit/time-picker-edit.component';
import { disabledHours, disabledMinutes, disabledSeconds } from '@helpers/date-helper';
import { NzFormControlComponent, NzFormItemComponent } from 'ng-zorro-antd/form';
import { NzTimePickerModule } from 'ng-zorro-antd/time-picker';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { NzIconModule } from 'ng-zorro-antd/icon';

@Component({
  selector: 'app-time-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './time-picker.component.html',
  styleUrls: ['./time-picker.component.less'],
  standalone: true,
  imports: [
    NzFormItemComponent,
    NzFormControlComponent,
    NzTimePickerModule,
    CommonModule,
    FormsModule,
    NzTooltipModule,
    NzIconModule,
  ],
})
export class TimePickerComponent extends AbstractFieldLikeInputs<
  Date,
  TimePickerComponentData,
  TimePickerEditComponent
> {
  override edit(): void {
    this.modalService
      .openModal({
        modalTitle: this.translate.instant('COMPONENTS.TIME_PICKER.MODEL_TITLE_TIME_PICKER'),
        modalContent: TimePickerEditComponent,
        modalData: this.data,
      })
      .subscribe(this.defaultOnEditSubscribeEvent);
  }

  protected readonly disabledHours = disabledHours;
  protected readonly disabledMinutes = disabledMinutes;
  protected readonly disabledSeconds = disabledSeconds;
}
