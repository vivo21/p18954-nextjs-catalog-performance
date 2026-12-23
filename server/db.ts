/**
 * 零件目录的数据访问层。
 * 这里不是真数据库：每个公开方法 = 生产环境里“一条 SQL 语句”。
 * 之所以这样建模：判分要的是“访问模式”而不是毫秒数——毫秒数在 CI 上抖动，
 * 而“目录接口对 1000 行发了 2001 条语句”是可复现的硬事实。
 * queryCount() 就是那条计数器，verifier 用它拦 N+1。
 */

export interface CategoryRow {
  category_id: string;
  name: string;
}

export interface ItemRow {
  item_id: number;
  name: string;
  category_id: string;
  price_cents: number;
  stock: number;
}

export interface CatalogViewRow extends ItemRow {
  category_name: string;
  tags: string[];
}

export const SEED = 20261224;
export const ITEM_COUNT = 1000;
export const FIRST_ITEM_ID = 4001;

const CATEGORY_NAMES = [
  "制动系统", "密封件", "传动部件", "电气设备", "悬挂组件", "冷却系统",
  "进排气", "轴承衬套", "车身五金", "油液滤清", "灯具照明", "紧固件",
] as const;

const TAG_SETS: string[][] = [
  ["in-stock", "fast-ship"],
  ["clearance"],
  ["oem"],
  ["oem", "warranty"],
  ["aftermarket"],
  [],
];

function buildSeed(): {
  categories: CategoryRow[];
  items: ItemRow[];
  tagsByItem: Map<number, string[]>;
} {
  const categories: CategoryRow[] = CATEGORY_NAMES.map((name, i) => ({
    category_id: `c${String(i + 1).padStart(2, "0")}`,
    name,
  }));
  const items: ItemRow[] = [];
  const tagsByItem = new Map<number, string[]>();
  for (let i = 1; i <= ITEM_COUNT; i++) {
    let name = `part-${String(i).padStart(4, "0")}`;
    // 关键词按倍数种入，检索计数是确定的：brake=100，gasket=40，两者兼有=20。
    if (i % 10 === 0) name += " brake kit";
    if (i % 25 === 0) name += " gasket set";
    const item: ItemRow = {
      item_id: FIRST_ITEM_ID + i - 1,
      name,
      category_id: `c${String((i % 12) + 1).padStart(2, "0")}`,
      price_cents: ((i * 7919) % 49901) + 100,
      stock: ((i * 104729) % 900) + 1,
    };
    items.push(item);
    tagsByItem.set(item.item_id, TAG_SETS[i % 6]);
  }
  return { categories, items, tagsByItem };
}

class DB {
  private seeded = buildSeed();
  private counter = 0;

  /** 测试夹具：回到“刚启动”的状态并把计数器清零。 */
  reload(): void {
    this.seeded = buildSeed();
    this.counter = 0;
  }

  queryCount(): number {
    return this.counter;
  }

  // —— 逐行访问的原语（它们就是 N+1 里的那个 “+1”）——

  listCategories(): CategoryRow[] {
    this.counter++;
    return [...this.seeded.categories];
  }

  listItems(): ItemRow[] {
    this.counter++;
    return [...this.seeded.items];
  }

  /** 模拟大小写不敏感的 LIKE %needle%（needle 已小写）。 */
  searchItems(needle: string): ItemRow[] {
    this.counter++;
    return this.seeded.items.filter((r) => r.name.includes(needle));
  }

  categoryById(categoryId: string): CategoryRow | undefined {
    this.counter++;
    return this.seeded.categories.find((c) => c.category_id === categoryId);
  }

  itemById(itemId: number): ItemRow | undefined {
    this.counter++;
    return this.seeded.items.find((r) => r.item_id === itemId);
  }

  tagsOf(itemId: number): string[] {
    this.counter++;
    return [...(this.seeded.tagsByItem.get(itemId) ?? [])];
  }

  // —— 批量原语（正确的访问模式应该用这些）——

  categoriesByIds(ids: string[]): Map<string, CategoryRow> {
    this.counter++;
    const want = new Set(ids);
    const m = new Map<string, CategoryRow>();
    for (const c of this.seeded.categories) if (want.has(c.category_id)) m.set(c.category_id, c);
    return m;
  }

  tagsByItemIds(ids: number[]): Map<number, string[]> {
    this.counter++;
    const m = new Map<number, string[]>();
    for (const id of ids) m.set(id, [...(this.seeded.tagsByItem.get(id) ?? [])]);
    return m;
  }

  itemWithCategory(itemId: number): (ItemRow & { category_name: string }) | undefined {
    this.counter++;
    const it = this.seeded.items.find((r) => r.item_id === itemId);
    if (!it) return undefined;
    const cat = this.seeded.categories.find((c) => c.category_id === it.category_id);
    return { ...it, category_name: cat?.name ?? "" };
  }

  /** 预联表视图：第二正确实现（alt）用的“物化视图”，一条语句取全量。 */
  viewCatalog(): CatalogViewRow[] {
    this.counter++;
    const catById = new Map(this.seeded.categories.map((c) => [c.category_id, c.name]));
    return this.seeded.items.map((r) => ({
      ...r,
      category_name: catById.get(r.category_id) ?? "",
      tags: [...(this.seeded.tagsByItem.get(r.item_id) ?? [])],
    }));
  }
}

export const db = new DB();
