import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCcw } from 'lucide-react';
import { type Chapter, type Card, supabase } from '@/lib/supabase';

type LangMode = 'tenglish' | 'english';

type Option = { id: string; label: string };

const CATEGORY_STYLES: Record<string, string> = {
  '60-Word Summary': 'bg-[#00F0FF]/10 text-[#00F0FF] border-[#00F0FF]/30',
  'Key Date': 'bg-amber-400/10 text-amber-300 border-amber-400/30',
  '5-Mark Answer': 'bg-emerald-400/10 text-emerald-300 border-emerald-400/30',
};

function Select({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder: string;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="field-select"
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronRight className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 rotate-90 text-white/40" />
    </div>
  );
}

export default function StudyCards({
  chapter,
  onChapterChange,
}: {
  chapter: Chapter | null;
  onChapterChange: (c: Chapter | null, label: string) => void;
}) {
  const [lang, setLang] = useState<LangMode>('tenglish');
  const [boards, setBoards] = useState<Option[]>([]);
  const [grades, setGrades] = useState<Option[]>([]);
  const [subjects, setSubjects] = useState<Option[]>([]);
  const [chapters, setChapters] = useState<Option[]>([]);

  const [boardId, setBoardId] = useState('');
  const [gradeId, setGradeId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');

  const [cards, setCards] = useState<Card[]>([]);
  const [index, setIndex] = useState(0);
  const [slide, setSlide] = useState<'none' | 'left' | 'right'>('none');
  const [loading, setLoading] = useState(true);
  const [touchStart, setTouchStart] = useState<number | null>(null);

  useEffect(() => {
    supabase.from('boards').select('id, name').order('name').then(({ data }) => {
      setBoards((data ?? []).map((b) => ({ id: b.id, label: b.name })));
    });
    supabase
      .from('grade_levels')
      .select('id, label')
      .order('sort_order')
      .then(({ data }) => {
        setGrades((data ?? []).map((g) => ({ id: g.id, label: g.label })));
      });
    supabase.from('subjects').select('id, name').order('name').then(({ data }) => {
      setSubjects((data ?? []).map((s) => ({ id: s.id, label: s.name })));
    });
  }, []);

  useEffect(() => {
    if (!boardId || !gradeId || !subjectId) {
      setChapters([]);
      return;
    }
    supabase
      .from('chapters')
      .select('id, title')
      .eq('board_id', boardId)
      .eq('grade_id', gradeId)
      .eq('subject_id', subjectId)
      .order('title')
      .then(({ data }) => {
        setChapters((data ?? []).map((c) => ({ id: c.id, label: c.title })));
      });
  }, [boardId, gradeId, subjectId]);

  const loadChapterCards = useCallback((id: string) => {
    setLoading(true);
    supabase
      .from('cards')
      .select('*')
      .eq('chapter_id', id)
      .order('sort_order')
      .then(({ data }) => {
        setCards(data ?? []);
        setIndex(0);
        setLoading(false);
      });
  }, []);

  // Auto-select the pre-loaded chapter on first load
  useEffect(() => {
    if (chapter) {
      setBoardId(chapter.board_id);
      setGradeId(chapter.grade_id);
      setSubjectId(chapter.subject_id);
      setChapterId(chapter.id);
      loadChapterCards(chapter.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter?.id]);

  const selectChapter = (id: string) => {
    setChapterId(id);
    if (!id) {
      setCards([]);
      setIndex(0);
      onChapterChange(null, 'Pick a chapter to start');
      return;
    }
    const meta = chapters.find((c) => c.id === id);
    onChapterChange(
      { id, board_id: boardId, grade_id: gradeId, subject_id: subjectId, title: meta?.label ?? '' },
      `${grades.find((g) => g.id === gradeId)?.label ?? ''} · ${
        subjects.find((s) => s.id === subjectId)?.label ?? ''
      } · ${meta?.label ?? ''}`,
    );
    loadChapterCards(id);
  };

  const current = cards[index];
  const body = current ? (lang === 'tenglish' ? current.tenglish : current.english) : '';
  const badgeClass = current
    ? (CATEGORY_STYLES[current.category] ?? CATEGORY_STYLES['60-Word Summary'])
    : '';

  const goNext = useCallback(() => {
    setIndex((i) => {
      if (i < cards.length - 1) {
        setSlide('right');
        return i + 1;
      }
      return i;
    });
  }, [cards.length]);

  const goPrev = useCallback(() => {
    setIndex((i) => {
      if (i > 0) {
        setSlide('left');
        return i - 1;
      }
      return i;
    });
  }, []);

  useEffect(() => {
    if (slide !== 'none') {
      const t = setTimeout(() => setSlide('none'), 240);
      return () => clearTimeout(t);
    }
  }, [slide]);

  const handleTouchStart = (e: React.TouchEvent) => setTouchStart(e.touches[0].clientX);
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const dx = e.changedTouches[0].clientX - touchStart;
    setTouchStart(null);
    if (dx < -50) goNext();
    else if (dx > 50) goPrev();
  };

  const filtersReady = boardId && gradeId && subjectId && chapterId;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2">
        <Select value={boardId} onChange={(v) => { setBoardId(v); setChapterId(''); setCards([]); }} options={boards} placeholder="Board" />
        <Select value={gradeId} onChange={(v) => { setGradeId(v); setChapterId(''); setCards([]); }} options={grades} placeholder="Class" />
        <Select value={subjectId} onChange={(v) => { setSubjectId(v); setChapterId(''); setCards([]); }} options={subjects} placeholder="Subject" />
        <Select value={chapterId} onChange={selectChapter} options={chapters} placeholder={filtersReady ? 'Chapter' : 'Chapter'} />
      </div>

      <button
        onClick={() => setLang((l) => (l === 'tenglish' ? 'english' : 'tenglish'))}
        className="relative flex w-full items-center justify-center overflow-hidden rounded-full bg-[#00F0FF]/15 py-1.5 ring-1 ring-[#00F0FF]/40"
        aria-label="Toggle language mode"
      >
        <span
          className={`absolute top-1 h-[calc(100%-8px)] w-[calc(50%-4px)] rounded-full bg-[#00F0FF] transition-all duration-300 ${
            lang === 'tenglish' ? 'left-1' : 'left-[calc(50%)]'
          }`}
        />
        <span
          className={`relative z-10 flex-1 py-1.5 text-xs font-semibold transition-colors ${
            lang === 'tenglish' ? 'text-[#0A0A0A]' : 'text-white/70'
          }`}
        >
          Tenglish / Hinglish
        </span>
        <span
          className={`relative z-10 flex-1 py-1.5 text-xs font-semibold transition-colors ${
            lang === 'english' ? 'text-[#0A0A0A]' : 'text-white/70'
          }`}
        >
          Simple English
        </span>
      </button>

      {loading ? (
        <div className="card-surface flex h-72 items-center justify-center text-sm text-white/50">
          Loading cards…
        </div>
      ) : !current ? (
        <div className="card-surface flex h-72 flex-col items-center justify-center gap-2 px-6 text-center text-sm text-white/50">
          <RefreshCcw className="h-6 w-6 text-[#00F0FF]" />
          Pick a board, class, subject, and chapter to load your revision cards.
        </div>
      ) : (
        <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
          <div
            key={current.id}
            className={`card-surface flex min-h-[19rem] flex-col gap-4 p-5 ${
              slide === 'right'
                ? 'animate-slide-right'
                : slide === 'left'
                  ? 'animate-slide-left'
                  : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${badgeClass}`}>
                {current.category}
              </span>
              <span className="text-[11px] text-white/40">
                Card {index + 1} of {cards.length}
              </span>
            </div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-[#00F0FF]">
              {current.title}
            </h3>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-white/90">{body}</p>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <button
              onClick={goPrev}
              disabled={index === 0}
              className="btn-cyan flex-1"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button
              onClick={goNext}
              disabled={index === cards.length - 1}
              className="btn-cyan flex-1"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex justify-center gap-1.5">
            {cards.map((c, i) => (
              <span
                key={c.id}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-6 bg-[#00F0FF]' : 'w-1.5 bg-white/20'
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
