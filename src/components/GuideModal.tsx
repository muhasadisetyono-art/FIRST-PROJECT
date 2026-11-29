import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  Gamepad2,
  GraduationCap,
  Layers,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import { LEARNING_IDENTITY, OSASCOMP_ORDER } from '../data/osascompData';
import { NounPropType, OsascompCategory } from '../types/game';

interface GuideModalProps {
  isOpen: boolean;
  learnedCategories: OsascompCategory[];
  onClose: () => void;
  onSelectCategory3D: (category: OsascompCategory, propType: NounPropType) => void;
  onSpeakPhrase: (text: string) => void;
  onStartQuiz: () => void;
}

interface SandboxWord {
  word: string;
  category: OsascompCategory;
  order: number;
}

const SANDBOX_POOL: SandboxWord[] = [
  { word: 'a', category: 'DETERMINER', order: 1 },
  { word: 'two', category: 'DETERMINER', order: 1 },
  { word: 'beautiful', category: 'OPINION', order: 2 },
  { word: 'rare', category: 'OPINION', order: 2 },
  { word: 'small', category: 'SIZE', order: 3 },
  { word: 'huge', category: 'SIZE', order: 3 },
  { word: 'ancient', category: 'AGE', order: 4 },
  { word: 'new', category: 'AGE', order: 4 },
  { word: 'warm', category: 'TEMPERATURE', order: 5 },
  { word: 'cool', category: 'TEMPERATURE', order: 5 },
  { word: 'round', category: 'SHAPE', order: 6 },
  { word: 'golden', category: 'COLOR', order: 7 },
  { word: 'turquoise', category: 'COLOR', order: 7 },
  { word: 'Balinese', category: 'ORIGIN', order: 8 },
  { word: 'wooden', category: 'MATERIAL', order: 9 },
  { word: 'carved', category: 'PARTICIPLE', order: 10 },
  { word: 'shining', category: 'PARTICIPLE', order: 10 },
];

export function GuideModal({
  isOpen,
  learnedCategories,
  onClose,
  onSelectCategory3D,
  onSpeakPhrase,
  onStartQuiz,
}: GuideModalProps) {
  const [tab, setTab] = useState<'materi' | 'latihan' | 'panduan'>('materi');
  const [activeCat, setActiveCat] = useState<OsascompCategory>('DETERMINER');
  const [sandboxSelected, setSandboxSelected] = useState<SandboxWord[]>([]);
  const [sandboxNoun, setSandboxNoun] = useState<string>('seashell');
  const [sandboxResult, setSandboxResult] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentInfo = OSASCOMP_ORDER.find((o) => o.id === activeCat) ?? OSASCOMP_ORDER[0];

  const handleSelectCategory = (cat: OsascompCategory, propType: NounPropType) => {
    setActiveCat(cat);
    onSelectCategory3D(cat, propType);
  };

  const toggleSandboxWord = (item: SandboxWord) => {
    setSandboxResult(null);
    if (sandboxSelected.some((s) => s.word === item.word)) {
      setSandboxSelected((prev) => prev.filter((s) => s.word !== item.word));
    } else if (sandboxSelected.length < 5) {
      setSandboxSelected((prev) => [...prev, item]);
    }
  };

  const checkSandboxOrder = () => {
    if (sandboxSelected.length < 2) {
      setSandboxResult('Pilih minimal 2 kata sifat untuk diuji urutannya!');
      return;
    }
    let valid = true;
    for (let i = 1; i < sandboxSelected.length; i++) {
      if (sandboxSelected[i].order < sandboxSelected[i - 1].order) {
        valid = false;
        break;
      }
    }
    if (valid) {
      const phrase = `${sandboxSelected.map((s) => s.word).join(' ')} ${sandboxNoun}`;
      onSpeakPhrase(phrase);
      setSandboxResult(`Tepat! "${phrase}" sudah mengikuti pola OSASCOMP dengan benar.`);
    } else {
      const sorted = [...sandboxSelected].sort((a, b) => a.order - b.order);
      setSandboxResult(
        `Urutan masih tertukar. Urutan OSASCOMP yang benar: ${sorted
          .map((s) => `${s.word} (${s.category})`)
          .join(' → ')} → ${sandboxNoun}`
      );
    }
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/55 p-3 sm:p-6">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-900/20 bg-[#fffdf7] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-sky-700" />
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                Panduan & Materi OSASCOMP 3D
              </h2>
              <p className="text-xs text-slate-500">
                Multimedia Pembelajaran Interaktif · Bahasa Inggris · Order of Adjectives
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
            aria-label="Tutup Panduan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-50 px-5 py-2">
          <button
            type="button"
            onClick={() => setTab('materi')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              tab === 'materi'
                ? 'bg-sky-700 text-white'
                : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Materi 11 Urutan OSASCOMP</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('latihan')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              tab === 'latihan'
                ? 'bg-sky-700 text-white'
                : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>Latihan Interaktif</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('panduan')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              tab === 'panduan'
                ? 'bg-sky-700 text-white'
                : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Kontrol & Identitas</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="custom-scroll flex-1 overflow-y-auto p-5">
          {tab === 'materi' && (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Left: 11-step OSASCOMP selector */}
              <div className="space-y-1.5 lg:col-span-5">
                <p className="mb-2 text-xs font-semibold text-slate-600">
                  Klik setiap kategori untuk melihat penjelasan, contoh, dan ilustrasi 3D ({learnedCategories.length}/11 dipelajari):
                </p>
                {OSASCOMP_ORDER.map((item) => {
                  const isActive = item.id === activeCat;
                  const isLearned = learnedCategories.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectCategory(item.id, item.propType)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors ${
                        isActive
                          ? 'border-sky-700 bg-sky-50'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-md font-mono-num text-xs font-bold text-white"
                          style={{ backgroundColor: item.colorHex }}
                        >
                          {item.order}
                        </span>
                        <div>
                          <span className="block text-xs font-extrabold text-slate-900">
                            {item.id}
                          </span>
                          <span className="block text-[11px] text-slate-500">
                            {item.indonesianTitle}
                          </span>
                        </div>
                      </div>
                      {isLearned && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Right: Detailed Explanation Card + 3D Prop Trigger */}
              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="rounded-lg px-2.5 py-1 font-mono-num text-xs font-extrabold text-white"
                        style={{ backgroundColor: currentInfo.colorHex }}
                      >
                        Urutan #{currentInfo.order}
                      </span>
                      <h3 className="font-display text-xl font-extrabold text-slate-900">
                        {currentInfo.label}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSpeakPhrase(currentInfo.samplePhrase)}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-sky-50"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-sky-700" />
                      <span>Ucapkan Contoh</span>
                    </button>
                  </div>

                  <p className="mt-1 text-sm font-semibold text-sky-800">
                    {currentInfo.indonesianTitle}
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-slate-700">
                    {currentInfo.description}
                  </p>

                  <div className="mt-4">
                    <span className="block text-xs font-bold text-slate-500">
                      Contoh Kata Sifat ({currentInfo.label}):
                    </span>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {currentInfo.examples.map((ex) => (
                        <button
                          key={ex}
                          type="button"
                          onClick={() => onSpeakPhrase(ex)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-800 hover:border-sky-400 hover:bg-sky-50"
                        >
                          {ex}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                    <span className="block text-xs font-bold text-amber-900">
                      Contoh Frasa Pantai:
                    </span>
                    <p className="mt-1 font-display text-base font-extrabold text-slate-900">
                      "{currentInfo.samplePhrase}"
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Model 3D objek <strong className="text-slate-800">{currentInfo.propType}</strong> diperbarui di panggung pantai 3D.
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCategory3D(currentInfo.id, currentInfo.propType);
                        onClose();
                      }}
                      className="flex items-center gap-1.5 rounded-xl border border-sky-700 bg-white px-4 py-2.5 text-xs font-bold text-sky-800 hover:bg-sky-50"
                    >
                      <Eye className="h-4 w-4" />
                      <span>Lihat Ilustrasi 3D di Pantai</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onStartQuiz();
                      }}
                      className="flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-700"
                    >
                      <Gamepad2 className="h-4 w-4" />
                      <span>Uji di Kuis 10 Soal 3D</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'latihan' && (
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900">
                Latihan Interaktif: Rakit Frasa Bahasa Inggris Sendiri
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Klik 2 hingga 5 kata sifat di bawah ini secara berurutan sesuai pola OSASCOMP, pilih Kata Benda (Noun), lalu uji susunanmu.
              </p>

              {/* Word Pool */}
              <div className="mt-4 flex flex-wrap gap-2">
                {SANDBOX_POOL.map((item) => {
                  const chosen = sandboxSelected.some((s) => s.word === item.word);
                  return (
                    <button
                      key={item.word}
                      type="button"
                      onClick={() => toggleSandboxWord(item)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                        chosen
                          ? 'border-sky-700 bg-sky-700 text-white'
                          : 'border-slate-300 bg-white text-slate-800 hover:bg-amber-50'
                      }`}
                    >
                      {item.word}
                    </button>
                  );
                })}
              </div>

              {/* Assembled Rack */}
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {sandboxSelected.length === 0 ? (
                    <span className="text-xs text-slate-400">
                      Belum ada kata sifat dipilih...
                    </span>
                  ) : (
                    sandboxSelected.map((s) => (
                      <span
                        key={s.word}
                        className="rounded-lg border border-sky-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-900"
                      >
                        {s.word}
                      </span>
                    ))
                  )}
                  <select
                    value={sandboxNoun}
                    onChange={(e) => setSandboxNoun(e.target.value)}
                    className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-extrabold text-amber-300"
                  >
                    <option value="seashell">seashell (kerang)</option>
                    <option value="lantern">lantern (lentera)</option>
                    <option value="surfboard">surfboard (papan selancar)</option>
                    <option value="boat">boat (perahu)</option>
                    <option value="chest">chest (peti harta)</option>
                  </select>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={checkSandboxOrder}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    Periksa Susunan Latihan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSandboxSelected([]);
                      setSandboxResult(null);
                    }}
                    className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Bersihkan</span>
                  </button>
                </div>

                {sandboxResult && (
                  <p className="mt-3 rounded-lg border border-slate-200 bg-white p-3 text-xs font-semibold text-slate-800">
                    {sandboxResult}
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === 'panduan' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Identitas Pembelajaran
                </h3>
                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <span className="text-slate-500">Mata Pelajaran: </span>
                    <strong className="text-slate-900">{LEARNING_IDENTITY.mataPelajaran}</strong>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <span className="text-slate-500">Materi: </span>
                    <strong className="text-slate-900">{LEARNING_IDENTITY.materi}</strong>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <span className="text-slate-500">Jenjang / Kelas: </span>
                    <strong className="text-slate-900">{LEARNING_IDENTITY.jenjang}</strong>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <span className="text-slate-500">Kurikulum: </span>
                    <strong className="text-slate-900">{LEARNING_IDENTITY.kurikulum}</strong>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Kontrol Permainan (Desktop, Laptop, Tablet & Smartphone)
                </h3>
                <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700">
                  <li>
                    <strong>Petualangan Pantai 3D:</strong> Gunakan tombol <strong>WASD</strong> atau <strong>Panah</strong> untuk berjalan, <strong>Shift</strong> untuk berlari, <strong>Spasi</strong> untuk melompat, seret layar atau tekan <strong>Q/E</strong> untuk memutar kamera, dan tekan <strong>E</strong> saat dekat NPC. Di Tablet/Smartphone, gunakan <strong>Joystick Virtual</strong> di kiri bawah dan tombol <strong>Lompat</strong>.
                  </li>
                  <li>
                    <strong>Kuis 10 Soal Balok Kata 3D:</strong> Klik langsung <strong>balok kata 3D</strong> di layar (atau tekan tombol angka <strong>1–5</strong>) untuk menyusunnya ke rak jawaban di depan kata benda (<em>Noun</em>), lalu klik <strong>Periksa Jawaban</strong> atau tekan <strong>Enter</strong> untuk melihat pembahasan dan skor.
                  </li>
                  <li>
                    <strong>Bantuan Tengah Permainan:</strong> Klik tombol <strong>Petunjuk</strong> untuk memunculkan kategori OSASCOMP pada tiap balok kata 3D, atau buka menu <strong>Panduan</strong> di kanan atas kapan saja.
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
