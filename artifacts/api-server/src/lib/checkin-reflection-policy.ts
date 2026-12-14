export async function saveReflectionWhenAllowed<T>(
  keepAllowed: boolean,
  save: () => Promise<T>,
): Promise<{ saved: boolean; value: T | null }> {
  if (!keepAllowed) return { saved: false, value: null };
  return { saved: true, value: await save() };
}
