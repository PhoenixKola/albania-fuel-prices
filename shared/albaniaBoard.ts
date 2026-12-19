// Council of Ministers decision ending the special hydrocarbon market situation.
export const AL_BOARD_CLOSURE = {
  date: "2026-12-18",
  lastDay: "2026-12-17",
  source: "https://www.kryeministria.al/newsroom/vendime-te-miratuara-ne-mbledhjen-e-keshillit-te-ministrave-date-18-dhjetor-2026/",
} as const;

export function closedAlbaniaNotice(date: string, today: string) {
  return today >= AL_BOARD_CLOSURE.date && date < AL_BOARD_CLOSURE.date;
}
