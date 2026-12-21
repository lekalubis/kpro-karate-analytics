type Match = {
  scored: number;
  conceded: number;
  result: string;
};

export function calculateAnalytics(matches: Match[]) {
  const totalMatches = matches.length;

  const wins = matches.filter(
    (match) => match.result === "W"
  ).length;

  const losses = matches.filter(
    (match) => match.result === "L"
  ).length;

  const totalScored = matches.reduce(
    (total, match) => total + match.scored,
    0
  );

  const totalConceded = matches.reduce(
    (total, match) => total + match.conceded,
    0
  );

  const winRate =
    totalMatches > 0
      ? (wins / totalMatches) * 100
      : null;

  const pointDifferential =
    totalScored - totalConceded;

  const averageScored =
    totalMatches > 0
      ? totalScored / totalMatches
      : null;

  const averageConceded =
    totalMatches > 0
      ? totalConceded / totalMatches
      : null;

  const pointShare =
    totalScored + totalConceded > 0
      ? (totalScored / (totalScored + totalConceded)) * 100
      : null;

  return {
    totalMatches,
    wins,
    losses,
    winRate,
    totalScored,
    totalConceded,
    pointDifferential,
    averageScored,
    averageConceded,
    pointShare,
  };
}