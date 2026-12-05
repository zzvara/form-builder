import { AbstractFieldLikeEditForm } from '@abstract-classes/abstract-fieldlike-edit-form';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { TimePickerComponentData } from '@components/time-picker/interfaces/time-picker-component-data';
import {
  disabledHours,
  disabledMaxHours,
  disabledMaxMinutes,
  disabledMaxSeconds,
  disabledMinHours,
  disabledMinMinutes,
  disabledMinSeconds,
  disabledMinutes,
  disabledSeconds,
} from '@helpers/date-helper';
import { UpdateOnStrategy } from '@interfaces/update-on-strategy';
import { TranslatePipe } from '@ngx-translate/core';
import { CustomValidators } from '@validators/custom-validators';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDividerComponent } from 'ng-zorro-antd/divider';
import {
  NzFormControlComponent,
  NzFormItemComponent,
  NzFormLabelComponent,
  NzFormModule,
} from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberComponent } from 'ng-zorro-antd/input-number';
import { NzTimePickerComponent } from 'ng-zorro-antd/time-picker';
import { QuillEditorComponent } from 'ngx-quill';
import { CodeEditorModalComponent } from '@components/code-editor/code-editor-modal/code-editor-modal.component';

@Component({
  selector: 'app-time-picker-edit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './time-picker-edit.component.html',
  styleUrls: [],
  standalone: true,
  imports: [
    NzFormModule,
    NzDividerComponent,
    NzFormLabelComponent,
    NzFormItemComponent,
    NzFormControlComponent,
    QuillEditorComponent,
    NzTimePickerComponent,
    NzInputNumberComponent,
    NzCheckboxModule,
    NzInputModule,
    TranslatePipe,
    ReactiveFormsModule,
    DatePipe,
    CodeEditorModalComponent,
  ],
})
export class TimePickerEditComponent extends AbstractFieldLikeEditForm<
  Date,
  TimePickerComponentData
> {
  override ngOnInit(): void {
    super.ngOnInit();
    this.addControls({
      minTime: new FormControl(false, {
        updateOn: UpdateOnStrategy.CHANGE,
      }),
      minTimeValue: new FormControl(null, {
        updateOn: UpdateOnStrategy.CHANGE,
        validators: [
          CustomValidators.validateRequiredIf(() => this.getStrictControlValue<boolean>('minTime')),
          CustomValidators.validateTimeMinWithMaxIf(
            () => ({
              maxOn: this.getStrictControlValue<boolean>('maxTime'),
              maxTime: this.getStrictControlValue<Date>('maxTimeValue'),
            }),
            () => this.getStrictControlValue<boolean>('minTime'),
          ),
        ],
      }),
      maxTime: new FormControl(false, {
        updateOn: UpdateOnStrategy.CHANGE,
      }),
      maxTimeValue: new FormControl(null, {
        updateOn: UpdateOnStrategy.CHANGE,
        validators: [
          CustomValidators.validateRequiredIf(() => this.getStrictControlValue<boolean>('maxTime')),
          CustomValidators.validateTimeMaxWithMinIf(
            () => ({
              minOn: this.getStrictControlValue<boolean>('minTime'),
              minTime: this.getStrictControlValue<Date>('minTimeValue'),
            }),
            () => this.getStrictControlValue<boolean>('maxTime'),
          ),
        ],
      }),
      timeFormat: new FormControl(null, Validators.required),
      use12Hours: new FormControl(false, {
        updateOn: UpdateOnStrategy.CHANGE,
      }),
      hideDisabledOptions: new FormControl(false, {
        updateOn: UpdateOnStrategy.CHANGE,
      }),
      hourStep: new FormControl(null, [Validators.required, Validators.min(1), Validators.max(24)]),
      minuteStep: new FormControl(null, [
        Validators.required,
        Validators.min(1),
        Validators.max(60),
      ]),
      secondStep: new FormControl(null, [
        Validators.required,
        Validators.min(1),
        Validators.max(60),
      ]),
    });
    this.initializeFormValues();

    this.connectValidations({
      minTime: [{ name: 'minTimeValue' }, { name: 'defaultValue' }],
      maxTime: [{ name: 'maxTimeValue' }, { name: 'defaultValue' }],
      minTimeValue: [{ name: 'maxTimeValue' }, { name: 'defaultValue' }],
      maxTimeValue: [{ name: 'minTimeValue', recursiveCall: true }],
    });
    this.setControlValuesBasedOnChanges({
      // maxDateValue change calls minDateValue recursively, so no need to include it here either
      maxTimeValue: [{ name: 'defaultValue', additionalData: () => null }],
      timeFormat: [
        { name: 'maxTimeValue', additionalData: () => null },
        { name: 'minTimeValue', additionalData: () => null },
      ],
    });
  }

  override saveData() {
    const previousDefaultValue = this.initialValues.defaultValue;
    const defaultValueControl = this.getStrictControl('defaultValue');
    const formatChanged =
      this.initialValues.timeFormat !== this.rawFormData.timeFormat ||
      this.initialValues.use12Hours !== this.rawFormData.use12Hours;

    super.saveData();
    if (formatChanged && this.getControlValue('setDefaultValue')) {
      const defaultValue =
        !defaultValueControl?.touched && previousDefaultValue != null
          ? previousDefaultValue
          : this.initialValues.defaultValue;
      if (defaultValue instanceof Date) {
        this.initialValues.defaultValue = new Date(defaultValue.getTime());
      }
    }

    this.initialValues.timeFormat = this.rawFormData.timeFormat;
    this.initialValues.use12Hours = this.rawFormData.use12Hours;
    this.initialValues.hideDisabledOptions = this.rawFormData.hideDisabledOptions;
    this.initialValues.hourStep = this.rawFormData.hourStep;
    this.initialValues.minuteStep = this.rawFormData.minuteStep;
    this.initialValues.secondStep = this.rawFormData.secondStep;
    this.initialValues.minTime = this.rawFormData.minTime;
    if (this.rawFormData.minTime) {
      this.initialValues.minTimeValue = this.rawFormData.minTimeValue;
    }
    this.initialValues.maxTime = this.rawFormData.maxTime;
    if (this.rawFormData.maxTime) {
      this.initialValues.maxTimeValue = this.rawFormData.maxTimeValue;
    }
  }

  override get defaultValueUpdateOn() {
    return UpdateOnStrategy.CHANGE;
  }

  protected readonly disabledHours = disabledHours;
  protected readonly disabledMinutes = disabledMinutes;
  protected readonly disabledSeconds = disabledSeconds;

  getDisabledMaxHours() {
    if (this.getStrictControlValue('maxTime') && this.getStrictControlValue('maxTimeValue')) {
      return disabledMaxHours(this.getStrictControlValue<Date>('maxTimeValue'));
    }
    return undefined;
  }
  getDisabledMaxMinutes() {
    if (this.getStrictControlValue('maxTime') && this.getStrictControlValue('maxTimeValue')) {
      return disabledMaxMinutes(this.getStrictControlValue<Date>('maxTimeValue'));
    }
    return undefined;
  }
  getDisabledMaxSeconds() {
    if (this.getStrictControlValue('maxTime') && this.getStrictControlValue('maxTimeValue')) {
      return disabledMaxSeconds(this.getStrictControlValue<Date>('maxTimeValue'));
    }
    return undefined;
  }

  getDisabledMinHours() {
    if (this.getStrictControlValue('minTime') && this.getStrictControlValue('minTimeValue')) {
      return disabledMinHours(this.getStrictControlValue<Date>('minTimeValue'));
    }
    return undefined;
  }
  getDisabledMinMinutes() {
    if (this.getStrictControlValue('minTime') && this.getStrictControlValue('minTimeValue')) {
      return disabledMinMinutes(this.getStrictControlValue<Date>('minTimeValue'));
    }
    return undefined;
  }
  getDisabledMinSeconds() {
    if (this.getStrictControlValue('minTime') && this.getStrictControlValue('minTimeValue')) {
      return disabledMinSeconds(this.getStrictControlValue<Date>('minTimeValue'));
    }
    return undefined;
  }
}
