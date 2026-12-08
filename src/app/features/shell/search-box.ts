import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    effect,
    inject,
    signal,
    untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { I18n } from '../../shared/i18n/i18n.service';
import { Icon } from '../../shared/ui/icon';
import { ModelStore } from '../../state/model.store';

/** Filter input. Typing is debounced with RxJS before it reaches the store. */
@Component({
    selector: 'app-search-box',
    imports: [Icon],
    template: `
        <label class="visually-hidden" for="type-search">{{ t('search.label') }}</label>
        <app-icon name="search" class="icon" />
        <input
            id="type-search"
            class="input"
            type="search"
            autocomplete="off"
            spellcheck="false"
            [placeholder]="t('search.placeholder')"
            [value]="text()"
            (input)="onInput($event)"
            (keydown.escape)="clear()"
        />
        @if (store.searchMatches(); as matches) {
            <span class="visually-hidden" aria-live="polite">{{
                t('search.results', { count: matches.size })
            }}</span>
        }
    `,
    styles: `
        :host {
            position: relative;
            display: block;
            min-width: 12rem;
            max-width: 22rem;
            flex: 1;
        }
        .icon {
            position: absolute;
            inset-inline-start: var(--space-3);
            top: 50%;
            translate: 0 -50%;
            color: var(--color-text-muted);
            pointer-events: none;
        }
        input {
            padding-inline-start: calc(var(--space-3) * 2 + 1.125rem);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchBox {
    protected readonly store = inject(ModelStore);

    protected readonly t = inject(I18n).t;

    protected readonly text = signal(this.store.search());

    private readonly input$ = new Subject<string>();

    constructor() {
        this.input$
            .pipe(debounceTime(150), distinctUntilChanged(), takeUntilDestroyed(inject(DestroyRef)))
            .subscribe((term) => this.store.setSearch(term));

        // When the store clears the search (e.g. a new model was loaded), clear the field too.
        effect(() => {
            if (this.store.search() === '' && untracked(this.text) !== '') this.text.set('');
        });
    }

    protected onInput(event: Event): void {
        const value = (event.target as HTMLInputElement).value;
        this.text.set(value);
        this.input$.next(value);
    }

    protected clear(): void {
        this.text.set('');
        this.input$.next('');
        this.store.setSearch('');
    }
}
