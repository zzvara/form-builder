import { CommonModule } from '@angular/common';
import type { OnChanges, SimpleChanges } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
  signal,
  inject,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { EditList } from '@app/pages/edit/interfaces/edit-list';
import type { FormInputData } from '@app/shared/interfaces/form-input-data';
import { InstanceOfFormInputDataPipe } from '@app/shared/pipes/instance-of-form-input-data.pipe';
import { ComponentIconsPipe } from '@app/shared/pipes/used-component-icons.pipe';
import { FormService } from '@app/shared/services/form.service';
import { ValidatorService } from '@app/shared/services/validator.service';
import { TranslatePipe } from '@ngx-translate/core';
import { NzFormControlComponent } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputGroupComponent, NzInputModule } from 'ng-zorro-antd/input';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';

@Component({
  selector: 'app-edit-name',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './edit-name.component.html',
  styleUrl: './edit-name.component.less',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    NzIconModule,
    InstanceOfFormInputDataPipe,
    ComponentIconsPipe,
    NzTooltipModule,
    NzFormControlComponent,
    NzInputGroupComponent,
    NzInputModule,
    TranslatePipe,
  ],
})
export class EditNameComponent implements OnChanges {
  private formService = inject(FormService);

  @Input() names: string[] = [];
  @Input() edit!: EditList | FormInputData;
  @Output() updateName = new EventEmitter<void>();

  form: FormGroup = new FormGroup([]);
  editList?: EditList;
  editFormInput?: FormInputData;

  readonly isEditName = signal(false);

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['names'] &&
      JSON.stringify(changes['names'].currentValue) !==
        JSON.stringify(changes['names'].previousValue) &&
      this.isEditName()
    ) {
      this.updateNameFieldValidators(this.namesExcludingCurrent());
    } else if (
      changes['edit'] &&
      JSON.stringify(changes['edit'].currentValue) !== JSON.stringify(changes['edit'].previousValue)
    ) {
      if ('id' in this.edit) {
        this.editList = this.edit;
      } else if ('title' in this.edit) {
        this.editFormInput = this.edit;
      }
    }
  }

  saveName(): void {
    this.form.updateValueAndValidity();

    if (this.form.valid) {
      if (this.editList) {
        this.editList.data.customTitle = this.form.controls['name'].value;
      } else if (this.editFormInput) {
        this.editFormInput.customTitle = this.form.controls['name'].value;
      }
      this.setEditMode(false);
      this.updateName.emit();
    } else {
      this.form.markAllAsTouched();
      Object.values(this.form.controls).forEach((control) => {
        control.markAsDirty();
        control.updateValueAndValidity();
      });
    }
  }

  setEditMode(state: boolean): void {
    this.isEditName.set(state);

    if (this.isEditName()) {
      this.form = this.formService.createComponentNameForm(
        this.namesExcludingCurrent(),
        this.currentName(),
      );
    } else {
      this.form = new FormGroup([]);
    }
  }

  private updateNameFieldValidators(names: string[]) {
    this.form.controls['name'].clearValidators();
    this.form.controls['name'].addValidators([
      Validators.required,
      ValidatorService.validVariableNameValidator(),
      ValidatorService.uniqueNameValidator(names),
    ]);
    this.form.controls['name'].updateValueAndValidity();
    this.form.updateValueAndValidity();
  }

  private currentName(): string | undefined {
    return ('id' in this.edit ? this.edit.data : this.edit).customTitle;
  }

  private namesExcludingCurrent(): string[] {
    const names = [...this.names];
    const currentName = this.currentName();
    const currentIndex = currentName ? names.indexOf(currentName) : -1;
    if (currentIndex >= 0) {
      names.splice(currentIndex, 1);
    }
    return names;
  }
}
