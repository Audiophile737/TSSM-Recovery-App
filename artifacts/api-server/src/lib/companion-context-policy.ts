export type ContextPermission = {
  categoryId: string;
  keepAllowed: boolean;
  companionAllowed: boolean;
};

export type ContextCategory = {
  id: string;
  name: string;
  summarize: (
    userId: string,
    allowedCategoryIds: ReadonlySet<string>,
  ) => Promise<string | null>;
};

export async function buildContextFromPermissions(
  userId: string,
  permissions: readonly ContextPermission[],
  categories: readonly ContextCategory[],
): Promise<{ usedCategories: string[]; text: string }> {
  const allowedCategoryIds = new Set(
    permissions
      .filter((permission) => permission.keepAllowed && permission.companionAllowed)
      .map((permission) => permission.categoryId),
  );
  const usedCategories: string[] = [];
  const summaries: string[] = [];

  for (const category of categories) {
    if (!allowedCategoryIds.has(category.id)) continue;
    const summary = (await category.summarize(userId, allowedCategoryIds))?.trim();
    if (!summary) continue;
    usedCategories.push(category.id);
    summaries.push(`${category.name}: ${summary}`);
  }

  return { usedCategories, text: summaries.join("\n") };
}
