// The menus. Each one is drawn as a piece of station equipment with slots, cards and a few big buttons.
import * as G from './game.ts';
import type { Sound } from './audio.ts';
import { DECOR, INTRO, STORIES } from './content.ts';
import { dishArt, hex, icon, ingredientIcon, type IconName } from './icons.ts';
import { RECIPES, recipeById, type Recipe } from './recipes.ts';
import { OPTIONS, saveSettings, settings } from './settings.ts';

export type PanelKind = 'title' | 'intro' | 'help' | 'journal' | 'lab' | 'kitchen' | 'counter' | 'generator' | 'bunk' | 'board' | 'garden' | 'drinks' | 'ending' | 'settings';

export interface PanelHooks {
  state(): G.State;
  /** Called after any change to the state. */
  changed(): void;
  served(result: G.Served): void;
  refused(): void;
  /** A dish has just left the stove. */
  cooked(): void;
  newGame(): void;
  hasSave(): boolean;
  sound(name: Sound): void;
}

type Child = Node | string;

function make<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...children: Child[]) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

/** Turns fixed markup from the icon set into a node. */
function art(markup: string, className = 'art') {
  const node = make('span', className);
  node.innerHTML = markup;
  return node;
}

const coins = (amount: number) => make('span', 'coins', art(icon('coin')), String(amount));

/** Filled and empty dots for levels, hearts and cooking steps. */
const pips = (on: number, max: number, className = 'pips') =>
  make('span', className, ...Array.from({ length: max }, (_, i) => make('i', i < on ? 'on' : '')));

const CONTROLS: [string, string][] = [
  ['W A S D', 'Đi, bơi, lái tàu'],
  ['E', 'Dùng đồ vật, đáp, cập bến'],
  ['R', 'Phát xung đuổi thú'],
  ['Q', 'Bỏ món vừa nhặt'],
  ['F', 'Tắt mở đèn'],
  ['J', 'Sổ trạm'],
  ['H', 'Hướng dẫn'],
  ['O', 'Cài đặt'],
  ['M', 'Tắt tiếng'],
];

const TIPS = [
  'Một ngày: lấy nguyên liệu, nấu đúng món khách gọi, giao cho khách rồi đi ngủ.',
  'Món nấu xong theo băng chuyền sang khoang phục vụ. Ở bàn đóng gói bấm E ba lần, rồi cầm hộp ra quầy.',
  'Giao đúng món liên tiếp được thêm boa và lên sao. Món của ngày trả gấp rưỡi.',
  'Trồng mẫu ở vườn thủy canh, ngủ một đêm rồi hái. Sổ trạm (J) có bản đồ hệ sao.',
  'Phân tích nguyên liệu để mở công thức mới trong sổ.',
  'Hành tinh xa bị chắn. Lắp mô-đun tàu ở bàn phân tích để bay qua.',
  'Mỗi hành tinh có một trùm. Xung chỉ có tác dụng khi nó đuối sức.',
  'Điện thoại: cần gạt để đi, kéo màn hình để nhìn trong trạm.',
];

const HEADERS: Record<PanelKind, [IconName, string]> = {
  title: ['star', 'STAR'],
  intro: ['ship', 'Trạm bỏ trống'],
  help: ['board', 'Hướng dẫn'],
  journal: ['book', 'Sổ trạm'],
  lab: ['lab', 'Xưởng nghiên cứu'],
  kitchen: ['pot', 'Bếp'],
  counter: ['guest', 'Quầy phục vụ'],
  generator: ['bolt', 'Máy phát'],
  bunk: ['bed', 'Giường nghỉ'],
  board: ['board', 'Bảng tin'],
  garden: ['leaf', 'Vườn thủy canh'],
  drinks: ['cup', 'Máy đồ uống'],
  ending: ['star', 'Đêm yên tĩnh'],
  settings: ['gear', 'Cài đặt'],
};

const TABS: Partial<Record<PanelKind, string[]>> = {
  lab: ['Mẫu vật', 'Trang bị', 'Tàu'],
  journal: ['Công thức', 'Khách quen', 'Bản đồ', 'Manh mối'],
  board: ['Đơn giao', 'Trang trí', 'Thành tựu'],
};

/** Seconds for the heat marker to cross the bar and come back. Longer recipes run hotter. */
const cookPeriod = (recipe: Recipe, stove: number) => (2 - (recipe.needs.length - 2) * 0.25) * (1 + stove * 0.15);

/** Seconds for a cup to fill to the brim. */
const POUR_SECONDS = 2.4;

export class Panel {
  kind: PanelKind | null = null;
  private tab = 0;
  private note: string[] = [];
  private confirming = false;
  private page = 0;
  private selected = RECIPES[0].id;
  /** The pot on the fire: which recipe, when this stir began and the results so far. */
  private pot: { id: string; since: number; catches: G.Quality[] } | null = null;

  /** The cup under the tap, and when it began filling. */
  private cup: { drink: number; since: number } | null = null;

  constructor(
    private root: HTMLElement,
    private hooks: PanelHooks,
  ) {}

  open(kind: PanelKind) {
    this.kind = kind;
    this.tab = 0;
    this.note = [];
    this.confirming = false;
    this.page = 0;
    this.pot = null;
    this.cup = null;
    // The kitchen opens on whatever the customer is waiting for.
    if (kind === 'kitchen') this.selected = G.currentOrder(this.hooks.state()).id;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    this.kind = null;
    this.pot = null;
    this.cup = null;
    this.root.classList.add('hidden');
  }

  /** Space catches the heat while cooking and shuts the tap while pouring. */
  press(code: string) {
    if (code === 'Space' && this.pot) this.catchHeat();
    else if (code === 'Space' && this.cup) this.shutTap();
  }

  /** Opens the counter and gives the customer the boxed dish in one move. */
  handOver() {
    this.open('counter');
    this.serve();
  }

  private button(content: Child[], enabled: boolean, onClick: () => void, className = '') {
    const node = make('button', className, ...content);
    node.type = 'button';
    node.disabled = !enabled;
    node.addEventListener('click', () => {
      this.hooks.sound('ui');
      onClick();
    });
    return node;
  }

  private act(change: () => void) {
    change();
    this.hooks.changed();
    this.render();
  }

  private render() {
    if (!this.kind) return;
    const kind = this.kind;
    const [name, title] = HEADERS[kind];
    const closable = kind !== 'title' && kind !== 'intro';
    const header = make('header', '', art(icon(name)), make('h2', '', title));
    if (kind !== 'title' && kind !== 'intro' && kind !== 'help' && kind !== 'settings' && kind !== 'ending') header.append(coins(this.hooks.state().money));
    if (closable) {
      const close = this.button([art(icon('close'))], true, () => this.close(), 'close');
      close.setAttribute('aria-label', 'Đóng');
      header.append(close);
    }
    const tabs = TABS[kind];
    const nav = tabs
      ? [make('nav', '', ...tabs.map((label, i) => this.button([label], true, () => ((this.tab = i), this.render()), i === this.tab ? 'tab on' : 'tab')))]
      : [];
    const notes = this.note.length ? [make('div', 'notes', ...this.note.map((n) => make('p', '', n)))] : [];
    const scrolled = this.root.querySelector('.body')?.scrollTop ?? 0;
    const body = make('div', 'body', ...notes, ...this[kind]());
    this.root.dataset.kind = kind;
    this.root.replaceChildren(header, ...nav, body);
    body.scrollTop = scrolled;
  }

  private title(): Node[] {
    const saved = this.hooks.hasSave();
    return [
      make('p', 'lead', 'Quán ăn và phòng nghiên cứu ở rìa một hệ sao. Người trông trạm trước đã biến mất.'),
      make(
        'div',
        'actions',
        this.button([saved ? 'Chơi tiếp' : 'Bắt đầu'], true, () => (saved ? this.close() : this.open('intro')), 'primary'),
        ...(saved
          ? [
              this.button([this.confirming ? 'Bấm lần nữa để xóa bản lưu' : 'Chơi mới'], true, () => {
                if (this.confirming) {
                  this.hooks.newGame();
                  this.open('intro');
                } else {
                  this.confirming = true;
                  this.render();
                }
              }),
            ]
          : []),
      ),
    ];
  }

  private intro(): Node[] {
    const last = this.page === INTRO.length - 1;
    return [
      make('p', 'lead', INTRO[this.page]),
      make(
        'div',
        'actions',
        this.button([last ? 'Vào trạm' : 'Tiếp'], true, () => {
          if (last) return this.close();
          this.page++;
          this.render();
        }, 'primary'),
        pips(this.page + 1, INTRO.length),
      ),
    ];
  }

  private help(): Node[] {
    return [
      make('dl', 'keys', ...CONTROLS.flatMap(([key, what]) => [make('dt', '', ...key.split(' ').map((k) => make('kbd', '', k))), make('dd', '', what)])),
      ...TIPS.map((tip) => make('p', 'muted', tip)),
      make('div', 'actions', this.settingsButton()),
    ];
  }

  private settingsButton() {
    return this.button([art(icon('gear')), 'Cài đặt'], true, () => this.open('settings'));
  }

  private settings(): Node[] {
    return OPTIONS.map(({ id, label, min, max }) => {
      const slider = make('input');
      slider.type = 'range';
      slider.min = String(min);
      slider.max = String(max);
      slider.step = '0.1';
      slider.value = String(settings[id]);
      slider.addEventListener('input', () => {
        settings[id] = Number(slider.value);
        saveSettings();
      });
      slider.addEventListener('change', () => this.hooks.sound('ui'));
      return make('label', 'row', label, slider);
    });
  }

  /** An ingredient as a slot: picture, and how many are held against how many are wanted. */
  private slot(kind: number, need?: number) {
    const state = this.hooks.state();
    const have = state.storage[kind];
    const item = G.INGREDIENTS[kind];
    const planet = G.PLANETS[G.planetIndex(item.planet)].name;
    const node = make('span', `slot ${need !== undefined && have < need ? 'short' : ''}`, art(ingredientIcon(kind)), make('b', '', need === undefined ? String(have) : `${have}/${need}`));
    node.title = `${item.name}, ${item.rare ? `trùm ${planet}` : planet}`;
    return make('span', 'slot-group', node, make('small', '', item.name));
  }

  /** The two-page recipe book. In the kitchen the right page can cook. */
  private book(cooking: boolean): Node {
    const state = this.hooks.state();
    const wanted = state.servedToday < G.CUSTOMERS_PER_DAY ? G.currentOrder(state).id : null;
    const list = make(
      'div',
      'page list',
      ...RECIPES.map((recipe) => {
        const known = G.isKnown(state, recipe);
        const entry = this.button(
          [
            art(known ? dishArt(recipe) : icon('lock'), 'thumb'),
            make('span', '', known ? recipe.name : '? ? ?'),
            ...(known && recipe.id === state.special ? [art(icon('star'), 'special')] : []),
            ...(recipe.id === wanted ? [make('em', '', 'khách gọi')] : G.canCook(state, recipe) ? [art(icon('check'), 'ready')] : []),
          ],
          true,
          () => ((this.selected = recipe.id), this.render()),
          `entry ${known ? '' : 'locked'} ${recipe.id === this.selected ? 'on' : ''}`,
        );
        return entry;
      }),
    );

    const recipe = recipeById(this.selected)!;
    const known = G.isKnown(state, recipe);
    const detail = known
      ? [
          art(dishArt(recipe), 'hero'),
          make('h3', '', recipe.name),
          make('p', 'muted', recipe.blurb),
          make('div', 'slots', ...recipe.needs.map((kind) => this.slot(kind, 1))),
          make('p', 'facts', coins(G.priceToday(state, recipe)), make('span', '', `Canh lửa ${recipe.needs.length - 1} lần`)),
          make('p', 'tags', ...[...G.dishProperties(recipe)].map((p) => make('span', '', G.PROPERTIES[p]))),
        ]
      : [
          art(icon('lock'), 'hero'),
          make('h3', '', 'Chưa biết công thức'),
          make('p', 'muted', 'Phân tích đủ các nguyên liệu dưới đây để chép công thức vào sổ.'),
          make(
            'div',
            'slots',
            ...recipe.needs.map((kind) =>
              state.analyzed[kind] || state.storage[kind] > 0 ? this.slot(kind) : make('span', 'slot-group', make('span', 'slot unknown', '?'), make('small', '', G.PLANETS[G.planetIndex(G.INGREDIENTS[kind].planet)].name)),
            ),
          ),
        ];
    if (cooking && known) {
      detail.push(
        state.dish
          ? make('div', 'actions', make('p', 'muted', `Món ${recipeById(state.dish)!.name} còn chưa giao.`), this.discardButton())
          : this.button([art(icon('pot')), 'Nấu món này'], G.canCook(state, recipe), () => {
              this.pot = { id: recipe.id, since: performance.now(), catches: [] };
              this.render();
            }, 'primary'),
      );
    }
    return make('div', 'book', list, make('div', 'page detail', ...detail));
  }

  /** Two presses, so a dish is never thrown out by accident. */
  private discardButton() {
    return this.button([this.confirming ? 'Bấm lần nữa để bỏ' : 'Bỏ món đang chờ'], true, () => {
      if (!this.confirming) {
        this.confirming = true;
        return this.render();
      }
      this.confirming = false;
      this.act(() => {
        G.discard(this.hooks.state());
        this.note = ['Đã bỏ món. Nguyên liệu mất và chuỗi đúng món về 0.'];
      });
    });
  }

  private drinks(): Node[] {
    const state = this.hooks.state();
    const wanted = state.servedToday < G.CUSTOMERS_PER_DAY ? G.wantedDrink(state) : null;
    if (this.cup) return this.tap();
    return [
      make('p', 'muted', wanted === null ? 'Khách này không gọi đồ uống.' : `Khách gọi ${G.DRINKS[wanted].name}. Rót đúng vạch được thêm boa.`),
      make(
        'div',
        'grid',
        ...G.DRINKS.map((drink, i) => {
          const dot = make('span', 'swatch');
          dot.style.background = hex(drink.color);
          return make(
            'article',
            `card ${state.drink === i ? 'done' : ''}`,
            dot,
            make('h3', '', drink.name),
            state.drink === i ? make('p', 'muted', state.drinkPerfect ? 'Đang cầm, đúng vạch' : 'Đang cầm') : i === wanted ? make('em', 'badge-special', 'Khách gọi') : '',
            this.button(['Rót'], true, () => {
              this.cup = { drink: i, since: performance.now() };
              this.note = [];
              this.render();
            }, i === wanted && state.drink !== i ? 'primary' : ''),
          );
        }),
      ),
    ];
  }

  private level() {
    return Math.min(1, (performance.now() - this.cup!.since) / 1000 / POUR_SECONDS);
  }

  private tap(): Node[] {
    const { drink, since } = this.cup!;
    const liquid = make('i');
    liquid.style.background = hex(G.DRINKS[drink].color);
    const line = make('b');
    line.style.bottom = `${G.POUR_LINE * 100}%`;
    const follow = () => {
      if (this.cup?.since !== since || !liquid.isConnected) return;
      liquid.style.height = `${this.level() * 100}%`;
      if (this.level() >= 1) return this.shutTap();
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
    return [
      make('h3', 'center', G.DRINKS[drink].name),
      make('div', 'glass', liquid, line),
      make('p', 'muted center', 'Khóa vòi khi nước chạm vạch.'),
      make('div', 'actions', this.button(['Khóa vòi (Space)'], true, () => this.shutTap(), 'primary')),
    ];
  }

  private shutTap() {
    if (!this.cup) return;
    const level = this.level();
    const { drink } = this.cup;
    this.cup = null;
    const state = this.hooks.state();
    if (G.pour(state, drink, level)) {
      this.hooks.sound(state.drinkPerfect ? 'good' : 'pickup');
      this.hooks.changed();
      return this.close();
    }
    this.hooks.sound('warn');
    this.note = [level < G.POUR_LINE ? 'Còn lưng quá, đổ đi rót lại.' : 'Tràn mất rồi, rót lại.'];
    this.render();
  }

  private journal(): Node[] {
    const state = this.hooks.state();
    if (this.tab === 0) return [this.book(false)];
    if (this.tab === 1) {
      return G.SPECIES.map((species, i) => ({ species, i }))
        .filter(({ species }) => species.tier <= state.ship)
        .map(({ species, i }) => {
          const hearts = G.hearts(state, i);
          const face = make('span', 'face');
          face.style.background = hex(species.color);
          return make(
            'article',
            'card wide',
            make('div', 'head', face, make('h3', '', species.name), pips(hearts, STORIES[i].length, 'hearts')),
            make('p', 'tags', ...species.loves.map((p) => make('span', 'good', G.PROPERTIES[p])), make('span', 'bad', G.PROPERTIES[species.hates])),
            ...STORIES[i].slice(0, hearts).map((line) => make('p', 'muted', line)),
          );
        });
    }
    if (this.tab === 2) return this.map();
    return [
      make('p', 'muted', `${state.clues}/${G.CLUES.length} manh mối. Khách được ăn đúng món sẽ kể thêm.`),
      ...G.CLUES.slice(0, state.clues).map((clue) => make('article', 'card wide', make('p', '', clue))),
    ];
  }

  /** The star system as a chart, then what each planet holds. */
  private map(): Node[] {
    const state = this.hooks.state();
    const places = [
      [190, 96],
      [330, 188],
      [96, 206],
      [372, 62],
    ];
    const chart = G.PLANETS.map((planet, i) => {
      const [x, y] = places[i];
      const open = G.canReach(state, planet.id);
      const ring = i ? `<circle cx="${x}" cy="${y}" r="34" fill="none" stroke="${['#b8a48c', '#a98be0', '#ff7a45'][i - 1]}" stroke-width="3" stroke-dasharray="${open ? '2 10' : '9 6'}" opacity="${open ? 0.45 : 1}"/>` : '';
      return `<path d="M240 140 L${x} ${y}" stroke="#4b5779" stroke-width="2" stroke-dasharray="4 6"/>${ring}<circle cx="${x}" cy="${y}" r="20" fill="${hex(planet.color)}" opacity="${open ? 1 : 0.5}"/><text x="${x}" y="${y + 48}" text-anchor="middle">${planet.name}</text>`;
    }).join('');
    const station = '<g transform="translate(240 140)"><circle r="15" fill="#f2b84b"/><path d="M-24 0h48M0-24v48" stroke="#f2b84b" stroke-width="4"/></g><text x="240" y="184" text-anchor="middle">Trạm</text>';
    return [
      art(`<svg viewBox="0 0 480 270" fill="#f4efe2" font-size="14" font-weight="700">${chart}${station}</svg>`, 'starmap'),
      ...G.PLANETS.map((planet, i) => {
        const dot = make('span', 'face');
        dot.style.background = hex(planet.color);
        const module = G.SHIP_MODULES[i - 1];
        return make(
          'article',
          'card wide',
          make('div', 'head', dot, make('h3', '', planet.name), G.canReach(state, planet.id) ? art(icon('check'), 'ready') : art(icon('lock'))),
          make('p', 'muted', G.canReach(state, planet.id) ? planet.rule : `Cần ${module.name}`),
          make(
            'div',
            'slots',
            ...G.INGREDIENTS.map((item, kind) => ({ item, kind }))
              .filter(({ item }) => item.planet === planet.id)
              .map(({ kind }) =>
                state.analyzed[kind] || state.storage[kind] > 0
                  ? this.slot(kind)
                  : make('span', 'slot-group', make('span', 'slot unknown', '?'), make('small', '', G.INGREDIENTS[kind].rare ? 'Của trùm' : 'Chưa gặp')),
              ),
          ),
        );
      }),
    ];
  }

  private lab(): Node[] {
    const state = this.hooks.state();
    if (this.tab === 1) {
      return [
        make(
          'div',
          'grid',
          ...(Object.keys(G.GEAR) as G.Gear[]).map((key) => {
            const full = state[key] >= G.MAX_LEVEL;
            const cost = G.upgradeCost(state[key]);
            return make(
              'article',
              'card',
              make('h3', '', G.GEAR[key].label),
              make('strong', '', `${G.GEAR[key].value(state)} ${G.GEAR[key].unit}`),
              pips(state[key], G.MAX_LEVEL),
              this.button(full ? ['Tối đa'] : ['Nâng cấp', coins(cost)], !full && state.money >= cost, () => this.act(() => G.upgrade(state, key))),
            );
          }),
        ),
      ];
    }
    if (this.tab === 2) {
      return G.SHIP_MODULES.map((module, i) => {
        const fitted = i < state.ship;
        const planet = G.PLANETS[i + 1];
        const dot = make('span', 'face');
        dot.style.background = hex(planet.color);
        return make(
          'article',
          `card wide module ${fitted ? 'done' : ''}`,
          make('div', 'head', dot, make('h3', '', module.name), fitted ? art(icon('check'), 'ready') : ''),
          make('p', 'muted', `Vượt ${module.hazard.toLowerCase()} để tới ${planet.name}.`),
          fitted
            ? make('p', 'muted', 'Đã lắp')
            : this.button(['Lắp', coins(module.cost)], i === state.ship && state.money >= module.cost, () =>
                this.act(() => {
                  G.fitModule(state);
                  this.hooks.sound('good');
                }),
              ),
        );
      });
    }
    const known = G.INGREDIENTS.map((_, kind) => kind).filter((kind) => state.storage[kind] > 0 || state.analyzed[kind]);
    const finale =
      state.clues >= G.CLUES.length && !state.ended
        ? [
            make(
              'article',
              'card wide',
              make('h3', '', 'Lõi trạm cũ'),
              make('div', 'slots', ...G.FINALE_SAMPLES.map((k) => this.slot(k, 1))),
              this.button(['Phát cho lõi nghe', art(icon('bolt')), String(G.FINALE_ENERGY)], G.canFinish(state), () => {
                G.finish(state);
                this.hooks.changed();
                this.hooks.sound('good');
                this.open('ending');
              }, 'primary'),
            ),
          ]
        : [];
    return [
      make('p', 'muted', `Mỗi lần phân tích tốn 1 mẫu và ${G.ANALYSIS_ENERGY} điện. Trạm còn ${state.energy} điện.`),
      ...finale,
      known.length
        ? make(
            'div',
            'grid',
            ...known.map((kind) => {
              const done = state.analyzed[kind];
              return make(
                'article',
                'card',
                this.slot(kind),
                done ? make('p', 'tags', ...G.INGREDIENTS[kind].properties.map((p) => make('span', '', G.PROPERTIES[p]))) : make('p', 'muted', 'Chưa rõ'),
                done
                  ? art(icon('check'), 'ready')
                  : this.button(['Phân tích'], state.storage[kind] > 0 && state.energy >= G.ANALYSIS_ENERGY, () =>
                      this.act(() => {
                        const before = RECIPES.filter((r) => G.isKnown(state, r)).length;
                        G.analyze(state, kind);
                        const learned = RECIPES.filter((r) => G.isKnown(state, r)).slice().length - before;
                        this.note = learned ? [`Chép thêm ${learned} công thức vào sổ.`] : [];
                        if (learned) this.hooks.sound('good');
                      }),
                    ),
              );
            }),
          )
        : make('p', 'muted', 'Chưa có mẫu nào. Ra cửa khoang để đi lấy.'),
    ];
  }

  private kitchen(): Node[] {
    return this.pot ? this.stove() : [this.book(true)];
  }

  /** Where the heat marker is now, from 0 to 1. */
  private heat() {
    const { id, since } = this.pot!;
    const phase = ((performance.now() - since) / 1000 / cookPeriod(recipeById(id)!, this.hooks.state().stoveLevel)) % 1;
    return phase < 0.5 ? phase * 2 : 2 - phase * 2;
  }

  private stove(): Node[] {
    const pot = this.pot!;
    const recipe = recipeById(pot.id)!;
    const marker = make('i');
    const bar = make('div', 'heat', make('b'), make('em'), marker);
    const since = pot.since;
    const follow = () => {
      if (this.pot?.since !== since || !marker.isConnected) return;
      marker.style.left = `${this.heat() * 100}%`;
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
    return [
      art(dishArt(recipe), 'hero'),
      make('h3', 'center', recipe.name),
      pips(pot.catches.length, recipe.needs.length - 1, 'pips steps'),
      make('p', 'muted center', 'Bấm khi vạch nằm giữa. Vùng sáng là vừa chín, vùng đậm là hoàn hảo.'),
      bar,
      make('div', 'actions', this.button(['Đảo nồi (Space)'], true, () => this.catchHeat(), 'primary')),
    ];
  }

  private catchHeat() {
    const pot = this.pot!;
    const off = Math.abs(this.heat() - 0.5);
    pot.catches.push(off < 0.07 ? 2 : off < 0.22 ? 1 : 0);
    const steps = recipeById(pot.id)!.needs.length - 1;
    if (pot.catches.length < steps) {
      this.hooks.sound('pickup');
      pot.since = performance.now();
      return this.render();
    }
    // One bad stir spoils the dish; it is only perfect if every stir was.
    const quality = Math.min(...pot.catches) as G.Quality;
    this.pot = null;
    this.hooks.sound(quality === 2 ? 'good' : quality ? 'coin' : 'warn');
    if (!G.cook(this.hooks.state(), pot.id, quality)) return this.render();
    this.hooks.changed();
    this.close();
    this.hooks.cooked();
  }

  private counter(): Node[] {
    const state = this.hooks.state();
    if (state.servedToday >= G.CUSTOMERS_PER_DAY) return [make('p', 'lead', 'Hôm nay hết khách. Đi ngủ để sang ngày mới.')];
    const species = G.customerIndex(state);
    const customer = G.SPECIES[species];
    const order = G.currentOrder(state);
    const face = make('span', 'face');
    face.style.background = hex(customer.color);
    const dish = recipeById(state.dish);
    return [
      make('div', 'head', face, make('h3', '', customer.name), pips(G.hearts(state, species), STORIES[species].length, 'hearts')),
      make('p', 'muted', `“${G.greeting(state)}”`),
      make(
        'article',
        'ticket',
        art(dishArt(order), 'hero'),
        make('h3', '', order.name),
        make('div', 'slots', ...order.needs.map((kind) => this.slot(kind, dish?.id === order.id ? undefined : 1))),
        make(
          'p',
          'facts',
          coins(G.priceToday(state, order)),
          order.id === state.special ? make('em', 'badge-special', 'Món của ngày') : '',
          G.isCritic(state) ? make('em', 'badge-special', 'Nhà phê bình: sao tính gấp bội') : '',
        ),
        ...(G.wantedDrink(state) === null
          ? []
          : [make('p', 'muted', `Kèm ${G.DRINKS[G.wantedDrink(state)!].name}${state.drink === G.wantedDrink(state) ? ' (đã rót)' : ' (rót ở máy đồ uống)'}`)]),
      ),
      make(
        'p',
        'muted',
        !dish ? 'Chưa có món. Vào bếp nấu theo phiếu.' : state.packed ? `Đang cầm hộp: ${dish.name} (${G.QUALITY_NAMES[state.quality]})` : `${dish.name} còn ở bàn đóng gói.`,
      ),
      make(
        'div',
        'actions',
        this.button([dish && state.packed && dish.id !== order.id ? 'Đưa món khác' : 'Giao món'], dish !== undefined && state.packed, () => this.serve(), 'primary'),
        this.button(['Xin khất'], true, () =>
          this.act(() => {
            G.refuse(state);
            this.note = [`${customer.name} gật đầu rồi quay ra tàu.`];
            this.hooks.refused();
          }),
        ),
        ...(dish ? [this.discardButton()] : []),
      ),
    ];
  }

  private serve() {
    const state = this.hooks.state();
    this.act(() => {
      const result = G.serve(state);
      if (!result) return;
      const guest = G.SPECIES[result.species];
      this.note = [
        !result.correct
          ? `Không phải món đã gọi. ${guest.name} ${guest.mishapText} rồi bỏ đi.`
          : `${guest.name} trả ${result.pay} xu${result.tip ? `, boa ${result.tip} xu` : ''}${result.mishap ? `, rồi ${guest.mishapText} vì món cháy` : ''}.`,
      ];
      if (result.drinkTip) this.note.push(`Đồ uống đúng ý, boa thêm ${result.drinkTip} xu.`);
      if (result.critic) this.note.push(result.correct ? 'Nhà phê bình ghi vài dòng khen.' : 'Nhà phê bình lắc đầu, uy tín tụt mạnh.');
      if (state.streak > 1) this.note.push(`Chuỗi đúng món ×${state.streak}.`);
      if (result.story) this.note.push(`Thêm một tim. “${result.story}”`);
      if (result.clue) this.note.push(result.clue);
      this.hooks.served(result);
    });
  }

  private garden(): Node[] {
    const state = this.hooks.state();
    const seeds = G.INGREDIENTS.map((_, kind) => kind).filter((kind) => state.storage[kind] > 0 && !G.INGREDIENTS[kind].rare);
    const cost = G.POT_COSTS[state.potCount - 2];
    return [
      make('p', 'muted', `Trồng 1 mẫu, qua một đêm hái được ${G.HARVEST}. Cây trong vườn không bị hỏng.`),
      make(
        'div',
        'grid pots',
        ...state.pots.map((pot, slot) => {
          if (slot >= state.potCount) {
            const next = slot === state.potCount;
            return make('article', 'card locked-pot', art(icon('lock')), next ? this.button(['Mở chậu', coins(cost)], state.money >= cost, () => this.act(() => G.buyPot(state))) : make('p', 'muted', 'Chưa mở'));
          }
          if (pot) {
            const ready = G.isGrown(state, pot);
            return make(
              'article',
              `card ${ready ? 'done' : ''}`,
              this.slot(pot.kind),
              ready
                ? this.button(['Hái'], true, () =>
                    this.act(() => {
                      G.harvest(state, slot);
                      this.hooks.sound('pickup');
                    }),
                  'primary')
                : make('p', 'muted', 'Đang lớn'),
            );
          }
          return make(
            'article',
            'card',
            make('p', 'muted', 'Chậu trống'),
            make(
              'div',
              'seeds',
              ...(seeds.length
                ? seeds.map((kind) => {
                    const seed = this.button([art(ingredientIcon(kind))], true, () => this.act(() => G.plant(state, slot, kind)), 'seed');
                    seed.title = G.INGREDIENTS[kind].name;
                    seed.setAttribute('aria-label', `Trồng ${G.INGREDIENTS[kind].name}`);
                    return seed;
                  })
                : [make('p', 'muted', 'Kho trống')]),
            ),
          );
        }),
      ),
    ];
  }

  private generator(): Node[] {
    const state = this.hooks.state();
    const meter = (value: number, max: number, name: IconName) => {
      const bar = make('i');
      bar.style.setProperty('--fill', String(value / max));
      return make('div', 'meter', art(icon(name)), bar, make('b', '', `${Math.floor(value)}/${max}`));
    };
    const fuels = G.INGREDIENTS.map((_, kind) => kind).filter((kind) => state.storage[kind] > 0);
    return [
      meter(state.energy, 100, 'bolt'),
      make('p', 'muted', `Mỗi đêm trạm tốn ${G.DAILY_ENERGY} điện. Đốt nguyên liệu để nạp.`),
      fuels.length
        ? make(
            'div',
            'grid',
            ...fuels.map((kind) =>
              make('article', 'card', this.slot(kind), this.button(['Đốt', art(icon('bolt')), `+${G.fuelValue(kind)}`], state.energy < 100, () => this.act(() => G.burn(state, kind)))),
            ),
          )
        : make('p', 'muted', 'Kho trống, không có gì để đốt.'),
      meter(state.fuel, G.maxFuel(state), 'fuel'),
      make(
        'div',
        'actions',
        this.button([`Mua ${G.FUEL_AMOUNT} nhiên liệu`, coins(G.FUEL_PRICE)], state.money >= G.FUEL_PRICE && state.fuel < G.maxFuel(state), () => this.act(() => G.refuel(state))),
      ),
    ];
  }

  private bunk(): Node[] {
    const state = this.hooks.state();
    const { served, perfect, failed, earned, tips } = state.today;
    const line = (name: IconName, label: string, value: string) => make('div', 'tally', art(icon(name)), make('span', '', label), make('b', '', value));
    return [
      make('div', 'head', make('h3', '', `Ngày ${state.day}`), pips(G.stars(state), 5, 'pips rating')),
      make(
        'article',
        'ticket report',
        line('guest', 'Khách đã phục vụ', `${served}/${G.CUSTOMERS_PER_DAY}`),
        line('check', 'Món hoàn hảo', String(perfect)),
        line('close', 'Sai món hoặc về tay không', String(failed)),
        line('coin', 'Thu về', String(earned)),
        line('heart', 'Trong đó tiền boa', String(tips)),
      ),
      make('p', 'muted', `Qua đêm, một phần ba mỗi loại mẫu (làm tròn xuống) sẽ hỏng và trạm tốn ${G.DAILY_ENERGY} điện.`),
      make(
        'div',
        'actions',
        this.button([art(icon('bed')), 'Đi ngủ'], true, () =>
          this.act(() => {
            const spoiled = G.endDay(state);
            this.note = [
              spoiled ? `Sáng ra, ${spoiled} mẫu đã hỏng.` : 'Ngủ ngon, không mẫu nào hỏng.',
              `Món của ngày: ${recipeById(state.special)!.name}, giá gấp rưỡi.`,
              ...(G.isCritic(state) ? ['Hôm nay nhà phê bình ghé quán, là vị khách đầu tiên.'] : []),
            ];
          }),
        'primary'),
      ),
    ];
  }
  private board(): Node[] {
    const state = this.hooks.state();
    if (this.tab === 0) {
      const order = G.dailyOrder(state);
      return [
        make(
          'article',
          'ticket',
          this.slot(order.kind, state.orderDone ? undefined : order.count),
          make('p', 'facts', coins(order.reward)),
          this.button([state.orderDone ? 'Đã giao' : 'Giao hàng'], !state.orderDone && state.storage[order.kind] >= order.count, () => this.act(() => G.deliverOrder(state)), 'primary'),
        ),
        make('p', 'muted', 'Mỗi ngày một đơn mới.'),
        make('article', 'card wide', make('div', 'head', art(icon('star'), 'special'), make('h3', '', `Món của ngày: ${recipeById(state.special)!.name}`)), make('p', 'muted', 'Khách gọi món này trả gấp rưỡi.')),
        make('div', 'head', make('h3', '', 'Uy tín quán'), pips(G.stars(state), 5, 'pips rating')),
        make('p', 'muted', 'Giao đúng món để lên sao. Mỗi sao thêm 2 xu tiền boa.'),
      ];
    }
    if (this.tab === 1) {
      return [
        make('p', 'muted', 'Mỗi món trang trí thêm 1 xu tiền boa.'),
        make(
          'div',
          'grid',
          ...DECOR.map((item) => {
            const owned = state.decor.includes(item.id);
            return make(
              'article',
              `card ${owned ? 'done' : ''}`,
              make('h3', '', item.name),
              this.button(owned ? ['Đã có'] : ['Mua', coins(item.cost)], !owned && state.money >= item.cost, () => this.act(() => G.buyDecor(state, item.id))),
            );
          }),
        ),
      ];
    }
    return G.ACHIEVEMENTS.map((a) => {
      const done = state.achieved.includes(a.id);
      return make('article', `card wide badge ${done ? 'done' : ''}`, art(icon(done ? 'check' : 'star')), make('div', '', make('h3', '', a.name), make('p', 'muted', a.goal)), coins(a.reward));
    });
  }

  private ending(): Node[] {
    const state = this.hooks.state();
    return [
      make('p', 'lead', 'Ba thế giới cùng vang lên trong lõi trạm. Tiếng kêu cứu nhỏ dần rồi tắt.'),
      make('p', '', 'Đêm đó, lần đầu tiên sau rất lâu, cá ở Thủy Lam ngủ, đá ở Phong Nguyên nằm yên, và Dạ Vọng tối đúng nghĩa.'),
      make('p', '', 'Người trông trạm trước để lại một dòng: “Cảm ơn đã nấu nốt phần tôi.”'),
      make('p', 'muted', `Bạn mất ${state.day} ngày và phục vụ ${state.served} khách. Quán vẫn mở nếu bạn muốn chơi tiếp.`),
    ];
  }
}
