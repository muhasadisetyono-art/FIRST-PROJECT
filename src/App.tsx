import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Gamepad2 } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { DialogModal } from './components/DialogModal';
import { ExploreHud } from './components/ExploreHud';
import { GuideModal } from './components/GuideModal';
import { QuestBadgeModal } from './components/QuestBadgeModal';
import { QuizOverlay } from './components/QuizOverlay';
import { TitleOverlay } from './components/TitleOverlay';
import { TopHud } from './components/TopHud';
import { OSASCOMP_ORDER, QUIZ_QUESTIONS } from './data/osascompData';
import {
  DEFAULT_PROGRESS,
  loadLeaderboard,
  loadProgress,
  resetProgressStorage,
  saveLeaderboardEntry,
  saveProgress,
} from './storage/progressStorage';
import { BeachWorld } from './three/BeachWorld';
import {
  CollectibleDefinition,
  GameMode,
  LeaderboardEntry,
  NounPropType,
  NpcDefinition,
  OsascompCategory,
  PlayerProgress,
} from './types/game';

const QUESTION_TIME_SECONDS = 45;

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<BeachWorld | null>(null);

  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [mode, setMode] = useState<GameMode>('title');
  const [activeZone, setActiveZone] = useState<1 | 2 | 3>(1);
  const [muted, setMuted] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Modals & Interactive Prompts
  const [guideOpen, setGuideOpen] = useState(false);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [nearNpc, setNearNpc] = useState<NpcDefinition | null>(null);
  const [activeDialogNpc, setActiveDialogNpc] = useState<NpcDefinition | null>(null);
  const [collectToast, setCollectToast] = useState<string | null>(null);
  const [badgeToast, setBadgeToast] = useState<string | null>(null);

  // Learn 3D Showcase state
  const [learnCategory, setLearnCategory] = useState<OsascompCategory>('DETERMINER');

  // 10-Question 3D Word Block Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [placedBlockIds, setPlacedBlockIds] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [quizScore, setQuizScore] = useState(0);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_TIME_SECONDS);
  const [quizFinished, setQuizFinished] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const badgeTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setCollectToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setCollectToast(null), 3200);
  }, []);

  const showBadgeNotification = useCallback((msg: string) => {
    setBadgeToast(msg);
    if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
    badgeTimerRef.current = window.setTimeout(() => setBadgeToast(null), 3800);
  }, []);

  // Persist progress whenever it changes
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Helper to evaluate quests & badges
  const evaluateUnlocks = useCallback(
    (next: PlayerProgress): PlayerProgress => {
      let updated = { ...next };
      const newBadges = [...updated.unlockedBadgeIds];
      const newQuests = [...updated.completedQuestIds];
      let bonusPoints = 0;

      // Level unlocking progression
      if (updated.collectedIds.length >= 3 || updated.bestQuizAccuracy >= 40) {
        if (updated.unlockedLevel < 2) updated.unlockedLevel = 2;
      }
      if (updated.collectedIds.length >= 6 || updated.bestQuizAccuracy >= 70) {
        if (updated.unlockedLevel < 3) updated.unlockedLevel = 3;
      }

      // Quests
      if (!newQuests.includes('quest_learn_basics') && updated.learnedCategories.length >= 4) {
        newQuests.push('quest_learn_basics');
        bonusPoints += 100;
      }
      if (!newQuests.includes('quest_collect_pearls') && updated.collectedIds.length >= 6) {
        newQuests.push('quest_collect_pearls');
        bonusPoints += 150;
      }
      if (!newQuests.includes('quest_master_quiz') && updated.bestQuizAccuracy >= 70) {
        newQuests.push('quest_master_quiz');
        bonusPoints += 300;
      }
      if (
        !newQuests.includes('quest_explorer_all') &&
        updated.collectedIds.length >= 12 &&
        updated.talkedNpcIds.length >= 3
      ) {
        newQuests.push('quest_explorer_all');
        bonusPoints += 250;
      }

      // Badges
      if (!newBadges.includes('badge_first_step') && updated.talkedNpcIds.length >= 1) {
        newBadges.push('badge_first_step');
        showBadgeNotification('Lencana Terbuka: Langkah Pertama Pantai!');
      }
      if (!newBadges.includes('badge_shell_hunter') && updated.collectedIds.length >= 6) {
        newBadges.push('badge_shell_hunter');
        showBadgeNotification('Lencana Terbuka: Pemburu Kerang Kata!');
      }
      if (!newBadges.includes('badge_osascomp_scholar') && updated.learnedCategories.length >= 11) {
        newBadges.push('badge_osascomp_scholar');
        showBadgeNotification('Lencana Terbuka: Cendekiawan OSASCOMP!');
      }
      if (!newBadges.includes('badge_quiz_finisher') && updated.quizzesCompleted >= 1) {
        newBadges.push('badge_quiz_finisher');
        showBadgeNotification('Lencana Terbuka: Arsitek Kalimat 3D!');
      }
      if (!newBadges.includes('badge_perfect_master') && updated.bestQuizAccuracy >= 90) {
        newBadges.push('badge_perfect_master');
        showBadgeNotification('Lencana Terbuka: Master Pantai Sempurna!');
      }

      if (bonusPoints > 0) {
        soundEngine.playLevelUp();
        updated.score += bonusPoints;
      }

      updated = {
        ...updated,
        unlockedBadgeIds: newBadges,
        completedQuestIds: newQuests,
      };
      return updated;
    },
    [showBadgeNotification]
  );

  // Quiz block placement handlers (used by both 3D raycast clicks and UI/keyboard)
  const toggleQuizBlock = useCallback(
    (blockId: string) => {
      if (quizFeedback !== 'idle' || quizFinished) return;
      soundEngine.unlockAndStartMusic();
      setPlacedBlockIds((prev) => {
        if (prev.includes(blockId)) {
          soundEngine.playBlockReturn();
          return prev.filter((id) => id !== blockId);
        }
        soundEngine.playBlockClick();
        return [...prev, blockId];
      });
    },
    [quizFeedback, quizFinished]
  );

  const removeQuizSlot = useCallback(
    (slotIndex: number) => {
      if (quizFeedback !== 'idle' || quizFinished) return;
      setPlacedBlockIds((prev) => {
        if (slotIndex < 0 || slotIndex >= prev.length) return prev;
        soundEngine.playBlockReturn();
        return prev.filter((_, idx) => idx !== slotIndex);
      });
    },
    [quizFeedback, quizFinished]
  );

  // Mutable ref for BeachWorld callbacks so WebGL mounts exactly once
  const handlersRef = useRef({
    onCollect: (_item: CollectibleDefinition) => {},
    onNearNpc: (_npc: NpcDefinition | null) => {},
    onZoneChange: (_zone: 1 | 2 | 3) => {},
    onQuizBlockClick: (_blockId: string) => {},
    onQuizSlotClick: (_slotIndex: number) => {},
  });

  handlersRef.current.onCollect = (item: CollectibleDefinition) => {
    soundEngine.playCollect();
    showToast(`+${item.points} Poin · Kata: ${item.wordHint}`);
    setProgress((prev) => {
      if (prev.collectedIds.includes(item.id)) return prev;
      const next: PlayerProgress = {
        ...prev,
        score: prev.score + item.points,
        hearts: Math.min(prev.maxHearts, prev.hearts + (item.type === 'pearl' ? 1 : 0)),
        collectedIds: [...prev.collectedIds, item.id],
      };
      return evaluateUnlocks(next);
    });
  };

  handlersRef.current.onNearNpc = (npc: NpcDefinition | null) => {
    setNearNpc(npc);
  };

  handlersRef.current.onZoneChange = (zone: 1 | 2 | 3) => {
    setActiveZone(zone);
  };

  handlersRef.current.onQuizBlockClick = (blockId: string) => {
    toggleQuizBlock(blockId);
  };

  handlersRef.current.onQuizSlotClick = (slotIndex: number) => {
    removeQuizSlot(slotIndex);
  };

  // Mount Three.js BeachWorld once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const initialCollected = loadProgress().collectedIds;
    const world = new BeachWorld(container, initialCollected, {
      onCollect: (item) => handlersRef.current.onCollect(item),
      onNearNpc: (npc) => handlersRef.current.onNearNpc(npc),
      onZoneChange: (zone) => handlersRef.current.onZoneChange(zone),
      onQuizBlockClick: (id) => handlersRef.current.onQuizBlockClick(id),
      onQuizSlotClick: (slot) => handlersRef.current.onQuizSlotClick(slot),
      onContextLost: (lost) => setContextLost(lost),
    });
    worldRef.current = world;

    return () => {
      world.dispose();
      worldRef.current = null;
      soundEngine.dispose();
    };
  }, []);

  // Sync mode & 3D quiz stage with Three.js
  useEffect(() => {
    worldRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    if (mode === 'quiz' && !quizFinished) {
      const q = QUIZ_QUESTIONS[quizIndex];
      worldRef.current?.setQuizQuestion(q, placedBlockIds, showHint, quizFeedback);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, quizIndex, quizFinished]);

  useEffect(() => {
    if (mode === 'quiz' && !quizFinished) {
      const q = QUIZ_QUESTIONS[quizIndex];
      worldRef.current?.updateQuizArrangement(q, placedBlockIds, showHint, quizFeedback);
    }
  }, [mode, quizIndex, placedBlockIds, showHint, quizFeedback, quizFinished]);

  const speakPhrase = useCallback((text: string) => {
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'en-US';
        utter.rate = 0.92;
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // Ignore if speechSynthesis unavailable
    }
  }, []);

  const checkQuizAnswer = useCallback(
    (forceTimeout = false) => {
      if (quizFeedback !== 'idle' || quizFinished) return;
      const q = QUIZ_QUESTIONS[quizIndex];
      if (!forceTimeout && placedBlockIds.length < q.blocks.length) return;

      const isCorrect =
        !forceTimeout &&
        placedBlockIds.length === q.correctOrderIds.length &&
        placedBlockIds.every((id, idx) => id === q.correctOrderIds[idx]);

      if (isCorrect) {
        soundEngine.playCorrect();
        const gained = 100 + Math.round(secondsLeft * 1.5);
        setQuizFeedback('correct');
        setQuizScore((s) => s + gained);
        setQuizCorrectCount((c) => c + 1);
        setProgress((prev) =>
          evaluateUnlocks({
            ...prev,
            score: prev.score + gained,
          })
        );
      } else {
        soundEngine.playWrong();
        setQuizFeedback('wrong');
        setProgress((prev) => ({
          ...prev,
          hearts: Math.max(0, prev.hearts - 1),
        }));
      }
    },
    [quizFeedback, quizFinished, quizIndex, placedBlockIds, secondsLeft, evaluateUnlocks]
  );

  const handleNextQuestion = useCallback(() => {
    const isOutOfHearts = progress.hearts <= 0;
    const isLast = quizIndex + 1 >= QUIZ_QUESTIONS.length;

    if (isOutOfHearts || isLast) {
      const accuracy = Math.round((quizCorrectCount / QUIZ_QUESTIONS.length) * 100);
      const starsEarned = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : accuracy >= 40 ? 1 : 0;

      soundEngine.playLevelUp();
      setQuizFinished(true);

      setProgress((prev) => {
        const next: PlayerProgress = {
          ...prev,
          stars: Math.max(prev.stars, starsEarned),
          bestQuizScore: Math.max(prev.bestQuizScore, quizScore),
          bestQuizAccuracy: Math.max(prev.bestQuizAccuracy, accuracy),
          quizzesCompleted: prev.quizzesCompleted + 1,
        };
        return evaluateUnlocks(next);
      });

      const updatedBoard = saveLeaderboardEntry({
        playerName: progress.playerName,
        score: quizScore,
        stars: starsEarned,
        accuracy,
      });
      setLeaderboard(updatedBoard);
    } else {
      setQuizIndex((i) => i + 1);
      setPlacedBlockIds([]);
      setQuizFeedback('idle');
      setSecondsLeft(QUESTION_TIME_SECONDS);
    }
  }, [
    progress.hearts,
    progress.playerName,
    quizIndex,
    quizCorrectCount,
    quizScore,
    evaluateUnlocks,
  ]);

  // Quiz countdown timer
  useEffect(() => {
    if (mode !== 'quiz' || quizFinished || quizFeedback !== 'idle' || guideOpen || questsOpen) {
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          checkQuizAnswer(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [mode, quizFinished, quizFeedback, guideOpen, questsOpen, checkQuizAnswer]);

  const handleOpenNpcDialog = useCallback(
    (npc: NpcDefinition) => {
      soundEngine.unlockAndStartMusic();
      soundEngine.playDialog();
      setActiveDialogNpc(npc);
      setProgress((prev) => {
        if (prev.talkedNpcIds.includes(npc.id)) return prev;
        return evaluateUnlocks({
          ...prev,
          score: prev.score + 25,
          talkedNpcIds: [...prev.talkedNpcIds, npc.id],
        });
      });
    },
    [evaluateUnlocks]
  );

  // Global keyboard shortcuts (1-5 blocks, Enter submit/next, Backspace undo, E interact)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (mode === 'explore' && e.code === 'KeyE' && nearNpc && !activeDialogNpc && !guideOpen) {
        e.preventDefault();
        handleOpenNpcDialog(nearNpc);
        return;
      }

      if (mode === 'quiz' && !quizFinished && !guideOpen && !questsOpen) {
        const q = QUIZ_QUESTIONS[quizIndex];
        if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code)) {
          const num = Number(e.code.replace('Digit', '')) - 1;
          if (num >= 0 && num < q.blocks.length) {
            e.preventDefault();
            toggleQuizBlock(q.blocks[num].id);
          }
        } else if (e.code === 'Backspace' && quizFeedback === 'idle') {
          e.preventDefault();
          setPlacedBlockIds((prev) => {
            if (prev.length === 0) return prev;
            soundEngine.playBlockReturn();
            return prev.slice(0, -1);
          });
        } else if (e.code === 'Enter') {
          e.preventDefault();
          if (quizFeedback === 'idle') {
            if (placedBlockIds.length === q.blocks.length) {
              checkQuizAnswer(false);
            }
          } else {
            handleNextQuestion();
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    mode,
    nearNpc,
    activeDialogNpc,
    guideOpen,
    questsOpen,
    quizFinished,
    quizIndex,
    quizFeedback,
    placedBlockIds,
    handleOpenNpcDialog,
    toggleQuizBlock,
    checkQuizAnswer,
    handleNextQuestion,
  ]);

  const startExplore = (playerName?: string) => {
    soundEngine.unlockAndStartMusic();
    if (playerName) {
      setProgress((p) => ({ ...p, playerName }));
    }
    setMode('explore');
  };

  const startQuiz = (playerName?: string) => {
    soundEngine.unlockAndStartMusic();
    setProgress((p) => ({
      ...p,
      playerName: playerName || p.playerName,
      hearts: p.hearts <= 0 ? p.maxHearts : p.hearts,
    }));
    setQuizIndex(0);
    setPlacedBlockIds([]);
    setQuizFeedback('idle');
    setQuizScore(0);
    setQuizCorrectCount(0);
    setSecondsLeft(QUESTION_TIME_SECONDS);
    setQuizFinished(false);
    setShowHint(false);
    setMode('quiz');
  };

  const openLearn3D = (playerName?: string) => {
    soundEngine.unlockAndStartMusic();
    if (playerName) {
      setProgress((p) => ({ ...p, playerName }));
    }
    const info = OSASCOMP_ORDER.find((o) => o.id === learnCategory) ?? OSASCOMP_ORDER[0];
    worldRef.current?.setShowcaseProp(info.propType);
    setMode('learn');
    setGuideOpen(true);
  };

  const handleSelectCategory3D = (cat: OsascompCategory, propType: NounPropType) => {
    setLearnCategory(cat);
    worldRef.current?.setShowcaseProp(propType);
    setProgress((prev) => {
      if (prev.learnedCategories.includes(cat)) return prev;
      return evaluateUnlocks({
        ...prev,
        score: prev.score + 15,
        learnedCategories: [...prev.learnedCategories, cat],
      });
    });
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleResetProgress = () => {
    const fresh = resetProgressStorage();
    setProgress({ ...DEFAULT_PROGRESS, ...fresh });
    worldRef.current?.syncCollectedIds([]);
    setQuestsOpen(false);
    showToast('Progres berhasil direset!');
  };

  const currentLearnInfo =
    OSASCOMP_ORDER.find((o) => o.id === learnCategory) ?? OSASCOMP_ORDER[0];
  const currentLearnIdx = OSASCOMP_ORDER.findIndex((o) => o.id === learnCategory);

  return (
    <div className="relative h-full w-full overflow-hidden bg-sky-200">
      {/* Dedicated WebGL Mount Container */}
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      {/* WebGL Context Lost Banner */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-6 text-center text-white">
          <div className="max-w-md rounded-2xl border border-white/15 bg-slate-900 p-6">
            <h2 className="font-display text-lg font-bold">Konteks 3D Terjeda</h2>
            <p className="mt-2 text-xs text-slate-300">
              GPU sedang memulihkan tampilan pantai 3D. Muat ulang halaman jika tampilan belum kembali.
            </p>
          </div>
        </div>
      )}

      {/* Persistent Top HUD */}
      <TopHud
        mode={mode}
        progress={progress}
        activeZone={activeZone}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenGuide={() => {
          soundEngine.unlockAndStartMusic();
          setGuideOpen(true);
        }}
        onOpenQuests={() => {
          soundEngine.unlockAndStartMusic();
          setQuestsOpen(true);
        }}
        onBackToTitle={() => setMode('title')}
      />

      {/* Achievement Toast */}
      {badgeToast && (
        <div className="pointer-events-none fixed top-16 right-4 z-40 sm:top-16 sm:right-5">
          <div className="rounded-xl border border-amber-400 bg-amber-50 px-4 py-2 text-xs font-extrabold text-amber-950 shadow-lg">
            {badgeToast}
          </div>
        </div>
      )}

      {/* Title Screen */}
      {mode === 'title' && (
        <TitleOverlay
          initialName={progress.playerName}
          hasSavedProgress={progress.score > 0 || progress.collectedIds.length > 0}
          onStartExplore={(name) => startExplore(name)}
          onStartQuiz={(name) => startQuiz(name)}
          onOpenLearn={(name) => openLearn3D(name)}
        />
      )}

      {/* 3D Beach Exploration HUD */}
      {mode === 'explore' && (
        <ExploreHud
          progress={progress}
          activeZone={activeZone}
          nearNpc={nearNpc}
          collectToast={collectToast}
          onTalkNpc={handleOpenNpcDialog}
          onStartQuiz={() => startQuiz()}
          onOpenLearn={() => openLearn3D()}
          onTeleportZone={(zone) => {
            soundEngine.playJump();
            worldRef.current?.teleportToZone(zone);
            setActiveZone(zone);
          }}
          onJoystickMove={(x, y) => worldRef.current?.setJoystickInput(x, y)}
          onJump={() => {
            soundEngine.playJump();
            worldRef.current?.triggerJump();
          }}
        />
      )}

      {/* 3D Word Block Quiz Overlay */}
      {mode === 'quiz' && (
        <QuizOverlay
          questions={QUIZ_QUESTIONS}
          currentIndex={quizIndex}
          placedBlockIds={placedBlockIds}
          showHint={showHint}
          feedback={quizFeedback}
          quizScore={quizScore}
          correctCount={quizCorrectCount}
          secondsLeft={secondsLeft}
          hearts={progress.hearts}
          finished={quizFinished}
          onToggleBlock={toggleQuizBlock}
          onRemoveSlot={removeQuizSlot}
          onResetArrangement={() => {
            soundEngine.playBlockReturn();
            setPlacedBlockIds([]);
          }}
          onToggleHint={() => setShowHint((h) => !h)}
          onCheckAnswer={() => checkQuizAnswer(false)}
          onNextQuestion={handleNextQuestion}
          onRestartQuiz={() => startQuiz()}
          onExitToBeach={() => setMode('explore')}
          onSpeakPhrase={speakPhrase}
        />
      )}

      {/* 3D Illustration Showcase Bottom Bar (when viewing 3D props outside modal) */}
      {mode === 'learn' && !guideOpen && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 w-[min(94vw,680px)] -translate-x-1/2">
          <div className="pointer-events-auto rounded-2xl border border-slate-900/15 bg-[#fffdf7]/95 p-4 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="rounded-lg px-2.5 py-1 font-mono-num text-xs font-extrabold text-white"
                  style={{ backgroundColor: currentLearnInfo.colorHex }}
                >
                  {currentLearnInfo.order}. {currentLearnInfo.id}
                </span>
                <span className="font-display text-base font-extrabold text-slate-900">
                  {currentLearnInfo.indonesianTitle}
                </span>
              </div>
              <span className="font-mono-num text-xs font-bold text-sky-800">
                "{currentLearnInfo.samplePhrase}"
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">{currentLearnInfo.description}</p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const prevIdx =
                      (currentLearnIdx - 1 + OSASCOMP_ORDER.length) % OSASCOMP_ORDER.length;
                    const item = OSASCOMP_ORDER[prevIdx];
                    handleSelectCategory3D(item.id, item.propType);
                  }}
                  className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (currentLearnIdx + 1) % OSASCOMP_ORDER.length;
                    const item = OSASCOMP_ORDER[nextIdx];
                    handleSelectCategory3D(item.id, item.propType);
                  }}
                  className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <span>Berikutnya</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setGuideOpen(true)}
                  className="flex items-center gap-1 rounded-xl border border-sky-700 bg-white px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-50"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Materi Lengkap</span>
                </button>
                <button
                  type="button"
                  onClick={() => startQuiz()}
                  className="flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Kuis 10 Soal</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('explore')}
                  className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Pantai 3D
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NPC Dialog Modal */}
      <DialogModal
        npc={activeDialogNpc}
        onClose={() => setActiveDialogNpc(null)}
        onStartQuiz={() => startQuiz()}
        onOpenLearn={() => openLearn3D()}
      />

      {/* Guide & OSASCOMP Curriculum Modal */}
      <GuideModal
        isOpen={guideOpen}
        learnedCategories={progress.learnedCategories}
        onClose={() => setGuideOpen(false)}
        onSelectCategory3D={(cat, prop) => {
          setMode('learn');
          handleSelectCategory3D(cat, prop);
        }}
        onSpeakPhrase={speakPhrase}
        onStartQuiz={() => startQuiz()}
      />

      {/* Quests, Badges & Local Leaderboard Modal */}
      <QuestBadgeModal
        isOpen={questsOpen}
        progress={progress}
        leaderboard={leaderboard}
        onClose={() => setQuestsOpen(false)}
        onResetProgress={handleResetProgress}
      />
    </div>
  );
}
