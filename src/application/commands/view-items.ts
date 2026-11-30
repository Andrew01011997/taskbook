// Команди перегляду: дошки, хронологія, архів, пошук, вибірка за атрибутами.
import { boardsOf, groupByBoard, groupByDate } from '../../domain/grouping.ts';
import { descriptionContainsAny, specificationForAttributes } from '../../domain/specification.ts';
import { statisticsOf } from '../../domain/statistics.ts';
import type { Command, CommandContext, OptionDescriptor } from '../command.ts';
import { boardName } from '../input.ts';

export class BoardViewCommand implements Command {
  readonly key = null;
  readonly option: OptionDescriptor = { flag: 'none', description: 'Display board view', examples: [''] };

  execute(_input: readonly string[], { items, output }: CommandContext): void {
    const all = items.all();
    output.showBoards(groupByBoard(all, boardsOf(all)));
    output.showStatistics(statisticsOf(all));
  }
}

export class TimelineCommand implements Command {
  readonly key = 'timeline';
  readonly option: OptionDescriptor = { flag: 'timeline', alias: 'i', description: 'Display timeline view', examples: ['--timeline'] };

  execute(_input: readonly string[], { items, output }: CommandContext): void {
    const all = items.all();
    output.showTimeline(groupByDate(all));
    output.showStatistics(statisticsOf(all));
  }
}

export class ArchiveViewCommand implements Command {
  readonly key = 'archive';
  readonly option: OptionDescriptor = { flag: 'archive', alias: 'a', description: 'Display archived items', examples: ['--archive'] };

  execute(_input: readonly string[], { archive, output }: CommandContext): void {
    output.showTimeline(groupByDate(archive.all()));
  }
}

export class FindCommand implements Command {
  readonly key = 'find';
  readonly option: OptionDescriptor = { flag: 'find', alias: 'f', description: 'Search for items', examples: ['--find documentation'] };

  execute(input: readonly string[], { items, output }: CommandContext): void {
    const all = items.all();
    const matches = all.filter((item) => descriptionContainsAny(input).isSatisfiedBy(item));
    output.showBoards(groupByBoard(matches, boardsOf(all)));
  }
}

export class ListCommand implements Command {
  readonly key = 'list';
  readonly option: OptionDescriptor = {
    flag: 'list',
    alias: 'l',
    description: 'List items by attributes',
    examples: ['--list pending coding'],
  };

  execute(input: readonly string[], { items, output }: CommandContext): void {
    const all = items.all();
    const storedBoards = boardsOf(all);
    const boards = new Set<string>();
    const attributes = new Set<string>();

    for (const term of input) {
      if (storedBoards.includes(`@${term}`)) {
        boards.add(`@${term}`);
      } else if (term === 'myboard') {
        boards.add(boardName(term));
      } else {
        attributes.add(term);
      }
    }

    const specification = specificationForAttributes([...attributes]);
    const selected = all.filter((item) => specification.isSatisfiedBy(item));
    output.showBoards(groupByBoard(selected, boards.size > 0 ? [...boards] : storedBoards));
    output.showStatistics(statisticsOf(all));
  }
}
