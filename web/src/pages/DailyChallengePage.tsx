import { useState, useMemo, useEffect, useCallback } from "react";
import type { LatestEurope, CountryPrices } from "../models/fuel";
import { Link } from "react-router-dom";
import type { Lang } from "../models/i18n";
import { DAILY_SECTIONS } from "../config/gameContent";
import { countryLabel } from "../utils/countryLabel";
import { formatDate } from "../utils/localeFormat";
import { litrePrice } from "../utils/money";
import { isEuropeanCountry } from "../utils/regions";
import { GameChoice, GameCountryFlag, GameHeader } from "../components/games/GameChrome";
import "../styles/games.css";
import AdsterraNativeAd from "../components/ads/AdsterraNativeAd";

type FuelKey = "gasoline95_eur" | "diesel_eur";

const FUELS: FuelKey[] = ["gasoline95_eur", "diesel_eur"];

const STORAGE_KEY = "fuel-daily-v1";
const QUESTIONS_PER_DAY = 5;

const COPY = {
  en: {
    title: "Daily Challenge", eyebrow: "Daily run / five rounds", eyebrowDone: "Daily run / complete", loading: "Loading dated fuel data…", preparing: "Preparing today’s matchups",
    failed: "Could not load fuel data. Please refresh the page.", unavailable: "Prices unavailable", dated: (date: string) => `Prices for the week of ${date}`,
    done: "Today’s run is finished. Come back tomorrow for five new matchups.", intro: "Five price matchups. The same questions for everyone each day.",
    complete: "Run complete", perfect: "Perfect score", strong: "Strong score", weak: "Tomorrow is another run", dayStreak: (n: number) => `🔥 ${n}-day streak!`,
    copied: "✓ Copied to clipboard!", share: "Share result", nextIn: "Next challenge in", answers: "Today's answers", cheaper: "cheaper", progress: "Daily challenge progress",
    run: "Today’s run", round: (n: number) => `Round ${n} / ${QUESTIONS_PER_DAY}`, matchup: "Today’s matchup", lower: "Lower €/L wins", pick: "pick one",
    question: (n: number, fuel: string) => <>Question {n} of {QUESTIONS_PER_DAY}: which country has cheaper <strong>{fuel}</strong>?</>,
    correct: "✓ Correct!", wrong: (country: string, price: string) => `✗ Not this time. ${country} is cheaper at ${price}/L`, results: "See results →", next: "Next question →",
    shareTitle: "Fuel Daily Challenge",
    fuels: { gasoline95_eur: "Petrol 95", diesel_eur: "Diesel" },
    links: [["/rankings", "See the full ranking"], ["/market-report", "Weekly market report"], ["/insights/cross-border-fill-up-math", "Is it worth crossing the border to fill up?"], ["/methodology", "How we collect prices"]],
  },
  sq: {
    title: "Sfida ditore", eyebrow: "Loja e ditës / pesë pyetje", eyebrowDone: "Loja e ditës / përfundoi", loading: "Po ngarkohen çmimet…", preparing: "Po përgatiten pyetjet e sotme",
    failed: "Çmimet nuk u ngarkuan. Rifresko faqen.", unavailable: "Çmimet nuk disponohen", dated: (date: string) => `Çmimet e javës së ${date}`,
    done: "Loja e sotme përfundoi. Kthehu nesër për pesë pyetje të reja.", intro: "Pesë përballje çmimesh. Të njëjtat pyetje për të gjithë çdo ditë.",
    complete: "Loja përfundoi", perfect: "Rezultat i përsosur", strong: "Rezultat i mirë", weak: "Nesër ka një tjetër mundësi", dayStreak: (n: number) => `🔥 ${n} ditë radhazi!`,
    copied: "✓ U kopjua!", share: "Ndaj rezultatin", nextIn: "Sfida tjetër pas", answers: "Përgjigjet e sotme", cheaper: "më lirë", progress: "Ecuria e sfidës ditore",
    run: "Loja e sotme", round: (n: number) => `Pyetja ${n} / ${QUESTIONS_PER_DAY}`, matchup: "Përballja e sotme", lower: "Fiton çmimi më i ulët", pick: "zgjidh një",
    question: (n: number, fuel: string) => <>Pyetja {n} nga {QUESTIONS_PER_DAY}: cili shtet e ka më të lirë <strong>{fuel}</strong>?</>,
    correct: "✓ Saktë!", wrong: (country: string, price: string) => `✗ Jo këtë herë. Më lirë është në ${country}: ${price}/L`, results: "Shiko rezultatin →", next: "Pyetja tjetër →",
    shareTitle: "Sfida ditore e karburantit",
    fuels: { gasoline95_eur: "benzinën 95", diesel_eur: "naftën" },
    links: [["/rankings", "Shiko renditjen e plotë"], ["/market-report", "Raporti javor i tregut"], ["/insights/cross-border-fill-up-math", "A ia vlen të kalosh kufirin për karburant?"], ["/methodology", "Si i mbledhim çmimet"]],
  },
};

type DailyResult = {
  dayKey: number;
  answers: boolean[];
  streak: number;
};

type Question = {
  aIdx: number;
  bIdx: number;
  fuelIdx: number;
};

// Mulberry32 seeded RNG — deterministic per dayKey
function mulberry32(seed: number) {
  let s = seed | 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getDayKey(): number {
  return Math.floor(Date.now() / 86400000);
}

function generateQuestions(dayKey: number, countryCount: number): Question[] {
  const rng = mulberry32(dayKey * 9301 + 49297);
  const questions: Question[] = [];
  for (let i = 0; i < QUESTIONS_PER_DAY; i++) {
    const aIdx = Math.floor(rng() * countryCount);
    let bIdx = Math.floor(rng() * (countryCount - 1));
    if (bIdx >= aIdx) bIdx++;
    const fuelIdx = Math.floor(rng() * FUELS.length);
    questions.push({ aIdx, bIdx, fuelIdx });
  }
  return questions;
}

function getSecondsUntilNextDay(): number {
  return Math.ceil((86400000 - (Date.now() % 86400000)) / 1000);
}

function formatCountdown(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function loadResult(): DailyResult | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DailyResult;
  } catch {
    return null;
  }
}

function saveResult(result: DailyResult) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
  } catch {
    // storage unavailable — result just won't persist
  }
}

type Props = {
  lang: Lang;
  data: LatestEurope | null;
  loading: boolean;
};

function DailyChallengeGame({ lang, data, loading }: Props) {
  const c = COPY[lang];
  const dayKey = useMemo(() => getDayKey(), []);

  const [savedResult, setSavedResult] = useState<DailyResult | null>(() => loadResult());
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [countdown, setCountdown] = useState(() => getSecondsUntilNextDay());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setCountdown(getSecondsUntilNextDay()), 1000);
    return () => clearInterval(id);
  }, []);

  const eligible = useMemo(() => {
    if (!data) return [];
    // European markets only: this is a Europe-focused site, and pairings like
    // "South Korea vs San Marino" made the game look untargeted.
    return data.countries
      .filter(
        (c) =>
          isEuropeanCountry(c.country) &&
          typeof c.gasoline95_eur === "number" &&
          typeof c.diesel_eur === "number"
      )
      .map((c) => c.country)
      .sort();
  }, [data]);

  const questions = useMemo(
    () => (eligible.length >= 2 ? generateQuestions(dayKey, eligible.length) : []),
    [dayKey, eligible.length]
  );

  const countryMap = useMemo(() => {
    if (!data) return new Map<string, CountryPrices>();
    return new Map(data.countries.map((c) => [c.country, c]));
  }, [data]);

  const isAlreadyCompleted = savedResult?.dayKey === dayKey;

  const displayAnswers = isAlreadyCompleted
    ? savedResult.answers
    : showResults
    ? answers
    : null;

  const correctCount = displayAnswers ? displayAnswers.filter(Boolean).length : 0;
  const emojiGrid = displayAnswers
    ? displayAnswers.map((a) => (a ? "✅" : "❌")).join("")
    : "";

  const displayStreak = isAlreadyCompleted
    ? savedResult.streak
    : showResults
    ? (savedResult?.streak ?? 1)
    : 0;

  const shareText = `⛽ ${c.shareTitle} · ${formatDate(new Date(dayKey * 86400000).toISOString().slice(0, 10), lang)}\n${emojiGrid} ${correctCount}/${QUESTIONS_PER_DAY}\nkarburantisot.com/daily-challenge`;

  const handleShare = useCallback(() => {
    navigator.clipboard.writeText(shareText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  }, [shareText]);

  const handlePick = (country: string) => {
    if (revealed || questions.length === 0) return;
    const q = questions[currentQ];
    const fuel = FUELS[q.fuelIdx];
    const cA = countryMap.get(eligible[q.aIdx]);
    const cB = countryMap.get(eligible[q.bIdx]);
    if (!cA || !cB) return;
    const priceA = cA[fuel] as number;
    const priceB = cB[fuel] as number;
    const cheaperCountry = priceA <= priceB ? cA.country : cB.country;
    const correct = priceA === priceB || country === cheaperCountry;

    setPicked(country);
    setRevealed(true);

    const newAnswers = [...answers, correct];
    setAnswers(newAnswers);

    if (newAnswers.length === QUESTIONS_PER_DAY) {
      const prev = loadResult();
      const streak = prev?.dayKey === dayKey - 1 ? prev.streak + 1 : 1;
      const result: DailyResult = { dayKey, answers: newAnswers, streak };
      saveResult(result);
      setSavedResult(result);
    }
  };

  const handleNext = () => {
    setPicked(null);
    setRevealed(false);
    setCurrentQ((q) => q + 1);
  };

  if (loading) {
    return (
      <div className="quizPage gameExperience gameExperienceDaily">
        <GameHeader lang={lang} variant="daily" eyebrow={c.eyebrow} title={c.title} subtitle={c.loading} status={c.preparing} />
      </div>
    );
  }

  if (!data || eligible.length < 2) {
    return (
      <div className="quizPage gameExperience gameExperienceDaily">
        <GameHeader lang={lang} variant="daily" eyebrow={c.eyebrow} title={c.title} subtitle={c.failed} status={c.unavailable} />
      </div>
    );
  }

  // Results screen
  if (isAlreadyCompleted || showResults) {
    return (
      <div className="quizPage gameExperience gameExperienceDaily gameExperienceComplete">
        <GameHeader lang={lang} variant="daily" eyebrow={c.eyebrowDone} title={c.title} subtitle={c.done} status={c.dated(formatDate(data.as_of, lang))} />

        <div className="dailyResults">
          <span className="dailyResultsEyebrow">{c.complete}</span>
          <div className="dailyResultOrb"><strong>{correctCount}</strong><span>/ {QUESTIONS_PER_DAY}</span></div>
          <div className="dailyResultEmoji">{emojiGrid}</div>
          <div className="dailyScore">{correctCount === QUESTIONS_PER_DAY ? c.perfect : correctCount >= 3 ? c.strong : c.weak}</div>
          {displayStreak > 1 && (
            <div className="dailyStreak">{c.dayStreak(displayStreak)}</div>
          )}
          <button className="btn btn-primary dailyShareBtn" onClick={handleShare}>
            {copied ? c.copied : c.share}
          </button>
          <div className="dailyCountdownWrap">
            <span className="dailyCountdownLabel">{c.nextIn}</span>
            <span className="dailyCountdown">{formatCountdown(countdown)}</span>
          </div>
        </div>

        {questions.length > 0 && displayAnswers && (
          <div className="dailyReview">
            <h2 className="dailyReviewTitle">{c.answers}</h2>
            {displayAnswers.map((correct, i) => {
              const q = questions[i];
              if (!q) return null;
              const fuel = FUELS[q.fuelIdx];
              const cA = countryMap.get(eligible[q.aIdx]);
              const cB = countryMap.get(eligible[q.bIdx]);
              if (!cA || !cB) return null;
              const priceA = cA[fuel] as number;
              const priceB = cB[fuel] as number;
              const cheaperCountry = priceA <= priceB ? cA.country : cB.country;
              return (
                <div key={i} className={`dailyReviewRow ${correct ? "dailyReviewCorrect" : "dailyReviewWrong"}`}>
                  <span className="dailyReviewMark">{correct ? "✅" : "❌"}</span>
                  <span className="dailyReviewText">
                    <strong>{c.fuels[fuel]}:</strong>{" "}
                    <GameCountryFlag name={cA.country} /> {countryLabel(cA.country, lang)} ({litrePrice(priceA, lang)}) vs{" "}
                    <GameCountryFlag name={cB.country} /> {countryLabel(cB.country, lang)} ({litrePrice(priceB, lang)}), {c.cheaper}:{" "}
                    <strong>{countryLabel(cheaperCountry, lang)}</strong>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Active challenge
  const q = questions[currentQ];
  const fuel = FUELS[q.fuelIdx];
  const cA = countryMap.get(eligible[q.aIdx]);
  const cB = countryMap.get(eligible[q.bIdx]);

  if (!cA || !cB) return null;

  const priceA = cA[fuel] as number;
  const priceB = cB[fuel] as number;
  const cheaperCountry = priceA <= priceB ? cA.country : cB.country;
  const isLastQ = currentQ + 1 === QUESTIONS_PER_DAY;

  return (
    <div className="quizPage gameExperience gameExperienceDaily">
      <GameHeader lang={lang} variant="daily" eyebrow={c.eyebrow} title={c.title} subtitle={c.intro} status={c.dated(formatDate(data.as_of, lang))} />

      <div className="dailyProgress" role="progressbar" aria-label={c.progress} aria-valuemin={0} aria-valuemax={QUESTIONS_PER_DAY} aria-valuenow={answers.length}>
        <div className="dailyProgressLabel"><span>{c.run}</span><strong>{c.round(currentQ + 1)}</strong></div>
        <div className="dailyProgressTrack">
          {Array.from({ length: QUESTIONS_PER_DAY }).map((_, i) => {
            let cls = "dailyDot";
            if (i < answers.length) {
              cls += answers[i] ? " dailyDotCorrect" : " dailyDotWrong";
            } else if (i === currentQ) {
              cls += " dailyDotCurrent";
            }
            return <span key={i} className={cls}><i>{i + 1}</i></span>;
          })}
        </div>
      </div>

      <div className="quizGame">
        <div className="quizArenaTopline"><span><i aria-hidden="true" />{c.matchup}</span><span>{c.lower}</span></div>
        <p className="quizQuestion">
          {c.question(currentQ + 1, c.fuels[fuel])}
        </p>

        <div className="quizBattle">
          <GameChoice country={cA.country} price={priceA} lang={lang} side="a" revealed={revealed} cheaper={cA.country === cheaperCountry} selected={picked === cA.country} onPick={() => handlePick(cA.country)} />

          <div className="quizVs"><strong>VS</strong><span>{c.pick}</span></div>

          <GameChoice country={cB.country} price={priceB} lang={lang} side="b" revealed={revealed} cheaper={cB.country === cheaperCountry} selected={picked === cB.country} onPick={() => handlePick(cB.country)} />
        </div>

        {revealed && (
          <div
            className={`quizFeedback ${answers.at(-1) ? "quizFeedbackCorrect" : "quizFeedbackWrong"}`}
          >
            {answers.at(-1)
              ? c.correct
              : c.wrong(countryLabel(cheaperCountry, lang), litrePrice(Math.min(priceA, priceB), lang))}
          </div>
        )}

        {revealed && (
          <button
            className="btn btn-primary quizNextBtn"
            onClick={isLastQ ? () => setShowResults(true) : handleNext}
          >
            {isLastQ ? c.results : c.next}
          </button>
        )}
      </div>
    </div>
  );
}

function DailyChallengeAbout({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  return (
    <article className="contentPage">
      {DAILY_SECTIONS[lang].map((section) => (
        <section className="contentSection" key={section.title}>
          <h2 className="contentHeading">{section.title}</h2>
          {section.paragraphs.map((text) => <p className="contentBody" key={text}>{text}</p>)}
        </section>
      ))}
      <ul className="contentList">
        {c.links.map(([to, label]) => <li key={to}><Link to={to} className="inlineLink">{label}</Link></li>)}
      </ul>
    </article>
  );
}

export default function DailyChallengePage(props: Props) {
  return (
    <>
      <DailyChallengeGame {...props} />
      {!props.loading && props.data ? <AdsterraNativeAd location="daily-challenge-after-game" /> : null}
      <DailyChallengeAbout lang={props.lang} />
    </>
  );
}
