// Патерн Repository: доступ до колекції елементів без знання про файли.
import type { Item } from './item.ts';

export interface ItemRepository {
  // Усі елементи у порядку зростання ідентифікатора.
  all(): Item[];
  find(id: number): Item | undefined;
  has(id: number): boolean;
  nextId(): number;
  add(item: Item): void;
  remove(id: number): Item | undefined;
  save(): void;
}

// Реалізація в пам'яті: основа для файлового сховища та підробка для тестів.
export class InMemoryItemRepository implements ItemRepository {
  protected readonly items = new Map<number, Item>();

  constructor(items: readonly Item[] = []) {
    items.forEach((item) => this.items.set(item.id, item));
  }

  all(): Item[] {
    return [...this.items.values()].sort((a, b) => a.id - b.id);
  }

  find(id: number): Item | undefined {
    return this.items.get(id);
  }

  has(id: number): boolean {
    return this.items.has(id);
  }

  nextId(): number {
    return this.items.size === 0 ? 1 : Math.max(...this.items.keys()) + 1;
  }

  add(item: Item): void {
    this.items.set(item.id, item);
  }

  remove(id: number): Item | undefined {
    const item = this.items.get(id);
    this.items.delete(id);
    return item;
  }

  save(): void {}
}
