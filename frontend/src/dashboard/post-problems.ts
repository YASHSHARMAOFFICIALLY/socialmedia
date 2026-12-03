// Turns the backend's validation report into plain sentences for the composer. The backend's own messages
// stay technical on purpose (agents and the CLI read them); people see these instead.

export type Issue = { code: string; severity: string; message: string };

export type Report = {
  issues: Issue[];
  variants: { accountName: string; network: string; issues: Issue[]; publishBlockers: string[] }[];
};

/** "Text is 1,349 characters; ... allow 280" -> [1349, 280]. Every length message puts the count first, the limit second. */
function numbers(message: string): number[] {
  const found = message.match(/\d[\d,]*/g) ?? [];
  return found.map((n) => Number(n.replace(/,/g, "")));
}

function issueText(issue: Issue, network: string): string {
  const [count, limit] = numbers(issue.message);
  const known = count !== undefined && limit !== undefined;
  switch (issue.code) {
    case "TEXT_TOO_LONG":
    case "TEXT_LONG":
      if (issue.message.startsWith("Thread")) {
        return known ? `One part of the ${network} thread is too long: ${count} characters, the limit is ${limit}.` : issue.message;
      }
      return known
        ? `Too long for ${network}: ${count} characters, the limit is ${limit}. Shorten it, or untick ${network}.`
        : `Too long for ${network}. Shorten it, or untick ${network}.`;
    case "TOO_MANY_HASHTAGS":
      return known ? `${network} allows ${limit} hashtags; this post has ${count}.` : issue.message;
    case "TOO_MANY_MENTIONS":
      return known ? `${network} allows ${limit} @-mentions; this post has ${count}.` : issue.message;
    case "EMPTY":
      return `${network} needs some text.`;
    default:
      // Drop developer hints such as "Set metadata.longPost=true ..." from anything not mapped above.
      return issue.message
        .split(/(?<=\.)\s+/)
        .filter((sentence) => !/metadata\.|official docs/.test(sentence))
        .join(" ");
  }
}

function blockerText(blocker: string, network: string): string {
  if (blocker.startsWith("Platform integration is not configured")) {
    return `PostRally can't post to ${network} yet. Untick it to post everywhere else.`;
  }
  const kind = blocker.match(/^(Text|Image|Video) publishing is not enabled/)?.[1];
  if (kind) {
    return `PostRally can't post ${kind.toLowerCase()} to ${network} yet. Untick it to post everywhere else.`;
  }
  return blocker;
}

/** One line per problem, errors only (warnings don't block publishing). */
export function postProblems(report: Report): string[] {
  const errors = (issues: Issue[]) => issues.filter((i) => i.severity === "error");
  const forPost = errors(report.issues).map((i) => issueText(i, "This post"));
  const perAccount = report.variants.flatMap((v) => {
    const own = errors(v.issues).map((i) => issueText(i, v.network));
    // "Content has validation errors" only repeats the issues above.
    const blockers = v.publishBlockers.filter((b) => !b.startsWith("Content has validation errors"));
    const lines = [...own, ...blockers.map((b) => blockerText(b, v.network))];
    return lines.map((line) => `${v.accountName}: ${line}`);
  });
  return [...forPost, ...perAccount];
}
