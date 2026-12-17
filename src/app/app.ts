import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  computed,
  effect,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { CATALOG } from './core/data/catalog';
import { GLOSSARY } from './core/data/glossary';
import { PALETTES } from './core/data/palettes';
import { LEARNING_TRACKS } from './core/data/tracks';
import {
  AnnotationRecord,
  AppView,
  BookPage,
  BubbleTab,
  ContentBlock,
  FormatFilter,
  GlossaryEntry,
  HighlightTone,
  LearningTrack,
  PanelAnchor,
  ReadingMode,
  ReadingProgressRecord,
  SearchScope,
  ShelfLayout,
  TrackMode,
  TrackStep,
  TurnDirection,
  TurnSnapshot,
  VisualPreferences,
  Work,
} from './core/models';
import {
  BALANCED_TYPOGRAPHY,
  FONT_STACKS,
  PREF_LIMITS,
  sanitizePreferences,
  typographyScore,
} from './core/preferences/preferences';
import { extractBlockText } from './core/reader/block-text';
import {
  TWO_PAGE_SPREAD_MIN_WIDTH,
  buildBookPages,
  firstPageOfSpread,
  spreadForBlock,
  totalSpreads,
} from './core/reader/pagination';
import { countTopics, filterCatalog, searchInWork, searchWorks } from './core/reader/search';
import {
  STORAGE_KEYS,
  readJson,
  sanitizeAnnotations,
  sanitizeCompletedSteps,
  sanitizeProgressMap,
  writeJson,
} from './core/storage/local-store';

const BOOK_TURN_MS_DESKTOP = 680;
const BOOK_TURN_MS_MOBILE = 500;
const DESKTOP_HUD_MIN_WIDTH = 1024;
/** Escrita do progresso no storage após este intervalo sem novas mudanças. */
const PROGRESS_PERSIST_DEBOUNCE_MS = 400;

@Component({
  selector: 'app-root',
  imports: [FormsModule, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit, OnDestroy {
  private readonly bubbleSearchInput = viewChild<ElementRef<HTMLInputElement>>('bubbleSearchInput');

  readonly catalog = CATALOG;
  readonly tracks = LEARNING_TRACKS;
  readonly palettes = PALETTES;
  readonly limits = PREF_LIMITS;
  readonly topicCounts = countTopics(CATALOG);

  /* ---------- ESTADO REATIVO (SIGNALS) ---------- */
  readonly activeView = signal<AppView>('home');
  readonly currentWorkId = signal<string>(CATALOG[0].id);
  readonly activeSectionId = signal<string>(CATALOG[0].sections[0].id);
  readonly prefs = signal<VisualPreferences>(readJson(STORAGE_KEYS.prefs, sanitizePreferences));
  readonly focusMode = signal<boolean>(false);

  // HUD & Bolhas iNiR
  readonly activeBubble = signal<BubbleTab>(null);
  readonly panelAnchor = signal<PanelAnchor>('center');
  private lastTriggerEl: HTMLElement | null = null;

  // Pesquisa
  readonly homeSearch = signal<string>('');
  readonly selectedTopic = signal<string | null>(null);
  readonly formatFilter = signal<FormatFilter>('all');
  readonly shelfLayout = signal<ShelfLayout>('shelf');
  readonly bubbleSearchQuery = signal<string>('');
  readonly searchScope = signal<SearchScope>('works');
  readonly searchSelectedIndex = signal<number>(0);

  // Trilhas
  readonly trackMode = signal<TrackMode>('linear');
  readonly activeTrackId = signal<string | null>(null);
  readonly completedTrackSteps = signal<Record<string, boolean>>(
    readJson(STORAGE_KEYS.completedSteps, sanitizeCompletedSteps)
  );

  // Progresso & Anotações
  readonly progressMap = signal<Record<string, ReadingProgressRecord>>(
    readJson(STORAGE_KEYS.progress, sanitizeProgressMap)
  );
  readonly annotations = signal<AnnotationRecord[]>(
    readJson(STORAGE_KEYS.annotations, sanitizeAnnotations)
  );
  readonly notebookToneFilter = signal<'all' | HighlightTone>('all');
  readonly pulsingBlockId = signal<string | null>(null);
  readonly activeTouchBlockId = signal<string | null>(null);

  // Código, Glossário & Feedback
  readonly codeWrap = signal<boolean>(true);
  readonly copiedBlockId = signal<string | null>(null);
  readonly expandedCodeBlock = signal<ContentBlock | null>(null);
  readonly activeGlossary = signal<GlossaryEntry | null>(null);
  readonly toastMessage = signal<string | null>(null);

  // Livro Aberto & 3D
  readonly currentSpreadIndex = signal<number>(0);
  readonly turnSnapshot = signal<TurnSnapshot | null>(null);
  private turnNonce = 0;

  // Viewport & Régua de Foco
  readonly viewportWidth = signal<number>(typeof window !== 'undefined' ? window.innerWidth : 1280);
  readonly viewportHeight = signal<number>(typeof window !== 'undefined' ? window.innerHeight : 800);
  readonly rulerY = signal<number>(240);
  private pendingRulerY = 240;
  private rulerRafId: number | null = null;
  private scrollRafId: number | null = null;

  // Movimento reduzido: ajuste do app OU preferência do sistema (prefers-reduced-motion)
  private readonly reducedMotionQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  private readonly systemReducedMotion = signal<boolean>(this.reducedMotionQuery?.matches ?? false);
  private readonly onSystemMotionChange = (e: MediaQueryListEvent) =>
    this.systemReducedMotion.set(e.matches);
  readonly motionReduced = computed(() => this.prefs().reducedMotion || this.systemReducedMotion());

  // Timer 20-20-20
  readonly timerRunning = signal<boolean>(false);
  readonly timerSecondsLeft = signal<number>(20 * 60);
  readonly pauseSecondsLeft = signal<number>(20);

  // Touch swipe tracking
  private touchStartX = 0;
  private touchStartY = 0;
  private touchIgnored = false;
  private restoringScroll = false;

  // Timers rastreados para ngOnDestroy limpo
  private timerIntervalId: ReturnType<typeof setInterval> | null = null;
  private pauseIntervalId: ReturnType<typeof setInterval> | null = null;
  private turnFallbackTimeout: ReturnType<typeof setTimeout> | null = null;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;
  private copyTimeout: ReturnType<typeof setTimeout> | null = null;
  private pulseTimeout: ReturnType<typeof setTimeout> | null = null;
  private focusSearchTimeout: ReturnType<typeof setTimeout> | null = null;
  private restoreUnlockTimeout: ReturnType<typeof setTimeout> | null = null;
  private progressPersistTimeout: ReturnType<typeof setTimeout> | null = null;
  /** Timeouts pontuais (espera de render antes de rolar/focar). */
  private readonly pendingTimeouts = new Set<ReturnType<typeof setTimeout>>();

  /* ---------- COMPUTEDS ---------- */
  readonly currentWork = computed<Work>(
    () => this.catalog.find((w) => w.id === this.currentWorkId()) ?? this.catalog[0]
  );

  readonly isDesktopHud = computed(() => this.viewportWidth() >= DESKTOP_HUD_MIN_WIDTH);
  readonly isTwoPageSpread = computed(() => this.viewportWidth() >= TWO_PAGE_SPREAD_MIN_WIDTH);

  readonly hudScrollOffset = computed(() => {
    if (this.focusMode()) return 24;
    return this.isDesktopHud() ? 80 : 72;
  });

  readonly turnDurationMs = computed(() =>
    this.isTwoPageSpread() ? BOOK_TURN_MS_DESKTOP : BOOK_TURN_MS_MOBILE
  );

  readonly isLeftIslandActive = computed(() => this.activeBubble() === 'toc');
  readonly isCenterIslandActive = computed(
    () => this.activeBubble() === 'search' || this.activeBubble() === 'code'
  );
  readonly isRightIslandActive = computed(() => {
    const b = this.activeBubble();
    return b === 'ergonomics' || b === 'notebook' || b === 'timer' || b === 'shortcuts' || b === 'pause';
  });

  readonly navPillOffset = computed(() => {
    const v = this.activeView();
    if (v === 'home') return 0;
    if (v === 'tracks') return 100;
    return 200;
  });

  readonly formatPillOffset = computed(() => {
    const f = this.formatFilter();
    if (f === 'all') return 0;
    if (f === 'documentation') return 100;
    return 200;
  });

  readonly activeFontStack = computed(() => FONT_STACKS[this.prefs().fontFamily]);

  readonly bookFontSizePx = computed(() => {
    const base = this.prefs().fontSizePx;
    return this.viewportWidth() < 640 ? Math.min(base, 17) : Math.min(base, 19);
  });

  readonly typographyScore = computed(() => typographyScore(this.prefs()));

  // Índice de anotações da obra atual: reconstruído em O(n) quando a lista muda,
  // consultado em O(1) por bloco durante o render.
  readonly annotationsByBlockId = computed(() => {
    const map = new Map<string, AnnotationRecord>();
    const wid = this.currentWorkId();
    for (const a of this.annotations()) {
      if (a.workId === wid) map.set(a.blockId, a);
    }
    return map;
  });

  readonly currentWorkAnnotationsCount = computed(() => this.annotationsByBlockId().size);
  readonly totalAnnotationsCount = computed(() => this.annotations().length);

  readonly filteredNotebookItems = computed(() => {
    const tone = this.notebookToneFilter();
    const list = Array.from(this.annotationsByBlockId().values());
    return tone === 'all' ? list : list.filter((a) => a.tone === tone);
  });

  readonly filteredCatalog = computed(() =>
    filterCatalog(this.catalog, {
      query: this.homeSearch(),
      topic: this.selectedTopic(),
      format: this.formatFilter(),
    })
  );

  readonly shelfColumns = computed(() => {
    const vw = this.viewportWidth();
    if (vw < 640) return 1;
    if (vw < 1024) return 2;
    return 3;
  });

  readonly shelfRows = computed(() => {
    const cols = this.shelfColumns();
    const list = this.filteredCatalog();
    const rows: Work[][] = [];
    for (let i = 0; i < list.length; i += cols) {
      rows.push(list.slice(i, i + cols));
    }
    return rows;
  });

  readonly continueReadingList = computed(() => {
    const map = this.progressMap();
    return Object.values(map)
      .filter((r) => r.percent > 0 && r.percent < 100)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((rec) => {
        const work = this.catalog.find((w) => w.id === rec.workId);
        if (!work) return null;
        const totalMin = work.sections.reduce((acc, s) => acc + s.estimatedMin, 0);
        const remainingMin = Math.max(1, Math.round(totalMin * (1 - rec.percent / 100)));
        return { work, percent: Math.round(rec.percent), remainingMin };
      })
      .filter((x): x is { work: Work; percent: number; remainingMin: number } => x !== null);
  });

  readonly currentProgressPercent = computed(() => {
    const rec = this.progressMap()[this.currentWorkId()];
    return Math.round(rec?.percent ?? 0);
  });

  // Pesquisa na Bolha
  readonly bubbleFilteredWorks = computed(() => searchWorks(this.catalog, this.bubbleSearchQuery()));
  readonly inTextMatches = computed(() =>
    searchInWork(this.currentWork(), this.bubbleSearchQuery())
  );

  // Paginação Dinâmica do Modo Livro Aberto (calibrada por fonte, entrelinha, largura e altura)
  readonly bookPages = computed<BookPage[]>(() => {
    const p = this.prefs();
    return buildBookPages(this.currentWork(), {
      fontSizePx: p.fontSizePx,
      lineHeight: p.lineHeight,
      viewportWidth: this.viewportWidth(),
      viewportHeight: this.viewportHeight(),
    });
  });

  readonly totalSpreads = computed(() =>
    totalSpreads(this.bookPages().length, this.isTwoPageSpread())
  );

  readonly spreadIndices = computed(() =>
    Array.from({ length: this.totalSpreads() }, (_, i) => i)
  );

  readonly displayedLeftPage = computed<BookPage | null>(() => {
    const snap = this.turnSnapshot();
    if (snap) return snap.direction === 'prev' ? snap.toLeft : snap.fromLeft;
    const idx = firstPageOfSpread(this.currentSpreadIndex(), this.isTwoPageSpread());
    return this.bookPages()[idx] ?? null;
  });

  readonly displayedRightPage = computed<BookPage | null>(() => {
    if (!this.isTwoPageSpread()) return null;
    const snap = this.turnSnapshot();
    if (snap) return snap.direction === 'next' ? snap.toRight : snap.fromRight;
    return this.bookPages()[this.currentSpreadIndex() * 2 + 1] ?? null;
  });

  readonly canPrevSpread = computed(() => this.currentSpreadIndex() > 0 && !this.turnSnapshot());
  readonly canNextSpread = computed(
    () => this.currentSpreadIndex() < this.totalSpreads() - 1 && !this.turnSnapshot()
  );

  readonly activeTrackContext = computed(() => {
    const tid = this.activeTrackId();
    if (!tid) return null;
    const track = this.tracks.find((t) => t.id === tid);
    if (!track) return null;
    const idx = track.steps.findIndex(
      (s) => s.workId === this.currentWorkId() && s.sectionId === this.activeSectionId()
    );
    const stepIdx = idx >= 0 ? idx : track.steps.findIndex((s) => s.workId === this.currentWorkId());
    if (stepIdx < 0) return null;
    return {
      track,
      step: track.steps[stepIdx],
      nextStep: track.steps[stepIdx + 1] ?? null,
    };
  });

  readonly formattedTimer = computed(() => {
    const total = this.timerSecondsLeft();
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  });

  /** Rolagem só é observada no Leitor em modo Documentação. */
  private readonly tracksDocsScroll = computed(
    () => this.activeView() === 'reader' && this.prefs().readingMode === 'documentation'
  );
  private readonly tracksRuler = computed(
    () => this.activeView() === 'reader' && this.prefs().focusRulerEnabled
  );

  constructor() {
    this.reducedMotionQuery?.addEventListener('change', this.onSystemMotionChange);

    // Mudanças pontuais (preferências, grifos, trilhas): grava imediatamente.
    effect(() => writeJson(STORAGE_KEYS.prefs, this.prefs()));
    effect(() => writeJson(STORAGE_KEYS.annotations, this.annotations()));
    effect(() => writeJson(STORAGE_KEYS.completedSteps, this.completedTrackSteps()));

    // Progresso muda a cada frame de rolagem: grava com debounce e força em pagehide.
    effect(() => {
      this.progressMap();
      if (this.progressPersistTimeout) clearTimeout(this.progressPersistTimeout);
      this.progressPersistTimeout = setTimeout(
        () => this.flushProgress(),
        PROGRESS_PERSIST_DEBOUNCE_MS
      );
    });

    // Listeners nativos (fora do ciclo de detecção de mudanças do Angular):
    // registrados apenas enquanto são úteis, para não disparar render a cada evento.
    effect((onCleanup) => {
      if (!this.tracksDocsScroll()) return;
      const onScroll = () => this.onWindowScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      onCleanup(() => window.removeEventListener('scroll', onScroll));
    });
    effect((onCleanup) => {
      if (!this.tracksRuler()) return;
      const onMove = (e: MouseEvent) => this.onMouseMove(e);
      window.addEventListener('mousemove', onMove, { passive: true });
      onCleanup(() => window.removeEventListener('mousemove', onMove));
    });
  }

  ngOnInit(): void {
    this.timerSecondsLeft.set(this.prefs().breakTimerMin * 60);
  }

  ngOnDestroy(): void {
    this.flushProgress();
    this.reducedMotionQuery?.removeEventListener('change', this.onSystemMotionChange);
    for (const id of [
      this.turnFallbackTimeout,
      this.toastTimeout,
      this.copyTimeout,
      this.pulseTimeout,
      this.focusSearchTimeout,
      this.restoreUnlockTimeout,
      ...this.pendingTimeouts,
    ]) {
      if (id) clearTimeout(id);
    }
    this.pendingTimeouts.clear();
    if (this.timerIntervalId) clearInterval(this.timerIntervalId);
    if (this.pauseIntervalId) clearInterval(this.pauseIntervalId);
    if (this.rulerRafId !== null) cancelAnimationFrame(this.rulerRafId);
    if (this.scrollRafId !== null) cancelAnimationFrame(this.scrollRafId);
  }

  /* ---------- LISTENERS GLOBAIS ---------- */
  @HostListener('window:resize')
  onResize(): void {
    this.viewportWidth.set(window.innerWidth);
    this.viewportHeight.set(window.innerHeight);
    if (this.currentSpreadIndex() >= this.totalSpreads()) {
      this.currentSpreadIndex.set(Math.max(0, this.totalSpreads() - 1));
    }
  }

  private onMouseMove(e: MouseEvent): void {
    this.pendingRulerY = Math.max(0, e.clientY - 20);
    if (this.rulerRafId === null) {
      this.rulerRafId = requestAnimationFrame(() => {
        this.rulerY.set(this.pendingRulerY);
        this.rulerRafId = null;
      });
    }
  }

  /** Mede no máximo uma vez por frame, mesmo com dezenas de eventos de scroll. */
  private onWindowScroll(): void {
    if (this.restoringScroll || this.scrollRafId !== null) return;
    this.scrollRafId = requestAnimationFrame(() => {
      this.scrollRafId = null;
      if (this.tracksDocsScroll() && !this.restoringScroll) this.recordDocsProgress();
    });
  }

  @HostListener('window:pagehide')
  onPageHide(): void {
    if (this.tracksDocsScroll()) this.recordDocsProgress();
    this.flushProgress();
  }

  @HostListener('document:visibilitychange')
  onVisibilityChange(): void {
    if (document.visibilityState === 'hidden') this.onPageHide();
  }

  @HostListener('window:keydown', ['$event'])
  onGlobalKeydown(e: KeyboardEvent): void {
    const target = e.target as HTMLElement | null;
    const tag = target?.tagName ?? '';
    const isInput =
      tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target?.isContentEditable);
    const key = e.key.toLowerCase();

    if ((e.ctrlKey || e.metaKey) && key === 'k') {
      e.preventDefault();
      this.toggleBubble('search', 'center');
      return;
    }
    if (e.key === 'Escape') {
      if (this.activeGlossary()) {
        this.activeGlossary.set(null);
      } else if (this.activeBubble()) {
        this.closeBubble();
      } else if (this.focusMode()) {
        this.focusMode.set(false);
      }
      return;
    }
    // Atalhos de tecla única não devem sequestrar combinações do navegador (Ctrl+F, Ctrl+T…).
    if (isInput || e.ctrlKey || e.metaKey || e.altKey) return;

    const inReader = this.activeView() === 'reader';
    const mode = this.prefs().readingMode;

    if (e.key === '/') {
      e.preventDefault();
      this.toggleBubble('search', 'center');
    } else if (e.key === '?') {
      e.preventDefault();
      this.toggleBubble('shortcuts', 'right');
    } else if (key === 'e') {
      this.toggleBubble('ergonomics', 'right');
    } else if (key === 'g') {
      this.toggleBubble('notebook', 'right');
    } else if (key === 't' && inReader) {
      this.toggleBubble('toc', 'left');
    } else if (key === 'f' && inReader) {
      this.toggleFocusMode();
    } else if (key === 'm' && inReader) {
      this.toggleReadingMode();
    } else if (inReader && mode === 'book_spread') {
      if (e.key === 'ArrowRight' || key === 'l') this.nextSpread();
      if (e.key === 'ArrowLeft' || key === 'h') this.prevSpread();
    } else if (inReader && mode === 'documentation') {
      if (key === 'j') window.scrollBy({ top: 140, behavior: 'smooth' });
      if (key === 'k') window.scrollBy({ top: -140, behavior: 'smooth' });
    }
  }

  /* ---------- NAVEGAÇÃO & BOLHAS iNiR ---------- */
  setView(view: AppView): void {
    if (this.tracksDocsScroll()) this.recordDocsProgress();
    this.activeView.set(view);
    this.closeBubble();
    if (view === 'reader') {
      this.restoreReadingPosition(this.currentWorkId());
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  openWork(workId: string): void {
    if (this.tracksDocsScroll()) this.recordDocsProgress();
    this.currentWorkId.set(workId);
    const work = this.currentWork();
    const saved = this.progressMap()[workId];
    this.activeSectionId.set(saved?.lastSectionId || work.sections[0].id);
    this.activeView.set('reader');
    this.restoreReadingPosition(workId);
  }

  toggleBubble(tab: Exclude<BubbleTab, null>, anchor: PanelAnchor, ev?: Event): void {
    if (this.activeBubble() === tab) {
      this.closeBubble();
      return;
    }
    this.lastTriggerEl = (ev?.currentTarget as HTMLElement) ?? null;
    this.panelAnchor.set(anchor);
    this.activeBubble.set(tab);
    if (tab === 'search') {
      this.searchSelectedIndex.set(0);
      if (this.focusSearchTimeout) clearTimeout(this.focusSearchTimeout);
      this.focusSearchTimeout = setTimeout(() => {
        this.bubbleSearchInput()?.nativeElement.focus();
      }, 60);
    }
  }

  closeBubble(): void {
    if (this.activeBubble() === 'pause' && this.pauseIntervalId) {
      clearInterval(this.pauseIntervalId);
      this.pauseIntervalId = null;
    }
    this.activeBubble.set(null);
    this.lastTriggerEl?.focus();
    this.lastTriggerEl = null;
  }

  toggleFocusMode(): void {
    this.focusMode.update((v) => !v);
    if (this.focusMode()) this.closeBubble();
  }

  /* ---------- PESQUISA POR TECLADO ---------- */
  setSearchScope(scope: SearchScope): void {
    this.searchScope.set(scope);
    this.searchSelectedIndex.set(0);
  }

  onBubbleSearchChange(val: string): void {
    this.bubbleSearchQuery.set(val);
    this.searchSelectedIndex.set(0);
  }

  onSearchKeydown(e: KeyboardEvent): void {
    const len =
      this.searchScope() === 'works'
        ? this.bubbleFilteredWorks().length
        : this.inTextMatches().length;
    if (len === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (this.searchSelectedIndex() + 1) % len;
      this.searchSelectedIndex.set(next);
      this.scrollOptionIntoView(next);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (this.searchSelectedIndex() - 1 + len) % len;
      this.searchSelectedIndex.set(prev);
      this.scrollOptionIntoView(prev);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const idx = this.searchSelectedIndex();
      if (this.searchScope() === 'works') {
        const w = this.bubbleFilteredWorks()[idx];
        if (w) {
          this.openWork(w.id);
          this.closeBubble();
        }
      } else {
        const hit = this.inTextMatches()[idx];
        if (hit) {
          this.jumpToBlock(hit.sectionId, hit.blockId);
          this.closeBubble();
        }
      }
    }
  }

  private scrollOptionIntoView(idx: number): void {
    this.later(() => {
      document.getElementById(`sr-opt-${idx}`)?.scrollIntoView({ block: 'nearest' });
    }, 0);
  }

  /* ---------- PREFERÊNCIAS & ERGONOMIA ---------- */
  updatePref<K extends keyof VisualPreferences>(key: K, value: VisualPreferences[K]): void {
    this.prefs.update((prev) => sanitizePreferences({ ...prev, [key]: value }));
  }

  autoBalanceTypography(): void {
    this.prefs.update((p) => ({ ...p, ...BALANCED_TYPOGRAPHY }));
    const { fontSizePx, lineHeight, measureCh } = BALANCED_TYPOGRAPHY;
    this.showToast(`Tipografia equilibrada (${fontSizePx}px · ${lineHeight.toFixed(2)} · ${measureCh}ch)`);
  }

  setReadingMode(mode: ReadingMode): void {
    if (this.prefs().readingMode === mode) return;
    if (this.tracksDocsScroll()) this.recordDocsProgress();
    this.updatePref('readingMode', mode);
    this.restoreReadingPosition(this.currentWorkId());
  }

  toggleReadingMode(): void {
    this.setReadingMode(
      this.prefs().readingMode === 'documentation' ? 'book_spread' : 'documentation'
    );
  }

  /* ---------- PERSISTÊNCIA EXATA DO PONTO DE LEITURA ---------- */
  getWorkProgressPercent(workId: string): number {
    return Math.round(this.progressMap()[workId]?.percent ?? 0);
  }

  private flushProgress(): void {
    if (this.progressPersistTimeout) {
      clearTimeout(this.progressPersistTimeout);
      this.progressPersistTimeout = null;
    }
    writeJson(STORAGE_KEYS.progress, this.progressMap());
  }

  private recordDocsProgress(): void {
    const docEl = document.documentElement;
    const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
    const y = window.scrollY;
    const ratio = Math.min(1, Math.max(0, y / maxScroll));
    const percent = Math.round(ratio * 100);

    const blocks = Array.from(document.querySelectorAll<HTMLElement>('.doc-block[data-block-id]'));
    const offset = this.hudScrollOffset() + 24;
    let bestBlock = blocks[0];
    for (const el of blocks) {
      if (el.getBoundingClientRect().top <= offset) {
        bestBlock = el;
      } else {
        break;
      }
    }

    const work = this.currentWork();
    const blockId = bestBlock?.dataset['blockId'] ?? work.sections[0].blocks[0].id;
    const sectionId = bestBlock?.dataset['sectionId'] ?? work.sections[0].id;
    this.activeSectionId.set(sectionId);

    this.saveProgressRecord({
      workId: work.id,
      percent,
      lastSectionId: sectionId,
      lastBlockId: blockId,
      scrollY: Math.round(y),
      scrollRatio: ratio,
      spreadIndex: this.findSpreadForBlock(blockId),
      updatedAt: Date.now(),
    });
  }

  private recordBookProgress(spreadIdx: number): void {
    const work = this.currentWork();
    const pages = this.bookPages();
    const page = pages[firstPageOfSpread(spreadIdx, this.isTwoPageSpread())] ?? pages[0];
    const firstItem = page?.items[0];
    const total = this.totalSpreads();
    const percent = total <= 1 ? 100 : Math.round(((spreadIdx + 1) / total) * 100);

    if (firstItem) this.activeSectionId.set(firstItem.sectionId);

    this.saveProgressRecord({
      workId: work.id,
      percent,
      lastSectionId: firstItem?.sectionId ?? work.sections[0].id,
      lastBlockId: firstItem?.block.id ?? work.sections[0].blocks[0].id,
      scrollY: 0,
      scrollRatio: percent / 100,
      spreadIndex: spreadIdx,
      updatedAt: Date.now(),
    });
  }

  private saveProgressRecord(rec: ReadingProgressRecord): void {
    this.progressMap.update((m) => ({ ...m, [rec.workId]: rec }));
  }

  private restoreReadingPosition(workId: string): void {
    const saved = this.progressMap()[workId];
    if (this.prefs().readingMode === 'book_spread') {
      const targetSpread = saved
        ? Math.min(this.totalSpreads() - 1, Math.max(0, saved.spreadIndex))
        : 0;
      this.currentSpreadIndex.set(targetSpread);
      return;
    }

    this.restoringScroll = true;
    this.later(() => {
      if (saved?.lastBlockId) {
        const el = document.getElementById(`blk-${saved.lastBlockId}`);
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY - this.hudScrollOffset() - 12;
          window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
          this.triggerPulse(saved.lastBlockId);
        } else if (saved.scrollRatio > 0) {
          const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
          window.scrollTo({ top: Math.round(maxScroll * saved.scrollRatio), behavior: 'instant' });
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      if (this.restoreUnlockTimeout) clearTimeout(this.restoreUnlockTimeout);
      this.restoreUnlockTimeout = setTimeout(() => {
        this.restoringScroll = false;
      }, 160);
    }, 30);
  }

  restartWorkReading(): void {
    const work = this.currentWork();
    const firstSec = work.sections[0];
    this.saveProgressRecord({
      workId: work.id,
      percent: 0,
      lastSectionId: firstSec.id,
      lastBlockId: firstSec.blocks[0].id,
      scrollY: 0,
      scrollRatio: 0,
      spreadIndex: 0,
      updatedAt: Date.now(),
    });
    this.currentSpreadIndex.set(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.showToast('Leitura reiniciada para o início da obra');
  }

  jumpToSection(sectionId: string): void {
    this.activeSectionId.set(sectionId);
    const sec = this.currentWork().sections.find((s) => s.id === sectionId);
    if (!sec) return;
    if (this.prefs().readingMode === 'book_spread') {
      this.goToSpread(this.findSpreadForBlock(sec.blocks[0].id));
      return;
    }
    this.later(() => {
      const el = document.getElementById(`sec-${sectionId}`);
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - this.hudScrollOffset() - 12;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    }, 20);
  }

  jumpToBlock(sectionId: string, blockId: string): void {
    this.activeSectionId.set(sectionId);
    this.activeView.set('reader');
    if (this.prefs().readingMode === 'book_spread') {
      this.goToSpread(this.findSpreadForBlock(blockId));
      return;
    }
    this.later(() => {
      const el = document.getElementById(`blk-${blockId}`);
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - this.hudScrollOffset() - 16;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        this.triggerPulse(blockId);
      }
    }, 30);
  }

  private findSpreadForBlock(blockId: string): number {
    return spreadForBlock(this.bookPages(), blockId, this.isTwoPageSpread());
  }

  private triggerPulse(blockId: string): void {
    this.pulsingBlockId.set(blockId);
    if (this.pulseTimeout) clearTimeout(this.pulseTimeout);
    this.pulseTimeout = setTimeout(() => this.pulsingBlockId.set(null), 1300);
  }

  /* ---------- ANIMAÇÃO 3D DE FOLHA NO MODO LIVRO ABERTO ---------- */
  nextSpread(): void {
    if (!this.canNextSpread()) return;
    this.animateToSpread(this.currentSpreadIndex() + 1, 'next');
  }

  prevSpread(): void {
    if (!this.canPrevSpread()) return;
    this.animateToSpread(this.currentSpreadIndex() - 1, 'prev');
  }

  goToSpread(target: number): void {
    const clamped = Math.max(0, Math.min(this.totalSpreads() - 1, target));
    if (clamped === this.currentSpreadIndex()) return;
    this.animateToSpread(clamped, clamped > this.currentSpreadIndex() ? 'next' : 'prev');
  }

  private animateToSpread(target: number, direction: TurnDirection): void {
    if (this.motionReduced()) {
      this.currentSpreadIndex.set(target);
      this.recordBookProgress(target);
      return;
    }

    const pages = this.bookPages();
    const two = this.isTwoPageSpread();
    const cur = this.currentSpreadIndex();

    const fromLeft = pages[firstPageOfSpread(cur, two)] ?? null;
    const fromRight = two ? (pages[cur * 2 + 1] ?? null) : null;
    const toLeft = pages[firstPageOfSpread(target, two)] ?? null;
    const toRight = two ? (pages[target * 2 + 1] ?? null) : null;

    const leafFront = direction === 'next' ? (two ? fromRight : fromLeft) : fromLeft;
    const leafBack = direction === 'next' ? toLeft : two ? toRight : toLeft;

    const nonce = ++this.turnNonce;
    this.turnSnapshot.set({
      nonce,
      direction,
      fromLeft,
      fromRight,
      toLeft,
      toRight,
      leafFront,
      leafBack,
    });

    this.currentSpreadIndex.set(target);
    this.recordBookProgress(target);

    if (this.turnFallbackTimeout) clearTimeout(this.turnFallbackTimeout);
    this.turnFallbackTimeout = setTimeout(() => {
      if (this.turnSnapshot()?.nonce === nonce) {
        this.turnSnapshot.set(null);
      }
    }, this.turnDurationMs() + 90);
  }

  onTurnAnimationEnd(e: AnimationEvent, nonce: number): void {
    if (e.target !== e.currentTarget) return;
    if (this.turnSnapshot()?.nonce === nonce) {
      if (this.turnFallbackTimeout) clearTimeout(this.turnFallbackTimeout);
      this.turnSnapshot.set(null);
    }
  }

  onBookTouchStart(e: TouchEvent): void {
    const target = e.target as HTMLElement | null;
    this.touchIgnored = Boolean(target?.closest('.code-pre, .table-scroll, button, input'));
    if (this.touchIgnored || e.touches.length !== 1) return;
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
  }

  onBookTouchEnd(e: TouchEvent): void {
    if (this.touchIgnored || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - this.touchStartX;
    const dy = e.changedTouches[0].clientY - this.touchStartY;
    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.45) {
      if (dx < 0) this.nextSpread();
      else this.prevSpread();
    }
  }

  /* ---------- ANOTAÇÕES, GRIFOS & GLOSSÁRIO ---------- */
  getAnnotation(blockId: string): AnnotationRecord | undefined {
    return this.annotationsByBlockId().get(blockId);
  }

  onBlockTap(blockId: string, e: Event): void {
    if ((e.target as HTMLElement)?.closest('button, a, pre')) return;
    this.activeTouchBlockId.update((cur) => (cur === blockId ? null : blockId));
  }

  applyHighlight(sectionId: string, block: ContentBlock, tone: HighlightTone): void {
    const workId = this.currentWorkId();
    const excerpt = extractBlockText(block).slice(0, 140);
    const existing = this.getAnnotation(block.id);

    if (existing) {
      this.annotations.update((list) =>
        list.map((a) =>
          a.blockId === block.id && a.workId === workId ? { ...a, tone, updatedAt: Date.now() } : a
        )
      );
    } else {
      const created: AnnotationRecord = {
        id: `${workId}:${block.id}`,
        workId,
        sectionId,
        blockId: block.id,
        tone,
        bookmarked: true,
        note: '',
        excerpt,
        updatedAt: Date.now(),
      };
      this.annotations.update((list) => [created, ...list]);
    }
    this.showToast('Grifo salvo no caderno');
  }

  updateAnnotationNote(blockId: string, note: string): void {
    const workId = this.currentWorkId();
    this.annotations.update((list) =>
      list.map((a) =>
        a.blockId === blockId && a.workId === workId ? { ...a, note, updatedAt: Date.now() } : a
      )
    );
  }

  clearAnnotation(blockId: string): void {
    const workId = this.currentWorkId();
    this.annotations.update((list) =>
      list.filter((a) => !(a.blockId === blockId && a.workId === workId))
    );
    this.showToast('Grifo removido');
  }

  openGlossary(term: string, ev: Event): void {
    ev.stopPropagation();
    const entry = GLOSSARY[term];
    if (entry) this.activeGlossary.set(entry);
  }

  /* ---------- CÓDIGO & CÓPIA ROBUSTA (3 CAMADAS) ---------- */
  splitLines(code?: string): string[] {
    return (code ?? '').split('\n');
  }

  expandCodeBlock(block: ContentBlock, ev: Event): void {
    ev.stopPropagation();
    this.expandedCodeBlock.set(block);
    this.panelAnchor.set('center');
    this.activeBubble.set('code');
  }

  async copyCode(text: string, blockId: string, ev?: Event): Promise<void> {
    ev?.stopPropagation();
    if (!text) return;

    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      this.copiedBlockId.set(blockId);
      this.showToast('Código copiado para a área de transferência');
      if (this.copyTimeout) clearTimeout(this.copyTimeout);
      this.copyTimeout = setTimeout(() => this.copiedBlockId.set(null), 1800);
    } else {
      const pre = document.querySelector<HTMLElement>(`pre[data-code-id="${blockId}"]`);
      if (pre) {
        const range = document.createRange();
        range.selectNodeContents(pre);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      this.showToast('Trecho selecionado — pressione Ctrl+C para copiar');
    }
  }

  /* ---------- TRILHAS ---------- */
  getStepsByTier(track: LearningTrack, tier: string): TrackStep[] {
    return track.steps.filter((s) => s.tier === tier);
  }

  isTrackStepDone(trackId: string, order: number): boolean {
    return Boolean(this.completedTrackSteps()[`${trackId}:${order}`]);
  }

  toggleTrackStepDone(trackId: string, order: number): void {
    const key = `${trackId}:${order}`;
    this.completedTrackSteps.update((m) => {
      const next = { ...m };
      if (next[key]) delete next[key];
      else next[key] = true;
      return next;
    });
  }

  getTrackCompletionPercent(track: LearningTrack): number {
    if (track.steps.length === 0) return 0;
    const done = track.steps.filter((s) => this.isTrackStepDone(track.id, s.linearOrder)).length;
    return Math.round((done / track.steps.length) * 100);
  }

  openTrackStep(trackId: string, step: TrackStep): void {
    if (this.tracksDocsScroll()) this.recordDocsProgress();
    this.activeTrackId.set(trackId);
    this.currentWorkId.set(step.workId);
    this.activeView.set('reader');
    this.jumpToSection(step.sectionId);
  }

  /* ---------- TIMER 20-20-20 ---------- */
  toggleTimer(): void {
    if (this.timerRunning()) {
      if (this.timerIntervalId) clearInterval(this.timerIntervalId);
      this.timerIntervalId = null;
      this.timerRunning.set(false);
      return;
    }
    this.timerRunning.set(true);
    this.timerIntervalId = setInterval(() => {
      const next = this.timerSecondsLeft() - 1;
      if (next <= 0) {
        this.resetTimer();
        this.startBreathingPause();
      } else {
        this.timerSecondsLeft.set(next);
      }
    }, 1000);
  }

  resetTimer(): void {
    if (this.timerIntervalId) clearInterval(this.timerIntervalId);
    this.timerIntervalId = null;
    this.timerRunning.set(false);
    this.timerSecondsLeft.set(this.prefs().breakTimerMin * 60);
  }

  startBreathingPause(): void {
    this.pauseSecondsLeft.set(20);
    this.panelAnchor.set('center');
    this.activeBubble.set('pause');
    if (this.pauseIntervalId) clearInterval(this.pauseIntervalId);
    this.pauseIntervalId = setInterval(() => {
      const left = this.pauseSecondsLeft() - 1;
      if (left <= 0) {
        if (this.pauseIntervalId) clearInterval(this.pauseIntervalId);
        this.pauseIntervalId = null;
        this.closeBubble();
        this.showToast('Pausa ocular concluída — bons estudos!');
      } else {
        this.pauseSecondsLeft.set(left);
      }
    }, 1000);
  }

  /* ---------- UTILITÁRIOS ---------- */
  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => this.toastMessage.set(null), 2400);
  }

  /** setTimeout rastreado: cancelado automaticamente em ngOnDestroy. */
  private later(fn: () => void, ms: number): void {
    const id = setTimeout(() => {
      this.pendingTimeouts.delete(id);
      fn();
    }, ms);
    this.pendingTimeouts.add(id);
  }
}
