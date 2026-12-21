import { useState, useMemo, useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import type { LatestEurope, CountryPrices } from "../models/fuel";
import type { Lang } from "../models/i18n";
import { QUIZ_SECTIONS } from "../config/gameContent";
import { countryLabel } from "../utils/countryLabel";
import { formatDate } from "../utils/localeFormat";
import { litrePrice } from "../utils/money";
import { isEuropeanCountry } from "../utils/regions";
import { GameChoice, GameHeader } from "../components/games/GameChrome";
import "../styles/games.css";
import AdsterraNativeAd from "../components/ads/AdsterraNativeAd";

type FuelKey = "gasoline95_eur" | "diesel_eur";
type GameState = "idle" | "picking" | "revealed";

type Round = {
  a: CountryPrices;
  b: CountryPrices;
  fuel: FuelKey;
  cheaperCountry: string;
};

type Props = {
  lang: Lang;
  data: LatestEurope | null;
  loading: boolean;
};

const FUELS: FuelKey[] = ["gasoline95_eur", "diesel_eur"];

function pickTwo(arr: CountryPrices[]): [CountryPrices, CountryPrices] {
  const copy = [...arr];
  const iA = Math.floor(Math.random() * copy.length);
  const [a] = copy.splice(iA, 1);
  const iB = Math.floor(Math.random() * copy.length);
  return [a, copy[iB]];
}

const COPY = {
  en: {
    title: "Fuel Price Quiz", eyebrow: "Open play / dated data", loading: "Loading fuel data…", connecting: "Loading prices",
    failed: "Could not load fuel data. Please refresh the page.", unavailable: "Prices unavailable",
    subtitle: "Pick the country with the lower national reference price.", dated: (date: string) => `Prices for the week of ${date}`,
    score: "Score", streak: "Streak", accuracy: "Accuracy", best: "Best streak", matchup: "Dated matchup", lower: "Lower €/L wins",
    question: (fuel: string) => <>Which country has the lower <strong>{fuel}</strong> reference price?</>, pick: "pick one",
    correct: "✓ Correct!", wrong: (country: string, price: string) => `✗ Not this time. ${country} is cheaper at ${price}/L`, inRow: (n: number) => `🔥 ${n} in a row!`, next: "Next question →",
    fuels: { gasoline95_eur: "Petrol 95", diesel_eur: "Diesel" },
    rankings: "See the full ranking", daily: "Play the daily challenge", how: "How fuel prices work",
  },
  sq: {
    title: "Kuizi i çmimeve të karburantit", eyebrow: "Lojë e lirë / të dhëna me datë", loading: "Po ngarkohen çmimet…", connecting: "Po ngarkohen çmimet",
    failed: "Çmimet nuk u ngarkuan. Rifresko faqen.", unavailable: "Çmimet nuk disponohen",
    subtitle: "Zgjidh shtetin me çmimin kombëtar më të ulët.", dated: (date: string) => `Çmimet e javës së ${date}`,
    score: "Rezultati", streak: "Radhazi", accuracy: "Saktësia", best: "Rekordi radhazi", matchup: "Përballje me datë", lower: "Fiton çmimi më i ulët",
    question: (fuel: string) => <>Cili shtet e ka më të lirë <strong>{fuel}</strong>?</>, pick: "zgjidh një",
    correct: "✓ Saktë!", wrong: (country: string, price: string) => `✗ Jo këtë herë. Më lirë është në ${country}: ${price}/L`, inRow: (n: number) => `🔥 ${n} radhazi!`, next: "Pyetja tjetër →",
    fuels: { gasoline95_eur: "benzinën 95", diesel_eur: "naftën" },
    rankings: "Shiko renditjen e plotë", daily: "Luaj sfidën ditore", how: "Si formohen çmimet",
  },
};

export default function FuelQuizPage({ lang, data, loading }: Props) {
  const c = COPY[lang];
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [gameState, setGameState] = useState<GameState>("idle");
  const [selected, setSelected] = useState<string | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);

  const eligible = useMemo(() => {
    if (!data) return [];
    // European markets only — see DailyChallengePage for rationale.
    return data.countries.filter(
      (c) =>
        isEuropeanCountry(c.country) &&
        typeof c.gasoline95_eur === "number" &&
        typeof c.diesel_eur === "number"
    );
  }, [data]);

  const newRound = useCallback(() => {
    if (eligible.length < 2) return;
    const fuel = FUELS[Math.floor(Math.random() * FUELS.length)];
    let [a, b] = pickTwo(eligible);
    for (let i = 0; i < 20 && a[fuel] === b[fuel]; i++) [a, b] = pickTwo(eligible);
    const priceA = a[fuel] as number;
    const priceB = b[fuel] as number;
    setRound({ a, b, fuel, cheaperCountry: priceA <= priceB ? a.country : b.country });
    setGameState("picking");
    setSelected(null);
    setLastCorrect(null);
  }, [eligible]);

  // Start the first round once data arrives. Deferred a tick so the state
  // updates don't cascade synchronously inside the effect.
  useEffect(() => {
    if (eligible.length < 2 || gameState !== "idle") return;
    const id = setTimeout(newRound, 0);
    return () => clearTimeout(id);
  }, [eligible, gameState, newRound]);

  const handlePick = (country: string) => {
    if (gameState !== "picking" || !round) return;
    const correct = country === round.cheaperCountry;
    setSelected(country);
    setGameState("revealed");
    setLastCorrect(correct);
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    if (correct) {
      setStreak((s) => {
        const next = s + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
    }
  };

  const accuracy =
    score.total > 0 ? Math.round((score.correct / score.total) * 100) : null;

  const streakMessage =
    lastCorrect && streak >= 3
      ? c.inRow(streak)
      : null;

  if (loading) {
    return (
      <div className="quizPage gameExperience gameExperienceQuiz">
        <GameHeader lang={lang} variant="quiz" eyebrow={c.eyebrow} title={c.title} subtitle={c.loading} status={c.connecting} />
      </div>
    );
  }

  if (!data || eligible.length < 2) {
    return (
      <div className="quizPage gameExperience gameExperienceQuiz">
        <GameHeader lang={lang} variant="quiz" eyebrow={c.eyebrow} title={c.title} subtitle={c.failed} status={c.unavailable} />
      </div>
    );
  }

  return (
    <div className="quizPage gameExperience gameExperienceQuiz">
      <GameHeader lang={lang} variant="quiz" eyebrow={c.eyebrow} title={c.title} subtitle={c.subtitle} status={c.dated(formatDate(data.as_of, lang))} />

      <div className="quizStats">
        <div className="quizStat quizStatScore">
          <span className="quizStatIndex">01</span>
          <span className="quizStatValue">
            {score.correct}/{score.total}
          </span>
          <span className="quizStatLabel">{c.score}</span>
        </div>
        <div className="quizStat quizStatStreak">
          <span className="quizStatIndex">02</span>
          <span className="quizStatValue">
            {streak > 0 ? `🔥 ${streak}` : "—"}
          </span>
          <span className="quizStatLabel">{c.streak}</span>
        </div>
        <div className="quizStat quizStatAccuracy">
          <span className="quizStatIndex">03</span>
          <span className="quizStatValue">
            {accuracy !== null ? `${accuracy}%` : "—"}
          </span>
          <span className="quizStatLabel">{c.accuracy}</span>
        </div>
        <div className="quizStat quizStatBest">
          <span className="quizStatIndex">04</span>
          <span className="quizStatValue">{bestStreak > 0 ? bestStreak : "—"}</span>
          <span className="quizStatLabel">{c.best}</span>
        </div>
      </div>

      {round && (
        <div className="quizGame">
          <div className="quizArenaTopline"><span><i aria-hidden="true" />{c.matchup}</span><span>{c.lower}</span></div>
          <p className="quizQuestion">
            {c.question(c.fuels[round.fuel])}
          </p>

          <div className="quizBattle">
            {([round.a, round.b] as const).map((country, idx) => {
              const price = country[round.fuel] as number;
              const isCheaper = country.country === round.cheaperCountry;
              const isSelected = selected === country.country;
              const isRevealed = gameState === "revealed";

              return (
                <div className="quizBattleEntry" key={country.country}>
                  {idx === 1 && (
                    <div className="quizVs"><strong>VS</strong><span>{c.pick}</span></div>
                  )}
                  <GameChoice country={country.country} price={price} lang={lang} side={idx === 0 ? "a" : "b"} revealed={isRevealed} cheaper={isCheaper} selected={isSelected} onPick={() => handlePick(country.country)} />
                </div>
              );
            })}
          </div>

          {gameState === "revealed" && (
            <div
              className={`quizFeedback ${lastCorrect ? "quizFeedbackCorrect" : "quizFeedbackWrong"}`}
            >
              {streakMessage ??
                (lastCorrect
                  ? c.correct
                  : c.wrong(countryLabel(round.cheaperCountry, lang), litrePrice(round[round.a.country === round.cheaperCountry ? "a" : "b"][round.fuel] as number, lang)))}
            </div>
          )}

          {gameState === "revealed" && (
            <button className="btn btn-primary quizNextBtn" onClick={newRound}>
              {c.next}
            </button>
          )}
        </div>
      )}

      <AdsterraNativeAd location="fuel-quiz-after-game" />
      <article className="contentPage">
        {QUIZ_SECTIONS[lang].map((section) => (
          <section className="contentSection" key={section.title}>
            <h2 className="contentHeading">{section.title}</h2>
            {section.paragraphs.map((text) => <p className="contentBody" key={text}>{text}</p>)}
          </section>
        ))}
        <p className="contentBody">
          <Link to="/rankings" className="inlineLink">{c.rankings}</Link> · <Link to="/daily-challenge" className="inlineLink">{c.daily}</Link> · <Link to="/how-fuel-prices-work" className="inlineLink">{c.how}</Link>
        </p>
      </article>
    </div>
  );
}
