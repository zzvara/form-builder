import { Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { Project, ProjectVersion } from '@interfaces/project';
import { Observable, BehaviorSubject } from 'rxjs';

interface ProjectData {
  project: Project;
  history?: ProjectVersion<Project>[];
  type?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

@Injectable({
  providedIn: 'root',
})
export class JsonService {
  private jsonDataSubject = new BehaviorSubject<ProjectData | null>(null);
  jsonData$ = this.jsonDataSubject.asObservable();
  readonly jsonData = toSignal(this.jsonData$, { initialValue: null });

  /**
   * Validates if a project has the required properties.
   * @param {Project} project - The project to validate.
   * @returns {boolean} - True if project is valid, false otherwise.
   */
  private validateProject(project: Project): boolean {
    return Boolean(project && project.id !== undefined && project.id !== null);
  }

  private isProjectData(value: unknown): value is ProjectData {
    if (!isRecord(value) || !isRecord(value['project'])) {
      return false;
    }

    const project = value['project'];
    return (
      typeof project['id'] === 'string' &&
      typeof project['title'] === 'string' &&
      typeof project['description'] === 'string' &&
      (project['editList'] === undefined || Array.isArray(project['editList']))
    );
  }

  /**
   * Saves the current project and its history to a JSON file and triggers a download.
   * @param {Project} project - The project to save.
   * @param {ProjectVersion<Project>[]} projectHistory - The history of the project versions.
   * @returns {void}
   */
  saveProjectWithHistoryToJson(project: Project, projectHistory: ProjectVersion<Project>[]): void {
    if (!this.validateProject(project)) {
      throw new Error('Invalid project data');
    }

    const data: ProjectData = {
      project,
      history: projectHistory,
    };
    const blob = this.createJsonBlob(data);
    const url = this.createDownloadLink(blob);
    this.triggerDownload(url, `project_${project.id}_history.json`);
  }

  /**
   * Saves the current project to a JSON file and triggers a download.
   * @param {Project} project - The project to save.
   * @returns {void}
   */
  saveProjectToJson(project: Project): void {
    if (!this.validateProject(project)) {
      throw new Error('Invalid project data');
    }

    const data: ProjectData = {
      project,
    };

    const blob = this.createJsonBlob(data);
    const url = this.createDownloadLink(blob);
    this.triggerDownload(url, `project_${project.id}.json`);
  }

  /**
   * Creates a JSON Blob from the given data.
   * @param {object} data - The data to convert to JSON.
   * @returns {Blob} - The created JSON Blob.
   */
  private createJsonBlob(data: object): Blob {
    const json = JSON.stringify(data, null, 2);
    return new Blob([json], { type: 'application/json' });
  }

  /**
   * Creates a download link for the given Blob.
   * @param {Blob} blob - The Blob to create a download link for.
   * @returns {string} - The created download link URL.
   */
  private createDownloadLink(blob: Blob): string {
    return window.URL.createObjectURL(blob);
  }

  /**
   * Triggers the download of the file from the given URL and revokes the URL.
   * @param {string} url - The URL to download the file from.
   * @param {string} filename - The name of the file to download.
   * @returns {void}
   */
  private triggerDownload(url: string, filename: string): void {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
    } finally {
      window.URL.revokeObjectURL(url);
    }
  }

  /**
   * Uploads a JSON file and parses its content.
   * @param {File} file - The JSON file to upload.
   * @returns {Observable<ProjectData>} - An observable with the parsed JSON content.
   */
  uploadJson(file: File): Observable<ProjectData> {
    return new Observable((observer) => {
      if (!file.type.includes('application/json')) {
        observer.error(new Error('Invalid file type. Please upload a JSON file.'));
        return;
      }

      const reader = new FileReader();
      reader.onload = (event: ProgressEvent<FileReader>) => {
        const target = event.target;
        if (!target || typeof target.result !== 'string') {
          observer.error(
            new Error('Failed to parse JSON file. Please ensure the file is valid.'),
          );
          return;
        }

        let json: unknown;
        try {
          json = JSON.parse(target.result);
        } catch {
          observer.error(
            new Error('Failed to parse JSON file. Please ensure the file is valid.'),
          );
          return;
        }

        if (!this.isProjectData(json)) {
          observer.error(new Error('Invalid project data: The file has no valid project.'));
          return;
        }

        const data = json;
        // Clear the ID to ensure a new one is generated when the project is saved
        data.project.id = '';

        // Update modification date
        data.project.modified = new Date().toISOString().split('T')[0];
        data.type = data.type ?? data.project.type;

        observer.next(data);
        observer.complete();
      };
      reader.onerror = () => observer.error(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  /**
   * Updates the JSON data in the BehaviorSubject.
   * @param {ProjectData} data - The new JSON data to set.
   * @returns {void}
   */
  setJsonData(data: ProjectData): void {
    this.jsonDataSubject.next(data);
  }

  /**
   * Retrieves the current JSON data as an Observable.
   * @returns {Observable<ProjectData | null>} - Observable of the current JSON data.
   */
  getJsonData(): Observable<ProjectData | null> {
    return this.jsonData$;
  }

  /**
   * Clears the current JSON data by setting it to null.
   * @returns {void}
   */
  clearJsonData(): void {
    this.jsonDataSubject.next(null);
  }

  /**
   * Performs cleanup by completing the BehaviorSubject.
   * Should be called when the service is no longer needed.
   * @returns {void}
   */
  destroy(): void {
    this.jsonDataSubject.complete();
  }
}
