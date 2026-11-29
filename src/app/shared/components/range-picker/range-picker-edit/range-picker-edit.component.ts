import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { DatePickerEditComponent } from '@components/date-picker/date-picker-edit/date-picker-edit.component';
import type { RangePickerComponentData } from '@components/range-picker/interfaces/range-picker-component-data';
import { TranslatePipe } from '@ngx-translate/core';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerComponent, NzRangePickerComponent } from 'ng-zorro-antd/date-picker';
import { NzDividerComponent } from 'ng-zorro-antd/divider';
import {
  NzFormControlComponent,
  NzFormItemComponent,
  NzFormLabelComponent,
  NzFormModule,
} from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzOptionComponent, NzSelectComponent } from 'ng-zorro-antd/select';
import { QuillEditorComponent } from 'ngx-quill';
import { CodeEditorModalComponent } from '@components/code-editor/code-editor-modal/code-editor-modal.component';

@Component({
  selector: 'app-range-picker-edit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './range-picker-edit.component.html',
  styleUrls: [],
  standalone: true,
  imports: [
    ReactiveFormsModule,
    NzFormModule,
    NzDividerComponent,
    TranslatePipe,
    NzFormLabelComponent,
    NzFormControlComponent,
    NzFormItemComponent,
    QuillEditorComponent,
    NzDatePickerComponent,
    NzRangePickerComponent,
    NzSelectComponent,
    NzOptionComponent,
    NzCheckboxModule,
    DatePipe,
    NzInputModule,
    CodeEditorModalComponent,
  ],
})
export class RangePickerEditComponent extends DatePickerEditComponent<
  Date[],
  RangePickerComponentData
> {}
