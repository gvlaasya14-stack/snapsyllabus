import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  GraduationCap,
  Info,
  MessageSquarePlus,
  Pencil,
  X,
} from 'lucide-react';
import { StudyCards }  from '@/components/StudyCards';
import TeachTheAI from '@/components/TeachTheAI';
import AddNotes from '@/components/AddNotes';
import { type Chapter, supabase } from '@/lib/supabase';

type Tab = 'study' | 'teach' | 'notes';

const TABS: { id: Tab; label: string; icon: typeof BookOpen }[] = [
  { id: 'study', label: 'Study Cards', icon: BookOpen },
  { id: 'teach', label: 'Teach the AI', icon: MessageSquarePlus },
  { id: 'notes', label: 'Add Notes', icon: Pencil },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('study');
  const [showAbout, setShowAbout] = useState(false);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [chapterLabel, setChapterLabel] = useState('Loading chapter…');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase
      .from('chapters')
      .select('*, boards(name), grade_levels(label), subjects(name)')
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) {
          setChapterLabel('No chapters yet');
          return;
        }
        setChapter(data as Chapter);
        const row = data as Chapter & {
          boards: { name: string } | null;
          grade_levels: { label: string } | null;
          subjects: { name: string } | null;
        };
        setChapterLabel(
          `${row.grade_levels?.label ?? ''} · ${row.subjects?.name ?? ''} · ${row.title}`,
        );
      });
  }, []);

  const handleChapterChange = (next: Chapter | null, label: string) => {
    setChapter(next);
    setChapterLabel(label);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0A0A]">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A0A0A]/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-md items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00F0FF]/10">
              <GraduationCap className="h-5 w-5 text-[#00F0FF]" />
            </span>
            <div>
              <h1 className="text-lg font-bold leading-tight tracking-tight">
                Snap<span className="text-[#00F0FF]">Syllabus</span>
              </h1>
              <p className="text-[11px] text-white/50">
                Bite-sized board revision
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowAbout(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/60 transition-colors hover:text-[#00F0FF]"
            aria-label="About SnapSyllabus"
          >
            <Info className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main ref={scrollRef} className="mx-auto w-full max-w-md flex-1 px-4 pb-24 pt-4">
        {tab === 'study' && (
          <StudyCards chapter={chapter} onChapterChange={handleChapterChange} />
        )}
        {tab === 'teach' && <TeachTheAI chapterLabel={chapterLabel} />}
        {tab === 'notes' && <AddNotes />}
      </main>

      <footer className="border-t border-white/10 bg-[#0A0A0A] px-4 pb-24 pt-6 text-center">
        <div className="mx-auto flex w-full max-w-md flex-col items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium text-white/70">
            <ArrowLeftRight className="h-3.5 w-3.5 text-[#00F0FF]" />
            Swipe through cards to revise faster
          </span>
          <p className="text-[11px] text-white/40">
            © 2026 SnapSyllabus · Founded by G.V. LAASYA GOUD
          </p>
        </div>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0A0A0A]/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-md items-stretch justify-between px-2 py-1.5">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex flex-1 flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] font-medium transition-colors ${
                  active ? 'text-[#00F0FF]' : 'text-white/50'
                }`}
              >
                <Icon
                  className={`h-5 w-5 transition-transform ${active ? 'scale-110' : ''}`}
                  strokeWidth={active ? 2.4 : 2}
                />
                {label}
              </button>
            );
          })}
        </div>
      </nav>

      {showAbout && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setShowAbout(false)}
        >
          <div
            className="card-surface w-full max-w-md p-5 shadow-2xl shadow-[#00F0FF]/5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">About SnapSyllabus</h2>
              <button
                onClick={() => setShowAbout(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/60"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-white/80">
              SnapSyllabus was founded and created by{' '}
              <span className="font-semibold text-[#00F0FF]">G.V. LAASYA GOUD</span> to help
              students master CBSE, ICSE, and State Board chapters in minutes.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
   
