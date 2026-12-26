import * as G from './game.ts';
import { DECOR, INTRO, STORIES } from './content.ts';
import type { Sound } from './audio.ts';
import { OPTIONS, saveSettings, settings } from './settings.ts';

export type PanelKind = 'title' | 'intro' | 'help' | 'journal' | 'lab' | 'kitchen' | 'counter' | 'generator' | 'bunk' | 'board' | 'ending' | 'settings';

export interface PanelHooks {
  state(): G.State;
  /** Called after any change to the state. */
  changed(): void;
  served(result: G.Served): void;
  newGame(): void;
  hasSave(): boolean;
  sound(name: Sound): void;
}

type Child = Node | string;

function make<K extends keyof HTMLElementTagNameMap>(tag: K, ...children: Child[]) {
  const node = document.createElement(tag);
  node.append(...children);
  return node;
}

const HELP = [
  'Trong trạm: nhấp chuột để nhìn, WASD để đi, E để dùng đồ vật.',
  'Vũ trụ: WASD để lái, E để đáp xuống hoặc cập bến.',
  'Biển: WASD để bơi. Đất liền: A, D đi, W nhảy, F tắt mở đèn.',
  'R phát xung đuổi thú. Q bỏ món vừa nhặt.',
  'J mở sổ. H xem hướng dẫn. O mở cài đặt. M tắt tiếng.',
  'Mũi nhọn vàng trong trạm chỉ chỗ làm việc tiếp theo.',
  'Điện thoại: cần gạt để đi, kéo màn hình để nhìn trong trạm, nút ở góc phải thay cho phím.',
  'Mỗi hành tinh có một trùm giữ nguyên liệu hiếm. Xung chỉ có tác dụng khi nó đuối sức.',
  'Một ngày: đi lấy nguyên liệu, phân tích, nấu, phục vụ tối đa 3 khách rồi đi ngủ.',
];

const TITLES: Record<PanelKind, string> = {
  title: 'STAR',
  intro: 'Trạm bỏ trống',
  help: 'Hướng dẫn',
  journal: 'Sổ trạm',
  lab: 'Bàn phân tích',
  kitchen: 'Bếp',
  counter: 'Quầy phục vụ',
  generator: 'Máy phát',
  bunk: 'Giường nghỉ',
  board: 'Bảng tin',
  ending: 'Đêm yên tĩnh',
  settings: 'Cài đặt',
};

/** Seconds for the heat marker to cross the bar and come back. */
const COOK_PERIOD = 1.8;

export class Panel {
  kind: PanelKind | null = null;
  private picked: number[] = [];
  private note: string[] = [];
  private confirming = false;
  private page = 0;
  /** When the pot went on the fire, or null while choosing ingredients. */
  private cookingSince: number | null = null;

  constructor(
    private root: HTMLElement,
    private hooks: PanelHooks,
  ) {}

  open(kind: PanelKind) {
    this.kind = kind;
    this.picked = [];
    this.note = [];
    this.confirming = false;
    this.page = 0;
    this.cookingSince = null;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    this.kind = null;
    this.cookingSince = null;
    this.root.classList.add('hidden');
  }

  /** Space takes the pot off the fire while cooking. */
  press(code: string) {
    if (code === 'Space' && this.cookingSince !== null) this.takeOff();
  }

  private button(label: string, enabled: boolean, onClick: () => void) {
    const node = make('button', label);
    node.type = 'button';
    node.disabled = !enabled;
    node.addEventListener('click', () => {
      this.hooks.sound('ui');
      onClick();
    });
    return node;
  }

  private row(text: Child, action: HTMLButtonElement) {
    const node = make('div', make('span', text), action);
    node.className = 'row';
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
    const closing = kind === 'title' || kind === 'intro' ? [] : [this.button('Đóng (E)', true, () => this.close())];
    const notes = this.note.map((n) => make('p', n));
    this.root.replaceChildren(make('h2', TITLES[kind]), ...this[kind](), ...notes, ...closing);
  }

  private title(): Node[] {
    const saved = this.hooks.hasSave();
    return [
      make('p', 'Trạm ăn và phòng nghiên cứu ở rìa một hệ sao. Người trông trạm trước đã biến mất.'),
      this.button(saved ? 'Chơi tiếp' : 'Bắt đầu', true, () => (saved ? this.close() : this.open('intro'))),
      ...(saved
        ? [
            this.button(this.confirming ? 'Bấm lần nữa để xóa bản lưu' : 'Chơi mới', true, () => {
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
      ...HELP.map((line) => make('p', line)),
    ];
  }

  private intro(): Node[] {
    const last = this.page === INTRO.length - 1;
    return [
      make('p', INTRO[this.page]),
      this.button(last ? 'Vào trạm' : 'Tiếp', true, () => {
        if (last) return this.close();
        this.page++;
        this.render();
      }),
    ];
  }

  private help(): Node[] {
    return [...HELP.map((line) => make('p', line)), this.settingsButton()];
  }

  private settingsButton() {
    return this.button('Cài đặt', true, () => this.open('settings'));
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
      const node = make('label', label, slider);
      node.className = 'row';
      return node;
    });
  }

  private journal(): Node[] {
    const state = this.hooks.state();
    const recipes = Object.entries(state.recipes).map(([key, pay]) => {
      const [a, b, who] = key.split(/[+@]/).map(Number);
      return make('li', `${G.dishName([a, b])} cho ${G.SPECIES[who].name}: ${pay ? `${pay} xu` : G.SPECIES[who].mishapText}`);
    });
    const planets = G.PLANETS.map((p) =>
      make('li', G.isUnlocked(state, p.id) ? `${p.name}. ${p.rule}` : `${p.name}: mở khi đã phục vụ ${p.unlockAt} khách (đã ${state.served})`),
    );
    const friends = G.SPECIES.map((species, i) => ({ species, i }))
      .filter(({ species }) => species.tier <= G.tier(state))
      .flatMap(({ species, i }) => {
        const hearts = G.hearts(state, i);
        const bar = '♥'.repeat(hearts) + '♡'.repeat(STORIES[i].length - hearts);
        return [make('p', `${species.name} ${bar}`), ...(hearts ? [make('ul', ...STORIES[i].slice(0, hearts).map((s) => make('li', s)))] : [])];
      });
    return [
      this.settingsButton(),
      make('h3', 'Hành tinh'),
      make('ul', ...planets),
      make('h3', `Manh mối ${state.clues}/${G.CLUES.length}`),
      state.clues ? make('ol', ...G.CLUES.slice(0, state.clues).map((c) => make('li', c))) : make('p', 'Khách hài lòng sẽ kể cho bạn.'),
      make('h3', 'Khách quen'),
      ...friends,
      make('h3', 'Công thức đã thử'),
      recipes.length ? make('ul', ...recipes) : make('p', 'Chưa thử món nào.'),
    ];
  }

  private board(): Node[] {
    const state = this.hooks.state();
    const order = G.dailyOrder(state);
    const name = G.INGREDIENTS[order.kind].name;
    const decor = DECOR.map((item) => {
      const owned = state.decor.includes(item.id);
      return this.row(
        item.name,
        this.button(owned ? 'Đã có' : `Mua ${item.cost} xu`, !owned && state.money >= item.cost, () => this.act(() => G.buyDecor(state, item.id))),
      );
    });
    const achievements = G.ACHIEVEMENTS.map((a) => {
      const done = state.achieved.includes(a.id);
      return make('li', `${done ? '✓ ' : ''}${a.name}: ${a.goal} (${a.reward} xu)`);
    });
    return [
      make('h3', 'Đơn giao hôm nay'),
      this.row(
        `${order.count} ${name} (có ${state.storage[order.kind]}), trả ${order.reward} xu`,
        this.button(state.orderDone ? 'Đã giao' : 'Giao hàng', !state.orderDone && state.storage[order.kind] >= order.count, () =>
          this.act(() => G.deliverOrder(state)),
        ),
      ),
      make('h3', 'Trang trí quán'),
      make('p', 'Mỗi món trang trí thêm 1 xu tiền boa cho mỗi bát bán được.'),
      ...decor,
      make('h3', 'Thành tựu'),
      make('ul', ...achievements),
    ];
  }

  private traits(kind: number) {
    return this.hooks.state().analyzed[kind] ? G.INGREDIENTS[kind].properties.map((p) => G.PROPERTIES[p]).join(', ') : 'chưa phân tích';
  }

  /** Ingredients the player holds or already knows about. */
  private known() {
    const state = this.hooks.state();
    return G.INGREDIENTS.map((_, kind) => kind).filter((kind) => state.storage[kind] > 0 || state.analyzed[kind]);
  }

  private lab(): Node[] {
    const state = this.hooks.state();
    const samples = this.known().map((kind) =>
      this.row(
        `${G.INGREDIENTS[kind].name} (${state.storage[kind]}): ${this.traits(kind)}`,
        this.button(state.analyzed[kind] ? 'Đã rõ' : 'Phân tích', !state.analyzed[kind] && state.storage[kind] > 0 && state.energy >= G.ANALYSIS_ENERGY, () =>
          this.act(() => G.analyze(state, kind)),
        ),
      ),
    );
    const gear = (Object.keys(G.GEAR) as G.Gear[]).map((key) =>
      this.row(
        `${G.GEAR[key].label}: ${G.GEAR[key].value(state)} ${G.GEAR[key].unit}`,
        this.button(
          state[key] >= G.MAX_LEVEL ? 'Tối đa' : `Nâng cấp ${G.upgradeCost(state[key])} xu`,
          state[key] < G.MAX_LEVEL && state.money >= G.upgradeCost(state[key]),
          () => this.act(() => G.upgrade(state, key)),
        ),
      ),
    );
    const finale =
      state.clues >= G.CLUES.length && !state.ended
        ? [
            make('h3', 'Lõi trạm cũ'),
            this.row(
              `Cần ${G.FINALE_SAMPLES.map((k) => G.INGREDIENTS[k].name).join(', ')} và ${G.FINALE_ENERGY} điện`,
              this.button('Phát cho lõi nghe', G.canFinish(state), () => {
                G.finish(state);
                this.hooks.changed();
                this.hooks.sound('good');
                this.open('ending');
              }),
            ),
          ]
        : [];
    return [
      make('p', `Phân tích tốn 1 mẫu và ${G.ANALYSIS_ENERGY} điện (còn ${state.energy}).`),
      ...(samples.length ? samples : [make('p', 'Chưa có mẫu nào. Ra cửa khoang để đi lấy.')]),
      ...finale,
      make('h3', 'Trang bị'),
      ...gear,
    ];
  }

  private kitchen(): Node[] {
    const state = this.hooks.state();
    const { picked } = this;
    if (state.dish) return [make('p', `Đang có món ${G.dishName(state.dish)} (${G.QUALITY_NAMES[state.quality]}). Đem ra quầy trước khi nấu món mới.`)];
    if (this.cookingSince !== null) return this.stove();
    const left = (kind: number) => state.storage[kind] - picked.filter((k) => k === kind).length;
    const rows = this.known()
      .filter((kind) => state.storage[kind] > 0)
      .map((kind) =>
        this.row(
          `${G.INGREDIENTS[kind].name} (${left(kind)}): ${this.traits(kind)}`,
          this.button('Thêm', picked.length < 2 && left(kind) > 0, () => {
            picked.push(kind);
            this.render();
          }),
        ),
      );
    return [
      make('p', 'Chọn 2 nguyên liệu.'),
      ...(rows.length ? rows : [make('p', 'Kho đang trống.')]),
      make('p', `Trong nồi: ${picked.map((k) => G.INGREDIENTS[k].name).join(' + ') || 'chưa có gì'}`),
      this.button('Đổ ra chọn lại', picked.length > 0, () => {
        this.picked = [];
        this.render();
      }),
      this.button('Bắc lên bếp', picked.length === 2, () => {
        this.cookingSince = performance.now();
        this.render();
      }),
    ];
  }

  /** Where the heat marker is now, from 0 to 1. */
  private heat() {
    const phase = ((performance.now() - this.cookingSince!) / 1000 / COOK_PERIOD) % 1;
    return phase < 0.5 ? phase * 2 : 2 - phase * 2;
  }

  private stove(): Node[] {
    const bar = make('div');
    bar.className = 'heat';
    const marker = make('i');
    bar.append(make('b'), make('em'), marker);
    const started = this.cookingSince;
    const follow = () => {
      if (this.cookingSince !== started || !marker.isConnected) return;
      marker.style.left = `${this.heat() * 100}%`;
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
    return [
      make('p', 'Nhấc nồi khi vạch nằm giữa. Vùng sáng là vừa chín, vùng đậm là hoàn hảo.'),
      bar,
      this.button('Nhấc nồi (Space)', true, () => this.takeOff()),
    ];
  }

  private takeOff() {
    const off = Math.abs(this.heat() - 0.5);
    const quality: G.Quality = off < 0.07 ? 2 : off < 0.22 ? 1 : 0;
    const [a, b] = this.picked;
    this.cookingSince = null;
    this.picked = [];
    this.hooks.sound(quality === 2 ? 'good' : quality ? 'coin' : 'warn');
    this.act(() => G.cook(this.hooks.state(), a, b, quality));
  }

  private counter(): Node[] {
    const state = this.hooks.state();
    if (state.servedToday >= G.CUSTOMERS_PER_DAY) return [make('p', 'Hôm nay hết khách. Đi ngủ để sang ngày mới.')];
    const species = G.customerIndex(state);
    const customer = G.SPECIES[species];
    const hearts = G.hearts(state, species);
    return [
      make('p', `Khách ${state.servedToday + 1}/${G.CUSTOMERS_PER_DAY} hôm nay`),
      make('h3', `${customer.name} ${'♥'.repeat(hearts)}${'♡'.repeat(STORIES[species].length - hearts)}`),
      make('p', `“${G.greeting(state)}”`),
      this.row(
        state.dish ? `Món đang có: ${G.dishName(state.dish)} (${G.QUALITY_NAMES[state.quality]})` : 'Chưa có món, hãy vào bếp',
        this.button('Phục vụ', state.dish !== null, () =>
          this.act(() => {
            const result = G.serve(state)!;
            const guest = G.SPECIES[result.species];
            this.note = [
              result.pay
                ? `${guest.name} trả ${result.pay} xu${result.tip ? `, boa thêm ${result.tip} xu` : ''}.`
                : `${guest.name} ăn xong thì ${guest.mishapText} và không trả tiền.`,
            ];
            if (result.story) this.note.push(`Thêm một tim. “${result.story}”`);
            if (result.clue) this.note.push(`Họ kể thêm: ${result.clue}`);
            this.hooks.served(result);
          }),
        ),
      ),
    ];
  }

  private generator(): Node[] {
    const state = this.hooks.state();
    const fuels = this.known()
      .filter((kind) => state.storage[kind] > 0)
      .map((kind) =>
        this.row(
          `${G.INGREDIENTS[kind].name} (${state.storage[kind]}): +${G.fuelValue(kind)} điện`,
          this.button('Đốt', state.energy < 100, () => this.act(() => G.burn(state, kind))),
        ),
      );
    return [
      make('p', `Điện trạm: ${state.energy}/100. Mỗi ngày tốn ${G.DAILY_ENERGY}.`),
      ...(fuels.length ? fuels : [make('p', 'Kho trống, không có gì để đốt.')]),
      make('h3', 'Nhiên liệu tàu'),
      this.row(
        `${Math.floor(state.fuel)}/${G.maxFuel(state)}`,
        this.button(`Mua ${G.FUEL_AMOUNT} với ${G.FUEL_PRICE} xu`, state.money >= G.FUEL_PRICE && state.fuel < G.maxFuel(state), () =>
          this.act(() => G.refuel(state)),
        ),
      ),
    ];
  }

  private bunk(): Node[] {
    const state = this.hooks.state();
    return [
      make('p', `Ngày ${state.day}. Ngủ để sang ngày mới, khách lại đến.`),
      make('p', `Qua đêm, một phần ba mỗi loại mẫu (làm tròn xuống) sẽ hỏng và trạm tốn ${G.DAILY_ENERGY} điện.`),
      this.button('Đi ngủ', true, () =>
        this.act(() => {
          const spoiled = G.endDay(state);
          this.note = [spoiled ? `Sáng ra, ${spoiled} mẫu đã hỏng.` : 'Ngủ ngon, không mẫu nào hỏng.'];
        }),
      ),
    ];
  }

  private ending(): Node[] {
    const state = this.hooks.state();
    return [
      make('p', 'Ba thế giới cùng vang lên trong lõi trạm. Tiếng kêu cứu nhỏ dần rồi tắt.'),
      make('p', 'Đêm đó, lần đầu tiên sau rất lâu, cá ở Thủy Lam ngủ, đá ở Phong Nguyên nằm yên, và Dạ Vọng tối đúng nghĩa.'),
      make('p', 'Người trông trạm trước để lại một dòng: “Cảm ơn đã nấu nốt phần tôi.”'),
      make('p', `Bạn mất ${state.day} ngày và phục vụ ${state.served} khách. Quán vẫn mở nếu bạn muốn chơi tiếp.`),
    ];
  }
}
