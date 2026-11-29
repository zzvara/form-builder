import { DragDropModule } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Input,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { SidebarData } from '@components/sidebar/interfaces/sidebar-data';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCollapseComponent, NzCollapsePanelComponent } from 'ng-zorro-antd/collapse';
import { NzInputGroupComponent, NzInputModule } from 'ng-zorro-antd/input';
import { InputHolderComponent } from '../input-holder/input-holder.component';
import { NzIconModule } from 'ng-zorro-antd/icon';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzInputGroupComponent,
    TranslatePipe,
    NzCollapseComponent,
    NzCollapsePanelComponent,
    DragDropModule,
    NzCardModule,
    InputHolderComponent,
    NzInputModule,
    NzIconModule,
  ],
})
export class SidebarComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly translate = inject(TranslateService);
  private sidebarItems: SidebarData[] = [];

  readonly searchTerm = signal('');
  readonly filteredData = signal<SidebarData[]>([]);

  constructor() {
    this.translate.onLangChange
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.filterItems());
  }

  @Input()
  set sidebarData(data: SidebarData[]) {
    this.sidebarItems = data;
    this.filterItems();
  }

  get sidebarData(): SidebarData[] {
    return this.sidebarItems;
  }

  filterItems() {
    const searchTerm = this.searchTerm().toLocaleLowerCase();
    if (searchTerm) {
      this.filteredData.set(
        this.sidebarItems
          .map((group) => ({
            ...group,
            groupContents: group.groupContents.filter((item) =>
              `${item.title} ${this.translate.instant(item.title)}`
                .toLocaleLowerCase()
                .includes(searchTerm),
            ),
          }))
          .filter((group) => group.groupContents.length > 0),
      );
    } else {
      this.filteredData.set(this.sidebarItems);
    }
  }

  clearSearch() {
    this.searchTerm.set('');
    this.filteredData.set(this.sidebarItems);
  }
}
