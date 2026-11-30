// Патерн Specification (різновид Strategy): критерії відбору елементів
// замість шести майже однакових методів _filter* і switch у _filterByAttributes.
import { isTask, type Item } from './item.ts';

export interface Specification<T> {
  isSatisfiedBy(candidate: T): boolean;
}

export abstract class ItemSpecification implements Specification<Item> {
  abstract isSatisfiedBy(item: Item): boolean;

  and(other: Specification<Item>): ItemSpecification {
    return new AndSpecification(this, other);
  }
}

class AndSpecification extends ItemSpecification {
  private readonly left: Specification<Item>;
  private readonly right: Specification<Item>;

  constructor(left: Specification<Item>, right: Specification<Item>) {
    super();
    this.left = left;
    this.right = right;
  }

  isSatisfiedBy(item: Item): boolean {
    return this.left.isSatisfiedBy(item) && this.right.isSatisfiedBy(item);
  }
}

class PredicateSpecification extends ItemSpecification {
  private readonly predicate: (item: Item) => boolean;

  constructor(predicate: (item: Item) => boolean) {
    super();
    this.predicate = predicate;
  }

  isSatisfiedBy(item: Item): boolean {
    return this.predicate(item);
  }
}

export const anyItem: ItemSpecification = new PredicateSpecification(() => true);
export const taskItems: ItemSpecification = new PredicateSpecification((item) => isTask(item));
export const noteItems: ItemSpecification = new PredicateSpecification((item) => !isTask(item));
export const starredItems: ItemSpecification = new PredicateSpecification((item) => item.isStarred);
export const completeTasks: ItemSpecification = new PredicateSpecification((item) => isTask(item) && item.isComplete);
export const tasksInProgress: ItemSpecification = new PredicateSpecification((item) => isTask(item) && item.inProgress);
// «Незавершені» включають і задачі в роботі — як в оригіналі.
export const pendingTasks: ItemSpecification = new PredicateSpecification((item) => isTask(item) && !item.isComplete);

export function descriptionContainsAny(terms: readonly string[]): ItemSpecification {
  const needles = terms.map((term) => term.toLocaleLowerCase());
  return new PredicateSpecification((item) => {
    const haystack = item.description.toLocaleLowerCase();
    return needles.some((needle) => haystack.includes(needle));
  });
}

// Синоніми атрибутів команди tb --list.
const attributeSpecifications: ReadonlyMap<string, ItemSpecification> = new Map([
  ...synonyms(['star', 'starred'], starredItems),
  ...synonyms(['done', 'checked', 'complete'], completeTasks),
  ...synonyms(['progress', 'started', 'begun'], tasksInProgress),
  ...synonyms(['pending', 'unchecked', 'incomplete'], pendingTasks),
  ...synonyms(['todo', 'task', 'tasks'], taskItems),
  ...synonyms(['note', 'notes'], noteItems),
]);

function synonyms(names: readonly string[], specification: ItemSpecification): [string, ItemSpecification][] {
  return names.map((name) => [name, specification]);
}

// Невідомі атрибути ігноруються, як і в оригіналі.
export function specificationForAttributes(attributes: readonly string[]): ItemSpecification {
  return attributes.reduce<ItemSpecification>((combined, attribute) => {
    const specification = attributeSpecifications.get(attribute);
    return specification ? combined.and(specification) : combined;
  }, anyItem);
}
