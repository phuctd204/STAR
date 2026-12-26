import {
  INGREDIENTS,
  MAX_LEVEL,
  PROPERTIES,
  SPECIES,
  analyze,
  capacity,
  cook,
  customerIndex,
  dishName,
  maxOxygen,
  serve,
  upgrade,
  upgradeCost,
  type Dish,
  type State,
} from './game.ts';

export type PanelKind = 'lab' | 'kitchen' | 'counter';

export interface PanelHooks {
  /** Called after any change to the state. */
  changed(): void;
  served(pay: number): void;
}

type Child = Node | string;

function make<K extends keyof HTMLElementTagNameMap>(tag: K, ...children: Child[]) {
  const node = document.createElement(tag);
  node.append(...children);
  return node;
}

function button(label: string, enabled: boolean, onClick: () => void) {
  const node = make('button', label);
  node.type = 'button';
  node.disabled = !enabled;
  node.addEventListener('click', onClick);
  return node;
}

const traits = (state: State, kind: number) =>
  state.analyzed[kind] ? INGREDIENTS[kind].properties.map((p) => PROPERTIES[p]).join(', ') : 'chưa phân tích';

export class Panel {
  kind: PanelKind | null = null;
  private picked: number[] = [];
  private note = '';

  constructor(
    private root: HTMLElement,
    private state: State,
    private hooks: PanelHooks,
  ) {}

  open(kind: PanelKind) {
    this.kind = kind;
    this.picked = [];
    this.note = '';
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    this.kind = null;
    this.root.classList.add('hidden');
  }

  private act(change: () => void) {
    change();
    this.hooks.changed();
    this.render();
  }

  private render() {
    if (!this.kind) return;
    const titles = { lab: 'Bàn phân tích', kitchen: 'Bếp', counter: 'Quầy phục vụ' };
    const body = { lab: () => this.lab(), kitchen: () => this.kitchen(), counter: () => this.counter() }[this.kind]();
    this.root.replaceChildren(
      make('h2', titles[this.kind]),
      ...body,
      ...(this.note ? [make('p', this.note)] : []),
      button('Đóng (E)', true, () => this.close()),
    );
  }

  private row(text: Child, action: HTMLButtonElement) {
    const node = make('div', make('span', text), action);
    node.className = 'row';
    return node;
  }

  private lab(): Node[] {
    const { state } = this;
    const samples = INGREDIENTS.map((item, kind) =>
      this.row(
        `${item.name} (${state.storage[kind]}): ${traits(state, kind)}`,
        button(state.analyzed[kind] ? 'Đã rõ' : 'Phân tích', !state.analyzed[kind] && state.storage[kind] > 0, () =>
          this.act(() => analyze(state, kind)),
        ),
      ),
    );
    const gear = (label: string, key: 'bagLevel' | 'tankLevel', value: number) =>
      this.row(
        `${label}: ${value}`,
        button(
          state[key] >= MAX_LEVEL ? 'Tối đa' : `Nâng cấp ${upgradeCost(state[key])} xu`,
          state[key] < MAX_LEVEL && state.money >= upgradeCost(state[key]),
          () => this.act(() => upgrade(state, key)),
        ),
      );
    return [
      make('p', 'Phân tích tốn 1 mẫu và cho biết tính chất.'),
      ...samples,
      make('h3', 'Trang bị'),
      gear('Sức chứa túi', 'bagLevel', capacity(state)),
      gear('Dưỡng khí', 'tankLevel', maxOxygen(state)),
    ];
  }

  private kitchen(): Node[] {
    const { state, picked } = this;
    if (state.dish) return [make('p', `Đang có món ${dishName(state.dish)}. Đem ra quầy trước khi nấu món mới.`)];
    const left = (kind: number) => state.storage[kind] - picked.filter((k) => k === kind).length;
    const rows = INGREDIENTS.map((item, kind) =>
      this.row(
        `${item.name} (${left(kind)}): ${traits(state, kind)}`,
        button('Thêm', picked.length < 2 && left(kind) > 0, () => {
          picked.push(kind);
          this.render();
        }),
      ),
    );
    return [
      make('p', 'Chọn 2 nguyên liệu.'),
      ...rows,
      make('p', `Trong nồi: ${picked.map((k) => INGREDIENTS[k].name).join(' + ') || 'chưa có gì'}`),
      button('Đổ ra chọn lại', picked.length > 0, () => {
        this.picked = [];
        this.render();
      }),
      button('Nấu', picked.length === 2, () =>
        this.act(() => {
          cook(state, picked[0], picked[1]);
          this.picked = [];
        }),
      ),
    ];
  }

  private counter(): Node[] {
    const { state } = this;
    const species = customerIndex(state);
    const customer = SPECIES[species];
    const notes = Object.entries(state.recipes).map(([key, pay]) => {
      const [a, b, who] = key.split(/[+@]/).map(Number);
      return make('li', `${dishName([a, b] as Dish)} cho ${SPECIES[who].name}: ${pay ? `${pay} xu` : SPECIES[who].mishap}`);
    });
    return [
      make('h3', customer.name),
      make('p', `“${customer.greeting}”`),
      this.row(
        state.dish ? `Món đang có: ${dishName(state.dish)}` : 'Chưa có món, hãy vào bếp',
        button('Phục vụ', state.dish !== null, () =>
          this.act(() => {
            const pay = serve(state)!;
            this.note = pay
              ? `${customer.name} trả ${pay} xu.`
              : `${customer.name} ăn xong thì ${customer.mishap} và không trả tiền.`;
            this.hooks.served(pay);
          }),
        ),
      ),
      make('h3', 'Sổ công thức'),
      notes.length ? make('ul', ...notes) : make('p', 'Chưa thử món nào.'),
    ];
  }
}
