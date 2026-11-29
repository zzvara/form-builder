import type { PipeTransform } from '@angular/core';
import { Pipe, SecurityContext, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Pipe({ name: 'safeHtml' })
export class SafeHtmlPipe implements PipeTransform {
  private sanitizer = inject(DomSanitizer);

  transform(value: string): string {
    return this.sanitizer.sanitize(SecurityContext.HTML, value) ?? '';
  }
}
