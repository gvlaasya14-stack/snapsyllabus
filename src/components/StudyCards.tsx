import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCcw } from 'lucide-react';
import { type Chapter, type Card, supabase } from '@/lib/supabase';

type LangMode = 'tenglish' | 'english';
type Option = { id: string; label: string };

interface StudyCardsProps {
  chapter: Chapter | null;
  onChapterChange: (next: Chapter | null, label: string) => void;
}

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

export function StudyCards({ chapter, onChapterChange }: StudyCardsProps) {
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
    if (chapter) {
      setChapterId(chapter.id);
      if (chapter.board_id) setBoardId(chapter.board_id);
      if (chapter.grade_level_id) setGradeId(chapter.grade_level_id);
      if (chapter.subject_id) setSubjectId(chapter.subject_id);
    }
  }, [chapter]);

  useEffect(() => {
    async function loadFilters() {
      const [bRes, gRes, sRes] = await Promise.all([
        supabase.from('boards').select('id, name'),
        supabase.from('grade_levels').select('id, label'),
        supabase.from('subjects').select('id, name'),
      ]);

      if (bRes.data?.length) {
        setBoards(bRes.data.map((b) => ({ id: b.id, label: b.name })));
      }
      if (gRes.data?.length) {
        setGrades(gRes.data.map((g) => ({ id: g.id, label: g.label })));
      }
      if (sRes.data?.length) {
        setSubjects(sRes.data.map((s) => ({ id: s.id, label: s.name })));
      }
    }
    loadFilters();
  }, []);

  useEffect(() => {
    if (
      boardId.startsWith('builtin-') ||
      gradeId.startsWith('builtin-') ||
      subjectId.startsWith('builtin-')
    ) {
      setChapters([BUILTIN_CHAPTER]);
      setChapterId(BUILTIN_CHAPTER.id);
      return;
    }

    async function loadChapters() {
      const { data } = await supabase
        .from('chapters')
        .select('*')
        .eq('board_id', boardId)
        .eq('grade_level_id', gradeId)
        .eq('subject_id', subjectId);

      if (data && data.length > 0) {
        const mapped = data.map((c) => ({ id: c.id, label: c.title }));
        setChapters(mapped);
        const first = data[0] as Chapter;
        setChapterId(first.id);
        const gradeLabel = grades.find((g) => g.id === gradeId)?.label ?? '';
        const subjLabel = subjects.find((s) => s.id === subjectId)?.label ?? '';
        onChapterChange(first, `${gradeLabel} · ${subjLabel} · ${first.title}`);
      } else {
        setChapters([]);
        setChapterId('');
        onChapterChange(null, 'No chapters found');
      }
    }

    loadChapters();
  }, [boardId, gradeId, subjectId, grades, subjects, onChapterChange]);

  useEffect(() => {
    if (!chapterId || chapterId === 'builtin-ch1') {
      setCards(BUILTIN_CARDS);
      setIndex(0);
      return;
    }

    async function loadCards() {
      setLoading(true);
      const { data } = await supabase
        .from('cards')
        .select('*')
        .eq('chapter_id', chapterId)
        .order('sort_order', { ascending: true });

      setCards(data && data.length > 0 ? (data as Card[]) : []);
      setIndex(0);
      setLoading(false);
    }

    loadCards();
  }, [chapterId]);

  const goNext = useCallback(() => {
    if (cards.length <= 1) return;
    setSlide('left');
    setTimeout(() => {
      setIndex((prev) => (prev + 1) % cards.length);
      setSlide('none');
    }, 150);
  }, [cards.length]);

  const goPrev = useCallback(() => {
    if (cards.length <= 1) return;
    setSlide('right');
    setTimeout(() => {
      setIndex((prev) => (prev - 1 + cards.length) % cards.length);
      setSlide('none');
    }, 150);
  }, [cards.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const diff = touchStart - e.changedTouches[0].clientX;
    if (diff > 45) goNext();
    if (diff < -45) goPrev();
    setTouchStart(null);
  };

  const currentCard = cards[index];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-2">
        <select
          value={boardId}
          onChange={(e) => setBoardId(e.target.value)}
          className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-white focus:border-[#00F0FF] focus:outline-none"
          aria-label="Board"
        >
          {boards.map((b) => (
            <option key={b.id} value={b.id} className="bg-[#0A0A0A]">
              {b.label}
            </option>
          ))}
        </select>

        <select
          value={gradeId}
          onChange={(e) => setGradeId(e.target.value)}
          className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-white focus:border-[#00F0FF] focus:outline-none"
          aria-label="Class"
        >
          {grades.map((g) => (
            <option key={g.id} value={g.id} className="bg-[#0A0A0A]">
              {g.label}
            </option>
          ))}
        </select>

        <select
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-white focus:border-[#00F0FF] focus:outline-none"
          aria-label="Subject"
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id} className="bg-[#0A0A0A]">
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <select
          value={chapterId}
          onChange={(e) => setChapterId(e.target.value)}
          className="min-w-0 flex-1 truncate rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white focus:border-[#00F0FF] focus:outline-none"
          aria-label="Chapter"
        >
          {chapters.length === 0 ? (
            <option value="" className="bg-[#0A0A0A]">
              No chapters available
            </option>
          ) : (
            chapters.map((c) => (
              <option key={c.id} value={c.id} className="bg-[#0A0A0A]">
                {c.label}
              </option>
            ))
          )}
        </select>

        <div className="flex shrink-0 rounded-xl border border-white/10 bg-white/5 p-0.5 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setLang('tenglish')}
            className={`rounded-lg px-2.5 py-1.5 transition-colors ${
              lang === 'tenglish'
                ? 'bg-[#00F0FF] font-semibold text-black'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Tenglish
          </button>
          <button
            type="button"
            onClick={() => setLang('english')}
            className={`rounded-lg px-2.5 py-1.5 transition-colors ${
              lang === 'english'
                ? 'bg-[#00F0FF] text-black font-semibold'
                : 'text-white/60 hover:text-white'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex h-72 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-xs text-white/50">
          Loading study cards…
        </div>
      ) : !currentCard ? (
        <div className="flex h-72 flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center text-xs text-white/50">
          <p>No study cards found for this chapter yet.</p>
          <p className="text-white/40">Try switching to CBSE · Class 8 · Social Science.</p>
        </div>
      ) : (
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={`card-surface relative flex min-h-[300px] flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition-all duration-150 ${
            slide === 'left'
              ? '-translate-x-2 opacity-50'
              : slide === 'right'
                ? 'translate-x-2 opacity-50'
                : 'translate-x-0 opacity-100'
          }`}
        >
          <div>
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-full bg-[#00F0FF]/10 px-2.5 py-1 text-[11px] font-medium text-[#00F0FF]">
                {currentCard.category}
              </span>
              <span className="text-xs font-medium text-white/40">
                {index + 1} / {cards.length}
              </span>
            </div>

            <h2 className="mb-3 text-lg font-bold leading-snug text-white">
              {currentCard.title}
            </h2>

            <p className="text-sm leading-relaxed text-white/80">
              {lang === 'tenglish' ? currentCard.tenglish : currentCard.english}
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={goPrev}
              className="flex items-center gap-1 rounded-xl border border-white/10 px-3 py-1.5 text-xs font-medium text-white/70 transition-colors hover:border-[#00F0FF]/40 hover:text-[#00F0FF]"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </button>

            <button
              type="button"
              onClick={() => setIndex(0)}
              className="flex items-center gap-1 text-[11px] text-white/40 hover:text-white/70"
              aria-label="Restart deck"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              Reset
            </button>

            <button
              type="button"
              onClick={goNext}
              className="flex items-center gap-1 rounded-xl bg-[#00F0FF]/10 px-3 py-1.5 text-xs font-medium text-[#00F0FF] transition-colors hover:bg-[#00F0FF]/20"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
