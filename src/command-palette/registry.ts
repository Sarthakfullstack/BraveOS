import type { OptionalCapability, PermissionStatus } from '@/src/types/state';
import { buildBrowserAndWorkspaceCommands } from './commands/browserAndWorkspaceCommands';
import { buildNavigationAndThemeCommands } from './commands/navigationAndThemeCommands';
import { buildProductivityAndSettingsCommands } from './commands/productivityAndSettingsCommands';
import { buildSearchCommands } from './commands/searchCommands';
import type { CommandDefinition, CommandRegistryContext } from './types';

export function createCommandRegistry(ctx: CommandRegistryContext): CommandDefinition[] {
  return [
    ...buildNavigationAndThemeCommands(ctx),
    ...buildSearchCommands(ctx),
    ...buildBrowserAndWorkspaceCommands(ctx),
    ...buildProductivityAndSettingsCommands(ctx),
  ];
}

export interface RankedCommand {
  command: CommandDefinition;
  available: boolean;
  needsPermission: OptionalCapability | null;
  unavailableReason?: string;
}

export function filterAndRankCommands(
  commands: CommandDefinition[],
  query: string,
  recentCommandIds: string[],
  capabilityStatuses: Partial<Record<OptionalCapability, PermissionStatus>>,
): RankedCommand[] {
  const cleanQuery = query.trim().toLowerCase();
  const recentRank = new Map(recentCommandIds.map((id, idx) => [id, idx]));

  const evaluated = commands
    .map((command) => {
      const cap = command.requiredCapability;
      const capStatus = cap ? capabilityStatuses[cap] ?? 'denied' : 'granted';

      const isPhasePending = Boolean(command.phaseNote);
      const needsPermission =
        cap && !isPhasePending && capStatus !== 'granted' ? cap : null;

      const available = !isPhasePending && (!cap || capStatus === 'granted');
      const unavailableReason = command.phaseNote
        ? command.phaseNote
        : cap && capStatus === 'unavailable'
          ? `Browser "${cap}" API is unavailable in this environment.`
          : cap && capStatus !== 'granted'
            ? `Requires optional "${cap}" permission — click to grant access.`
            : undefined;

      if (!cleanQuery) {
        const recentBonus = recentRank.has(command.id) ? 100 - recentRank.get(command.id)! : 0;
        return {
          command,
          available,
          needsPermission,
          unavailableReason,
          score: (available ? 200 : needsPermission ? 100 : 0) + recentBonus,
        };
      }

      const titleLower = command.title.toLowerCase();
      const descLower = command.description.toLowerCase();
      const catLower = command.category.toLowerCase();
      const keywordsJoined = command.keywords.join(' ').toLowerCase();

      let score = 0;
      if (titleLower.startsWith(cleanQuery)) {
        score = 120;
      } else if (titleLower.includes(cleanQuery)) {
        score = 90;
      } else if (keywordsJoined.includes(cleanQuery)) {
        score = 70;
      } else if (catLower.includes(cleanQuery)) {
        score = 50;
      } else if (descLower.includes(cleanQuery)) {
        score = 35;
      }

      if (score > 0 && available) {
        score += 10;
      }

      return {
        command,
        available,
        needsPermission,
        unavailableReason,
        score,
      };
    })
    .filter((entry) => (cleanQuery ? entry.score > 0 : true))
    .sort((a, b) => b.score - a.score);

  return evaluated.map(({ command, available, needsPermission, unavailableReason }) => ({
    command,
    available,
    needsPermission,
    unavailableReason,
  }));
}
