import { useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Gamepad2,
  Lock,
  MapPin,
  MessageCircle,
  Shell,
} from 'lucide-react';
import { NpcDefinition, PlayerProgress } from '../types/game';

interface ExploreHudProps {
  progress: PlayerProgress;
  activeZone: 1 | 2 | 3;
  nearNpc: NpcDefinition | null;
  collectToast: string | null;
  onTalkNpc: (npc: NpcDefinition) => void;
  onStartQuiz: () => void;
  onOpenLearn: () => void;
  onTeleportZone: (zone: 1 | 2 | 3) => void;
  onJoystickMove: (x: number, y: number) => void;
  onJump: () => void;
}

export function ExploreHud({
  progress,
  activeZone,
  nearNpc,
  collectToast,
  onTalkNpc,
  onStartQuiz,
  onOpenLearn,
  onTeleportZone,
  onJoystickMove,
  onJump,
}: ExploreHudProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [joyOffset, setJoyOffset] = useState({ x: 0, y: 0 });
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const draggingJoy = useRef(false);

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingJoy.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingJoy.current) return;
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyPointerUp = () => {
    draggingJoy.current = false;
    setJoyOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR && dist > 0) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyOffset({ x: dx, y: dy });
    onJoystickMove(dx / maxR, dy / maxR);
  };

  return (
    <>
      {/* Top-left mini objective strip under header */}
      <div className="pointer-events-none fixed top-16 left-3 z-20 sm:left-5">
        <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-xl border border-slate-900/15 bg-[#fffdf7]/92 px-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm">
          <Shell className="h-3.5 w-3.5 text-amber-600" />
          <span className="font-mono-num font-bold">{progress.collectedIds.length}/12</span>
          <span className="text-slate-600">Objek Pantai</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="hidden text-slate-600 sm:inline">Seret layar untuk putar kamera</span>
        </div>
      </div>

      {/* Collect Toast */}
      {collectToast && (
        <div className="pointer-events-none fixed top-24 left-1/2 z-30 -translate-x-1/2">
          <div className="rounded-xl border border-amber-400 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-950 shadow-md sm:text-sm">
            {collectToast}
          </div>
        </div>
      )}

      {/* Near NPC Interaction Prompt */}
      {nearNpc && (
        <div className="pointer-events-none fixed bottom-28 left-1/2 z-20 -translate-x-1/2 sm:bottom-24">
          <button
            type="button"
            onClick={() => onTalkNpc(nearNpc)}
            className="pointer-events-auto flex items-center gap-2 rounded-xl border border-sky-700 bg-sky-700 px-4 py-2.5 text-sm font-bold text-white shadow-lg transition-colors hover:bg-sky-800 whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Bicara dengan {nearNpc.name} (E)</span>
          </button>
        </div>
      )}

      {/* Touch Virtual Joystick (Left) & Jump (Right) for Tablet/Smartphone + Optional Mouse */}
      <div className="pointer-events-none fixed bottom-24 left-4 z-20 flex items-center lg:bottom-6">
        <div
          ref={joyBaseRef}
          onPointerDown={handleJoyPointerDown}
          onPointerMove={handleJoyPointerMove}
          onPointerUp={handleJoyPointerUp}
          onPointerCancel={handleJoyPointerUp}
          className="pointer-events-auto relative flex h-24 w-24 touch-none items-center justify-center rounded-full border-2 border-white/60 bg-slate-900/45 shadow-md sm:h-28 sm:w-28"
          aria-label="Joystick navigasi karakter"
        >
          <div
            className="h-10 w-10 rounded-full border border-white/70 bg-white/90 shadow"
            style={{
              transform: `translate(${joyOffset.x}px, ${joyOffset.y}px)`,
            }}
          />
        </div>
      </div>

      <div className="pointer-events-none fixed right-4 bottom-24 z-20 lg:bottom-6">
        <button
          type="button"
          onClick={onJump}
          className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/60 bg-amber-600/90 text-xs font-bold text-white shadow-md active:scale-95"
        >
          Lompat
        </button>
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="pointer-events-none fixed bottom-3 left-1/2 z-20 w-[min(94vw,760px)] -translate-x-1/2">
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="pointer-events-auto mb-1.5 flex items-center gap-1 rounded-lg border border-slate-900/15 bg-[#fffdf7]/95 px-3 py-1 text-[11px] font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Tampilkan Menu</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Sembunyikan Menu</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-900/15 bg-[#fffdf7]/95 p-2 shadow-lg">
              {/* Zone / Level Teleporters */}
              <div className="flex items-center gap-1">
                {([1, 2, 3] as const).map((lvl) => {
                  const unlocked = progress.unlockedLevel >= lvl;
                  const active = activeZone === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onTeleportZone(lvl)}
                      className={`flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-sky-700 text-white'
                          : unlocked
                            ? 'bg-slate-100 text-slate-800 hover:bg-sky-100'
                            : 'cursor-not-allowed bg-slate-100 text-slate-400'
                      }`}
                      title={
                        unlocked
                          ? `Pindah ke Level ${lvl}`
                          : `Kumpulkan ${lvl === 2 ? 3 : 6} objek atau selesaikan tantangan untuk membuka Level ${lvl}`
                      }
                    >
                      {unlocked ? (
                        <MapPin className="h-3.5 w-3.5" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" />
                      )}
                      <span>Lv.{lvl}</span>
                    </button>
                  );
                })}
              </div>

              {/* Primary Learning & Quiz Actions */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenLearn}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  <BookOpen className="h-3.5 w-3.5 text-sky-700" />
                  <span>Materi 3D</span>
                </button>
                <button
                  type="button"
                  onClick={onStartQuiz}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-amber-700 whitespace-nowrap"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Kuis 10 Soal 3D</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
