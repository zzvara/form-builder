import { Injectable, inject } from '@angular/core';
import type { Project } from '@interfaces/project';
import { InstanceOfFormInputDataPipe } from '@app/shared/pipes/instance-of-form-input-data.pipe';
import { InstanceOfSectionListPipe } from '@app/shared/pipes/instance-of-section-list.pipe';

@Injectable({
  providedIn: 'root',
})
export class StatisticsService {
  private instanceOfFormInputDataPipe = inject(InstanceOfFormInputDataPipe);
  private instanceOfSectionListPipe = inject(InstanceOfSectionListPipe);

  calculateSectionInputStats(project: Project): Record<string, number> {
    if (!project?.editList) {
      return {};
    }

    return project.editList.reduce(
      (stats, edit) => {
        if (this.instanceOfSectionListPipe.transform(edit.data)) {
          edit.data.sectionInputs.forEach((input) => {
            const inputType = input.title;
            if (!stats[inputType]) {
              stats[inputType] = 0;
            }
            stats[inputType]++;
          });
        } else if (this.instanceOfFormInputDataPipe.transform(edit.data)) {
          const inputType = edit.data.title;
          if (!stats[inputType]) {
            stats[inputType] = 0;
          }
          stats[inputType]++;
        }
        return stats;
      },
      {} as Record<string, number>,
    );
  }
}
