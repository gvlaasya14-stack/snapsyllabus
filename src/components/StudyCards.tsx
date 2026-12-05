import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCcw } from 'lucide-react';
import { type Chapter, type Card, supabase } from '@/lib/supabase';

const BUILTIN_BOARDS = [
  { id: 'builtin-cbse', label: 'CBSE' },
  { id: 'builtin-state', label: 'State Board' },
  { id: 'builtin-icse', label: 'ICSE' },
];
const BUILTIN_GRADES = [
  { id: 'builtin-8', label: 'Class 8' },
  { id: 'builtin-9', label: 'Class 9' },
  { id: 'builtin-10', label: 'Class 10' },
];
const BUILTIN_SUBJECTS = [
  { id: 'builtin-sst', label: 'Social Science' },
  { id: 'builtin-sci', label: 'Science' },
  { id: 'builtin-math', label: 'Maths' },
  { id: 'builtin-eng', label: 'English' },
];
const BUILTIN_CHAPTER = { id: 'builtin-ch1', label: 'The Indian Constitution: Rights & Duties' };

const BUILTIN_CARDS: Card[] = [
  {
    id: 'c1', chapter_id: 'builtin-ch1', category: '60-Word Summary', sort_order: 1,
    title: 'Why Constitution Matters',
    tenglish: 'Oka country ni properly run cheyadaniki kaavalsina basic rules and ideals anni oka book lo unte daanine Constitution antaru. Idi mana society fundamental nature ni define chestundi. Leaders vaalla power ni misuse cheyakunda limit chestundi, minority groups ni majority domination nundi save chestundi, and prathi citizen ki equal rights and justice guarantee chestundi.',
    english: 'A Constitution is a written set of fundamental rules and ideals that defines how a country is governed. It shapes the basic nature of our society, limits the power of elected leaders so they cannot misuse authority, protects minority communities from domination by the majority, and guarantees equal rights and justice to every citizen.',
  },
  {
    id: 'c2', chapter_id: 'builtin-ch1', category: 'Key Date', sort_order: 2,
    title: '26 November 1949 & 26 January 1950',
    tenglish: '1946 lo form ayina Constituent Assembly lo 300 members three years kashtapadi Indian Constitution ni draft chesaru. Drafting Committee Chairman Dr. B.R. Ambedkar gaari leadership lo 26 November 1949 na Constitution ni officially adopt chesaru, and 26 January 1950 (Republic Day) nundi India anta full ga implement cheyadam start ayyindi.',
    english: 'Formed in 1946, the Constituent Assembly of 300 members worked for nearly three years to draft our Constitution. Under the leadership of Drafting Committee Chairman Dr. B.R. Ambedkar, it was officially adopted on 26 November 1949 and came into full effect across India on 26 January 1950, which we celebrate as Republic Day.',
  },
  {
    id: 'c3', chapter_id: 'builtin-ch1', category: '60-Word Summary', sort_order: 3,
    title: '6 Fundamental Rights',
    tenglish: 'Indian Constitution Part III lo prathi citizen ki 6 Fundamental Rights ichindi, vaatiki "Conscience of the Constitution" ani peru. Avi: Right to Equality, Right to Freedom, Right against Exploitation, Right to Freedom of Religion, Cultural and Educational Rights, and Right to Constitutional Remedies. Evi citizens ni state arbitrary power nundi protect chestayi.',
    english: 'Part III of the Indian Constitution guarantees six Fundamental Rights to every citizen, often called the "Conscience of the Constitution." These are the Right to Equality, Right to Freedom, Right against Exploitation, Right to Freedom of Religion, Cultural and Educational Rights, and Right to Constitutional Remedies. They protect citizens against arbitrary state power.',
  },
  {
    id: 'c4', chapter_id: 'builtin-ch1', category: '60-Word Summary', sort_order: 4,
    title: 'Fundamental Duties',
    tenglish: '1976 lo 42nd Amendment dwara Article 51A lo Fundamental Duties add chesaru, tarvata Right to Education duty tho total 11 ayyayi. Rights enjoy cheyadam tho paatu citizens National Flag and Anthem ni respect cheyali, freedom struggle ideals follow avvali, public property damage cheyakunda kaapadali, and forests, rivers, wildlife lanti environment ni protect cheyali.',
    english: "Added to Article 51A by the 42nd Amendment in 1976 and later expanded to eleven, Fundamental Duties remind citizens of their responsibilities toward the nation. Every citizen must respect the National Flag and Anthem, uphold India's unity, protect public property from violence, safeguard our natural environment, and provide education to children aged six to fourteen.",
  },
  {
    id: 'c5', chapter_id: 'builtin-ch1', category: '5-Mark Answer', sort_order: 5,
    title: 'Key Features of Indian Constitution',
    tenglish: 'Indian Constitution lo five main features unnay. First, Federalism—ante Centre and State governments madhya powers divide avvadam. Second, Parliamentary Form of Government—people vote vesi representatives ni elect chestaru. Third, Separation of Powers—Legislature, Executive, and Judiciary madhya checks and balances. Fourth, Fundamental Rights. Fifth, Secularism—state ee okka religion ni promote cheyakunda anni religions ni equal ga chustundi.',
    english: 'The Indian Constitution has five key features: Federalism, which divides power between the Centre and States; a Parliamentary Form of Government elected through universal adult suffrage; Separation of Powers among the Legislature, Executive, and Judiciary to prevent misuse of authority; Fundamental Rights protecting citizens; and Secularism, ensuring the state treats all religions equally.',
  },
  {
    id: 'c6', chapter_id: 'builtin-ch1', category: '5-Mark Answer', sort_order: 6,
    title: 'Right to Constitutional Remedies',
    tenglish: 'Dr. B.R. Ambedkar gaaru Article 32 (Right to Constitutional Remedies) ni "Heart and Soul of the Constitution" ani chepparu. Mana Fundamental Rights lo edaina okati government or evaraina violate cheste, ee right dwara manam direct ga High Court leda Supreme Court ki vellachu. Courts habeas corpus, mandamus lanti writs issue chesi mana rights ni restore chestayi.',
    english: 'Dr. B.R. Ambedkar called Article 32, the Right to Constitutional Remedies, the "Heart and Soul of the Constitution." If any Fundamental Right of a citizen is violated by the government or any authority, this right empowers them to move directly to a High Court or the Supreme Court, which issues writs to protect and restore their rights.',
  },
];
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
    
