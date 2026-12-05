import { Injectable, inject } from '@angular/core';
import type { Project } from '@interfaces/project';
import { InstanceOfFormInputDataPipe } from '@app/shared/pipes/instance-of-form-input-data.pipe';
import type { FormInputData } from '@interfaces/form-input-data';
import type { SectionList } from '@pages/edit/interfaces/section-list';

@Injectable({
  providedIn: 'root',
})
export class StatisticsService {
  private instanceOfFormInputDataPipe = inject(InstanceOfFormInputDataPipe);

  calculateSectionInputStats(project: Project): Record<string, number> {
    if (!project?.editList) {
      return {};
    }

    return project.editList
      .flatMap((edit) => this.flattenInputs(edit.data))
      .reduce<Record<string, number>>((stats, input) => {
        stats[input.title] = (stats[input.title] ?? 0) + 1;
        return stats;
      }, {});
  }

  private flattenInputs(item: SectionList | FormInputData): FormInputData[] {
    if (this.isSection(item)) {
      return item.sectionInputs.flatMap((input) =>
        this.isSection(input) ? this.flattenInputs(input) : [input],
      );
    }

    return this.instanceOfFormInputDataPipe.transform(item) ? [item] : [];
  }

  private isSection(item: SectionList | FormInputData): item is SectionList {
    return Array.isArray((item as Partial<SectionList>).sectionInputs);
  }
}
