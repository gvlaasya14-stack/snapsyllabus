import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCcw } from 'lucide-react';
import { type Chapter, type Card, supabase } from '@/lib/supabase';

type LangMode = 'tenglish' | 'english';
type Option = { id: string; label: string };

const BUILTIN_BOARDS: Option[] = [
  { id: 'builtin-cbse', label: 'CBSE' },
  { id: 'builtin-state', label: 'State Board' },
  { id: 'builtin-icse', label: 'ICSE' },
];

const BUILTIN_GRADES: Option[] = [
  { id: 'builtin-8', label: 'Class 8' },
  { id: 'builtin-9', label: 'Class 9' },
  { id: 'builtin-10', label: 'Class 10' },
];

const BUILTIN_SUBJECTS: Option[] = [
  { id: 'builtin-sst', label: 'Social Science' },
  { id: 'builtin-sci', label: 'Science' },
  { id: 'builtin-math', label: 'Maths' },
  { id: 'builtin-eng', label: 'English' },
];

const BUILTIN_CHAPTER: Option = {
  id: 'builtin-ch1',
  label: 'The Indian Constitution: Rights & Duties',
};

const BUILTIN_CARDS: Card[] = [
  {
    id: 'c1',
    chapter_id: 'builtin-ch1',
    category: '60-Word Summary',
    sort_order: 1,
    title: 'Why Constitution Matters',
    tenglish:
      'Oka country ni properly run cheyadaniki kaavalsina basic rules and ideals anni oka book lo unte daanine Constitution antaru. Idi mana society fundamental nature ni define chestundi. Leaders vaalla power ni misuse cheyakunda limit chestundi, minority groups ni majority domination nundi save chestundi, and prathi citizen ki equal rights and justice guarantee chestundi.',
    english:
      'A Constitution is a written set of fundamental rules and ideals that defines how a country is governed. It shapes the basic nature of our society, limits the power of elected leaders so they cannot misuse authority, protects minority communities from domination by the majority, and guarantees equal rights and justice to every citizen.',
  },
  {
    id: 'c2',
    chapter_id: 'builtin-ch1',
    category: 'Key Date',
    sort_order: 2,
    title: '26 November 1949 & 26 January 1950',
    tenglish:
      '1946 lo form ayina Constituent Assembly lo 300 members three years kashtapadi Indian Constitution ni draft chesaru. Drafting Committee Chairman Dr. B.R. Ambedkar gaari leadership lo 26 November 1949 na Constitution ni officially adopt chesaru, and 26 January 1950 (Republic Day) nundi India anta full ga implement cheyadam start ayyindi.',
    english:
      'Formed in 1946, the Constituent Assembly of 300 members worked for nearly three years to draft our Constitution. Under the leadership of Drafting Committee Chairman Dr. B.R. Ambedkar, it was officially adopted on 26 November 1949 and came into full effect across India on 26 January 1950, which we celebrate as Republic Day.',
  },
  {
    id: 'c3',
    chapter_id: 'builtin-ch1',
    category: '60-Word Summary',
    sort_order: 3,
    title: '6 Fundamental Rights',
    tenglish:
      'Indian Constitution Part III lo prathi citizen ki 6 Fundamental Rights ichindi, vaatiki "Conscience of the Constitution" ani peru. Avi: Right to Equality, Right to Freedom, Right against Exploitation, Right to Freedom of Religion, Cultural and Educational Rights, and Right to Constitutional Remedies. Evi citizens ni state arbitrary power nundi protect chestayi.',
    english:
      'Part III of the Indian Constitution guarantees six Fundamental Rights to every citizen, often called the "Conscience of the Constitution." These are the Right to Equality, Right to Freedom, Right against Exploitation, Right to Freedom of Religion, Cultural and Educational Rights, and Right to Constitutional Remedies. They protect citizens against arbitrary state power.',
  },
  {
    id: 'c4',
    chapter_id: 'builtin-ch1',
    category: '60-Word Summary',
    sort_order: 4,
    title: 'Fundamental Duties',
    tenglish:
      '1976 lo 42nd Amendment dwara Article 51A lo Fundamental Duties add chesaru, tarvata Right to Education duty tho total 11 ayyayi. Rights enjoy cheyadam tho paatu citizens National Flag and Anthem ni respect cheyali, freedom struggle ideals follow avvali, public property damage cheyakunda kaapadali, and forests, rivers, wildlife lanti environment ni protect cheyali.',
    english:
      "Added to Article 51A by the 42nd Amendment in 1976 and later expanded to eleven, Fundamental Duties remind citizens of their responsibilities toward the nation. Every citizen must respect the National Flag and Anthem, uphold India's unity, protect public property from violence, safeguard our natural environment, and provide education to children aged six to fourteen.",
  },
  {
    id: 'c5',
    chapter_id: 'builtin-ch1',
    category: '5-Mark Answer',
    sort_order: 5,
    title: 'Key Features of Indian Constitution',
    tenglish:
      'Indian Constitution lo five main features unnay. First, Federalism—ante Centre and State governments madhya powers divide avvadam. Second, Parliamentary Form of Government—people vote vesi representatives ni elect chestaru. Third, Separation of Powers—Legislature, Executive, and Judiciary madhya checks and balances. Fourth, Fundamental Rights. Fifth, Secularism—state ee okka religion ni promote cheyakunda anni religions ni equal ga chustundi.',
    english:
      'The Indian Constitution has five key features: Federalism, which divides power between the Centre and States; a Parliamentary Form of Government elected through universal adult suffrage; Separation of Powers among the Legislature, Executive, and Judiciary to prevent misuse of authority; Fundamental Rights protecting citizens; and Secularism, ensuring the state treats all religions equally.',
  },
  {
    id: 'c6',
    chapter_id: 'builtin-ch1',
    category: '5-Mark Answer',
    sort_order: 6,
    title: 'Right to Constitutional Remedies',
    tenglish:
      'Dr. B.R. Ambedkar gaaru Article 32 (Right to Constitutional Remedies) ni "Heart and Soul of the Constitution" ani chepparu. Mana Fundamental Rights lo edaina okati government or evaraina violate cheste, ee right dwara manam direct ga High Court leda Supreme Court ki vellachu. Courts habeas corpus, mandamus lanti writs issue chesi mana rights ni restore chestayi.',
    english:
      'Dr. B.R. Ambedkar called Article 32, the Right to Constitutional Remedies, the "Heart and Soul of the Constitution." If any Fundamental Right of a citizen is violated by the government or any authority, this right empowers them to move directly to a High Court or the Supreme Court, which issues writs to protect and restore their rights.',
  },
];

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
  const [boards, setBoards] = useState<Option[]>(BUILTIN_BOARDS);
  const [grades, setGrades] = useState<Option[]>(BUILTIN_GRADES);
  const [subjects, setSubjects] = useState<Option[]>(BUILTIN_SUBJECTS);
  const [chapters, setChapters] = useState<Option[]>([BUILTIN_CHAPTER]);

  const [boardId, setBoardId] = useState('builtin-cbse');
  const [gradeId, setGradeId] = useState('builtin-8');
  const [subjectId, setSubjectId] = useState('builtin-sst');
  const [chapterId, setChapterId] = useState('builtin-ch1');

  const [cards, setCards] = useState<Card[]>(BUILTIN_CARDS);
  const [index, setIndex] = useState(0);
  const [slide, setSlide] = useState<'none' | 'left' | 'right'>('none');
  const [loading, setLoading] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);

  useEffect(() => {
    onChapterChange(
      {
        id: 'builtin-ch1',
        board_id: 'builtin-cbse',
        grade_id: 'builtin-8',
        subject_id: 'builtin-sst',
        title: BUILTIN_CHAPTER.label,
      },
      `Class 8 · Social Science · ${BUILTIN_CHAPTER.label}`,
    );
    supabase.from('boards').select('id, name').order('name').then(({ data }) => {
      if (data && data.length > 0) setBoards(data.map((b) => ({ id: b.id, label: b.name })));
    });
    supabase
      .from('grade_levels')
      .select('id, label')
      .order('sort_order')
      .then(({ data }) => {
        if (data && data.length > 0) setGrades(data.map((g) => ({ id: g.id, label: g.label })));
      });
    supabase.from('subjects').select('id, name').order('name').then(({ data }) => {
      if (data && data.length > 0) setSubjects(data.map((s) => ({ id: s.id, label: s.name })));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!boardId || !gradeId || !subjectId) {
      setChapters([]);
      return;
    }
    if (boardId === 'builtin-cbse' && gradeId === 'builtin-8' && subjectId === 'builtin-sst') {
      setChapters([BUILTIN_CHAPTER]);
            .then(({ data }) => {
        setChapters((data ?? []).map((c) => ({ id: c.id, label: c.title })));
      });
  }, [boardId, gradeId, subjectId]);

  const loadChapterCards = useCallback((id: string) => {
    if (id === 'builtin-ch1') {
      setCards(BUILTIN_CARDS);
      setIndex(0);
      setLoading(false);
      return;
    }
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

  useEffect(() => {
    if (chapter && chapter.id !== 'builtin-ch1') {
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
