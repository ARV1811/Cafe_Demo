"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Gamepad2, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { OrderStatus } from "@/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui";

const MEMORY_EMOJIS = [
  { id: "pizza", emoji: "🍕", label: "Pizza" },
  { id: "pasta", emoji: "🍝", label: "Pasta" },
  { id: "burger", emoji: "🍔", label: "Burger" },
  { id: "coffee", emoji: "☕", label: "Espresso" },
  { id: "croissant", emoji: "🥐", label: "Croissant" },
  { id: "cake", emoji: "🍰", label: "Tiramisu" },
];

interface MemoryCard {
  uid: number;
  pairId: string;
  emoji: string;
  label: string;
  matched: boolean;
}

function createShuffledDeck(): MemoryCard[] {
  const doubled = [...MEMORY_EMOJIS, ...MEMORY_EMOJIS].map((item, idx) => ({
    uid: idx,
    pairId: item.id,
    emoji: item.emoji,
    label: item.label,
    matched: false,
  }));
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

function MemoryMatchGame() {
  const [deck, setDeck] = useState<MemoryCard[]>(() => createShuffledDeck());
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const matchedCount = deck.filter((c) => c.matched).length / 2;
  const allMatched = matchedCount === MEMORY_EMOJIS.length;

  const handleFlip = (index: number) => {
    if (locked || flippedIndices.includes(index) || deck[index].matched) return;

    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [first, second] = nextFlipped;
      if (deck[first].pairId === deck[second].pairId) {
        setDeck((prev) =>
          prev.map((c, idx) =>
            idx === first || idx === second ? { ...c, matched: true } : c
          )
        );
        setFlippedIndices([]);
      } else {
        setLocked(true);
        setTimeout(() => {
          setFlippedIndices([]);
          setLocked(false);
        }, 700);
      }
    }
  };

  const resetGame = () => {
    setDeck(createShuffledDeck());
    setFlippedIndices([]);
    setMoves(0);
    setLocked(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#362019]">
          Matched: <strong className="text-[#7C1835]">{matchedCount}/6</strong> • Moves:{" "}
          <strong className="text-[#7C1835]">{moves}</strong>
        </span>
        <button
          type="button"
          onClick={resetGame}
          className="inline-flex items-center gap-1 rounded-full border border-[#362019]/15 bg-white px-3 py-1 font-semibold text-[#362019] hover:border-[#7C1835] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          Restart
        </button>
      </div>

      {allMatched ? (
        <div className="rounded-2xl border border-[#F6D398] bg-[#FFF0E5] p-6 text-center space-y-3">
          <Trophy className="mx-auto h-9 w-9 text-[#7C1835]" />
          <p className="font-display text-xl font-bold text-[#362019]">
            Master Taster! Cleared in {moves} moves
          </p>
          <p className="text-xs text-[#6E5248]">
            You matched all 6 Brew &amp; Bite specialties while your kitchen crafts your order.
          </p>
          <Button type="button" variant="primary" size="sm" onClick={resetGame}>
            Play Again
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
          {deck.map((card, idx) => {
            const isOpen = card.matched || flippedIndices.includes(idx);
            return (
              <motion.button
                key={card.uid}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => handleFlip(idx)}
                aria-label={isOpen ? card.label : "Hidden cafe card"}
                className={cn(
                  "flex aspect-square flex-col items-center justify-center rounded-2xl border text-2xl transition-all cursor-pointer select-none",
                  card.matched
                    ? "border-emerald-700/30 bg-emerald-50"
                    : isOpen
                      ? "border-[#7C1835] bg-white shadow-card"
                      : "border-[#7C1835]/15 bg-[#7C1835] text-[#F6D398] hover:bg-[#5E1027]"
                )}
              >
                {isOpen ? (
                  <>
                    <span>{card.emoji}</span>
                    <span className="mt-0.5 text-[9px] font-semibold text-[#6E5248]">
                      {card.label}
                    </span>
                  </>
                ) : (
                  <span className="font-script text-lg">B&amp;B</span>
                )}
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const CATCH_ITEMS = [
  { emoji: "🍕", points: 10, label: "Fresh Slice" },
  { emoji: "☕", points: 15, label: "Espresso" },
  { emoji: "🥐", points: 10, label: "Croissant" },
  { emoji: "🔥", points: -10, label: "Hot Pan" },
];

function CafeCatcherGame() {
  const [playing, setPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(20);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [activeItemIdx, setActiveItemIdx] = useState(0);

  useEffect(() => {
    if (!playing) return;

    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setPlaying(false);
          setActiveSlot(null);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    const spawner = setInterval(() => {
      setActiveSlot(Math.floor(Math.random() * 9));
      setActiveItemIdx(Math.floor(Math.random() * CATCH_ITEMS.length));
    }, 680);

    return () => {
      clearInterval(timer);
      clearInterval(spawner);
    };
  }, [playing]);

  useEffect(() => {
    if (!playing && score > bestScore) {
      setBestScore(score);
    }
  }, [playing, score, bestScore]);

  const startGame = () => {
    setScore(0);
    setTimeLeft(20);
    setPlaying(true);
    setActiveSlot(Math.floor(Math.random() * 9));
  };

  const handleTap = (slotIdx: number) => {
    if (!playing || slotIdx !== activeSlot) return;
    const item = CATCH_ITEMS[activeItemIdx];
    setScore((s) => Math.max(0, s + item.points));
    setActiveSlot(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 font-semibold text-[#362019]">
          <span>
            Score: <strong className="text-[#7C1835]">{score}</strong>
          </span>
          <span>
            Best: <strong className="text-[#7C1835]">{bestScore}</strong>
          </span>
          <span>
            Time: <strong className="text-[#7C1835]">{timeLeft}s</strong>
          </span>
        </div>

        <Button type="button" variant="primary" size="sm" onClick={startGame}>
          {playing ? "Restart" : timeLeft === 0 ? "Play Again" : "Start 20s Round"}
        </Button>
      </div>

      <p className="text-[11px] text-[#6E5248]">
        Tap 🍕 ☕ 🥐 (+10 / +15 pts) quickly — avoid 🔥 (-10 pts)!
      </p>

      <div className="grid grid-cols-3 gap-2.5">
        {Array.from({ length: 9 }).map((_, idx) => {
          const isHere = playing && activeSlot === idx;
          const currentItem = CATCH_ITEMS[activeItemIdx];
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTap(idx)}
              className={cn(
                "flex h-20 items-center justify-center rounded-2xl border text-3xl transition-all select-none cursor-pointer",
                isHere
                  ? currentItem.points < 0
                    ? "border-[#7C1835] bg-[#F6A078]/40 scale-[1.02]"
                    : "border-[#7C1835] bg-[#FFF0E5] shadow-card scale-[1.03]"
                  : "border-[#362019]/10 bg-white/80"
              )}
            >
              {isHere ? (
                <motion.span
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.12 }}
                >
                  {currentItem.emoji}
                </motion.span>
              ) : (
                <span className="h-2 w-2 rounded-full bg-[#362019]/10" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function OrderPrepGames({ status }: { status: OrderStatus }) {
  const [activeGame, setActiveGame] = useState<"memory" | "catcher">("memory");
  const isReadyOrServed = status === "ready" || status === "served";

  return (
    <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#7C1835] text-[#F6D398]">
            <Gamepad2 className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7C1835]">
              While Your Kitchen Prepares
            </p>
            <h3 className="font-display text-xl font-bold text-[#362019]">
              Cafe Table Mini-Games
            </h3>
          </div>
        </div>

        <div className="flex gap-1.5 rounded-full border border-[#362019]/10 bg-[#FFF0E5] p-1">
          <button
            type="button"
            onClick={() => setActiveGame("memory")}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              activeGame === "memory"
                ? "bg-[#7C1835] text-[#FFFBF7]"
                : "text-[#362019]"
            )}
          >
            Memory Match
          </button>
          <button
            type="button"
            onClick={() => setActiveGame("catcher")}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              activeGame === "catcher"
                ? "bg-[#7C1835] text-[#FFFBF7]"
                : "text-[#362019]"
            )}
          >
            Tap &amp; Brew
          </button>
        </div>
      </div>

      {isReadyOrServed && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-700/25 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          <Sparkles className="h-4 w-4 text-emerald-700" />
          <span>
            Good news — your order is {status === "ready" ? "ready at the pass!" : "served! Enjoy your meal."}
          </span>
        </div>
      )}

      {activeGame === "memory" ? <MemoryMatchGame /> : <CafeCatcherGame />}
    </div>
  );
}
