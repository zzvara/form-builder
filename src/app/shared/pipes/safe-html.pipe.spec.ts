import { TestBed } from '@angular/core/testing';
import { SafeHtmlPipe } from './safe-html.pipe';

describe('SafeHtmlPipe', () => {
  it('preserves safe markup while removing executable HTML', () => {
    const pipe = TestBed.runInInjectionContext(() => new SafeHtmlPipe());
    const result = pipe.transform(
      '<p>Imported text</p><img src="missing.png" onerror="window.__scriptRan = true"><script>window.__scriptRan = true</script>',
    );

    expect(result).toContain('<p>Imported text</p>');
    expect(result).not.toContain('onerror');
    expect(result).not.toContain('<script');
  });
});
