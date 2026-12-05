import type { OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  signal,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';
import type { ContextAction } from '@components/header/header.model';
import { MenuOption } from '@models/menu-option.model';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HeaderService } from '@services/header/header.service';
import { JsonService } from '@services/json.service';
import { RoutePath } from '@app/shared/models/route-path.model';
import { LocalStorageKey } from '@app/shared/constants/localStorage.constant';
import { LanguageEnum } from '@app/shared/interfaces/language.enum';
import { ThemeEnum } from '@app/shared/enums/theme.enum';
import { EventService } from '@app/shared/services/event.service';
import { NzHeaderComponent } from 'ng-zorro-antd/layout';
import { CommonModule } from '@angular/common';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.less'],
  standalone: true,
  imports: [
    CommonModule,
    NzHeaderComponent,
    TranslatePipe,
    NzDropdownModule,
    NzButtonComponent,
    NzIconModule,
    NzMenuModule,
  ],
})
export class HeaderComponent implements OnInit {
  private static nextLanguageMenuId = 0;
  readonly languageMenuId = `language-menu-${HeaderComponent.nextLanguageMenuId++}`;
  private readonly router = inject(Router);
  private readonly headerService = inject(HeaderService);
  private readonly jsonService = inject(JsonService);
  private readonly translate = inject(TranslateService);
  private readonly eventService = inject(EventService);
  private readonly message = inject(NzMessageService);

  readonly menuState = this.headerService.options;
  readonly headerOptions = () => this.menuState().options;
  readonly activeOptions = () => this.menuState().activeOptions;
  readonly contextActions = this.headerService.actions;
  options = MenuOption;
  readonly currentLanguage = signal(LanguageEnum.EN);
  readonly currentTheme = signal(ThemeEnum.LIGHT);
  languageMenuVisible = false;
  private restoreLanguageFocusOnClose = false;

  LanguageEnum = LanguageEnum;
  ThemeEnum = ThemeEnum;

  private languageTrigger?: HTMLButtonElement;

  ngOnInit(): void {
    this.currentLanguage.set(
      localStorage.getItem(LocalStorageKey.LANGUAGE) &&
        localStorage.getItem(LocalStorageKey.LANGUAGE) === LanguageEnum.HU
        ? LanguageEnum.HU
        : LanguageEnum.EN,
    );
    this.translate.use(this.currentLanguage());
    this.jsonService.clearJsonData();
    this.currentTheme.set(
      localStorage.getItem(LocalStorageKey.THEME) &&
        localStorage.getItem(LocalStorageKey.THEME) === ThemeEnum.LIGHT
        ? ThemeEnum.LIGHT
        : ThemeEnum.DARK,
    );

    if (this.currentTheme() === ThemeEnum.DARK) {
      this.setTheme(ThemeEnum.DARK);
    }
    this.currentTheme.set(
      localStorage.getItem(LocalStorageKey.THEME) === ThemeEnum.DARK
        ? ThemeEnum.DARK
        : ThemeEnum.LIGHT,
    );
    if (this.currentTheme() === ThemeEnum.DARK) {
      this.setTheme(ThemeEnum.DARK);
    }
    this.eventService.themeChange.next(this.currentTheme());
  }

  navigateToHome(): void {
    this.router.navigate([RoutePath.DASHBOARD]);
  }

  changeMenuItemState(toChange: MenuOption) {
    if (this.activeOptions().includes(toChange)) {
      this.headerService.setOptions(
        this.headerOptions(),
        this.activeOptions().filter((option) => option !== toChange),
      );
    } else {
      this.headerService.setOptions(this.headerOptions(), [...this.activeOptions(), toChange]);
    }
  }

  executeAction(action: ContextAction): void {
    action.callback();
  }

  handleSave(): void {
    this.headerService.triggerSave();
  }

  handleUndo(): void {
    this.headerService.triggerUndo();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) {
      this.uploadJson(file);
    }
  }

  uploadJson(file: File): void {
    this.jsonService.uploadJson(file).subscribe({
      next: (data) => {
        this.jsonService.setJsonData(data);
        this.router.navigate([RoutePath.NEW], {
          queryParams: { type: data.type },
          state: { projectData: data },
        });
      },
      error: (error: unknown) => {
        const detail = error instanceof Error ? error.message : String(error);
        this.message.error(`${this.translate.instant('HEADER.IMPORT_FAILED')} ${detail}`);
      },
    });
  }

  setLanguage(lang: LanguageEnum): void {
    this.currentLanguage.set(lang);
    this.translate.use(lang);
    localStorage.setItem(LocalStorageKey.LANGUAGE, lang);
    this.languageMenuVisible = false;
    this.restoreLanguageTriggerFocus();
  }

  openLanguageMenu(event: Event, focusLast = false): void {
    event.preventDefault();
    event.stopPropagation();
    this.languageTrigger = event.currentTarget as HTMLButtonElement;
    this.restoreLanguageFocusOnClose = true;
    this.languageMenuVisible = true;
    const focusOption = (attemptsLeft = 10): void => {
      const items = Array.from(
        document
          .getElementById(this.languageMenuId)
          ?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
      );
      const item = focusLast ? items.at(-1) : items[0];
      if (item) {
        item.focus();
        if (document.activeElement !== item && attemptsLeft > 0) {
          setTimeout(() => focusOption(attemptsLeft - 1), 25);
        }
      } else if (attemptsLeft > 0) {
        setTimeout(() => focusOption(attemptsLeft - 1), 25);
      }
    };
    setTimeout(() => focusOption());
  }

  closeLanguageMenu(event: KeyboardEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.languageMenuVisible = false;
    this.restoreLanguageTriggerFocus();
  }

  onLanguageMenuVisibleChange(visible: boolean): void {
    if (!visible && this.restoreLanguageFocusOnClose) {
      this.restoreLanguageFocusOnClose = false;
      this.restoreLanguageTriggerFocus();
    }
  }

  private restoreLanguageTriggerFocus(): void {
    setTimeout(() => this.languageTrigger?.focus());
    setTimeout(() => this.languageTrigger?.focus(), 200);
  }

  focusLanguageOption(event: KeyboardEvent): void {
    const current = event.currentTarget as HTMLElement;
    const menu = current.closest<HTMLElement>('.language-menu');
    const items = Array.from(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const currentIndex = items.indexOf(current);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items.at(-1)?.focus();
    } else if (event.key === 'Escape') {
      this.closeLanguageMenu(event);
    }
  }

  setTheme(theme: ThemeEnum): void {
    localStorage.setItem(LocalStorageKey.THEME, theme);
    this.currentTheme.set(theme);

    const existingLink = document.getElementById('theme-link') as HTMLLinkElement | null;

    if (existingLink) {
      existingLink.parentNode?.removeChild(existingLink);
    }

    this.eventService.themeChange.next(theme);

    if (theme === ThemeEnum.DARK) {
      const link = document.createElement('link');
      link.id = 'theme-link';
      link.rel = 'stylesheet';
      link.href = 'dark.css';
      document.head.appendChild(link);
    } else {
      // back to light: ensure only default (light) styles are active
      // no extra CSS to add because light.css is already injected
    }
  }
}
