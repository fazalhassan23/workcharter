const escape = (text: string) => text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

/** The people written as "@Their Name" in a piece of text. */
export function mentionedIn(text: string, people: { id: string; name: string }[]): string[] {
  const found: string[] = [];
  let rest = text;
  // longest names first, so that "@Ann Lee" is not also read as "@Ann"
  for (const name of [...new Set(people.map((person) => person.name))].toSorted(
    (a, b) => b.length - a.length,
  )) {
    const mention = new RegExp(
      String.raw`(?<![\p{L}\p{N}])@${escape(name)}(?![\p{L}\p{N}])`,
      'giu',
    );
    if (!mention.test(rest)) continue;
    rest = rest.replaceAll(mention, ' ');
    found.push(...people.filter((person) => person.name === name).map((person) => person.id));
  }
  return found;
}
