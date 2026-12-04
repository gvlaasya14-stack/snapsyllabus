import { useEffect, useState } from 'react';
import { Check, Lock, Plus, ShieldCheck, Trash2, Unlock } from 'lucide-react';
import { type Card, supabase } from '@/lib/supabase';

const PIN_STORAGE = 'snapsyllabus.adminPin';
const SESSION_STORAGE = 'snapsyllabus.adminUnlocked';
const DEFAULT_PIN = '1234';

type Option = { id: string; label: string };

function loadPin(): string {
  try {
    return localStorage.getItem(PIN_STORAGE) ?? DEFAULT_PIN;
  } catch {
    return DEFAULT_PIN;
  }
}

export default function AddNotes() {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem(SESSION_STORAGE) === '1',
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [showPinChange, setShowPinChange] = useState(false);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinMessage, setPinMessage] = useState('');

  const [boards, setBoards] = useState<Option[]>([]);
  const [grades, setGrades] = useState<Option[]>([]);
  const [subjects, setSubjects] = useState<Option[]>([]);
  const [chapters, setChapters] = useState<Option[]>([]);

  const [boardId, setBoardId] = useState('');
  const [gradeId, setGradeId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');

  const [newBoard, setNewBoard] = useState('');
  const [newGrade, setNewGrade] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newChapter, setNewChapter] = useState('');

  const [category, setCategory] = useState('60-Word Summary');
  const [cardTitle, setCardTitle] = useState('');
  const [tenglish, setTenglish] = useState('');
  const [english, setEnglish] = useState('');
  const [chapterCards, setChapterCards] = useState<Card[]>([]);
  const [saveMsg, setSaveMsg] = useState('');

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

  const loadChapterCards = (id: string) => {
    if (!id) {
      setChapterCards([]);
      return;
    }
    supabase
      .from('cards')
      .select('*')
      .eq('chapter_id', id)
      .order('sort_order')
      .then(({ data }) => setChapterCards(data ?? []));
  };

  const tryUnlock = () => {
    if (pinInput === loadPin()) {
      sessionStorage.setItem(SESSION_STORAGE, '1');
      setUnlocked(true);
      setPinError('');
      setPinInput('');
    } else {
      setPinError('Wrong PIN. Try again.');
    }
  };

  const changePin = () => {
    if (currentPin !== loadPin()) {
      setPinMessage('Current PIN is incorrect.');
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      setPinMessage('New PIN must be exactly 4 digits.');
      return;
    }
    try {
      localStorage.setItem(PIN_STORAGE, newPin);
    } catch {
      setPinMessage('Could not save the new PIN on this device.');
      return;
    }
    setPinMessage('PIN updated.');
    setCurrentPin('');
    setNewPin('');
    setShowPinChange(false);
  };

  const flash = (msg: string) => {
    setSaveMsg(msg);
    setTimeout(() => setSaveMsg(''), 2500);
  };

  const addBoard = async () => {
    const name = newBoard.trim();
    if (!name) return;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const { error } = await supabase.from('boards').insert({ name, slug });
    if (error) {
      flash(error.message.includes('duplicate') ? 'That board already exists.' : `Error: ${error.message}`);
      return;
    }
    setNewBoard('');
    flash(`Board "${name}" added.`);
    supabase.from('boards').select('id, name').order('name').then(({ data }) => {
      setBoards((data ?? []).map((b) => ({ id: b.id, label: b.name })));
    });
  };

  const addGrade = async () => {
    const label = newGrade.trim();
    if (!label) return;
    const { error } = await supabase.from('grade_levels').insert({ label, sort_order: parseInt(label.replace(/\D/g, ''), 10) || 0 });
    if (error) {
      flash(error.message.includes('duplicate') ? 'That class already exists.' : `Error: ${error.message}`);
      return;
    }
    setNewGrade('');
    flash(`Class "${label}" added.`);
    supabase.from('grade_levels').select('id, label').order('sort_order').then(({ data }) => {
      setGrades((data ?? []).map((g) => ({ id: g.id, label: g.label })));
    });
  };

  const addSubject = async () => {
    const name = newSubject.trim();
    if (!name) return;
    const { error } = await supabase.from('subjects').insert({ name });
    if (error) {
      flash(error.message.includes('duplicate') ? 'That subject already exists.' : `Error: ${error.message}`);
      return;
    }
    setNewSubject('');
    flash(`Subject "${name}" added.`);
    supabase.from('subjects').select('id, name').order('name').then(({ data }) => {
      setSubjects((data ?? []).map((s) => ({ id: s.id, label: s.name })));
    });
  };

  const addChapter = async () => {
    const title = newChapter.trim();
    if (!title || !boardId || !gradeId || !subjectId) {
      flash('Pick board, class, and subject first, then type the chapter name.');
      return;
    }
    const { error } = await supabase
      .from('chapters')
      .insert({ board_id: boardId, grade_id: gradeId, subject_id: subjectId, title });
    if (error) {
      flash(`Error: ${error.message}`);
      return;
    }
    setNewChapter('');
    flash(`Chapter "${title}" added.`);
    const { data } = await supabase
      .from('chapters')
      .select('id, title')
      .eq('board_id', boardId)
      .eq('grade_id', gradeId)
      .eq('subject_id', subjectId)
      .order('title');
    setChapters((data ?? []).map((c) => ({ id: c.id, label: c.title })));
  };

  const addCard = async () => {
    if (!chapterId || !cardTitle.trim() || !tenglish.trim() || !english.trim()) {
      flash('Fill in the card title, Tenglish text, and English text.');
      return;
    }
    const { error } = await supabase.from('cards').insert({
      chapter_id: chapterId,
      category,
      title: cardTitle.trim(),
      tenglish: tenglish.trim(),
      english: english.trim(),
      sort_order: chapterCards.length + 1,
    });
    if (error) {
      flash(`Error: ${error.message}`);
      return;
    }
    setCardTitle('');
    setTenglish('');
    setEnglish('');
    flash('Card added.');
    loadChapterCards(chapterId);
  };

  const deleteCard = async (id: string) => {
    const { error } = await supabase.from('cards').delete().eq('id', id);
    if (error) {
      flash(`Error: ${error.message}`);
      return;
    }
    loadChapterCards(chapterId);
  };

  if (!unlocked) {
    return (
      <div className="card-surface mx-auto mt-6 flex max-w-xs flex-col items-center gap-4 p-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#00F0FF]/10">
          <Lock className="h-6 w-6 text-[#00F0FF]" />
        </span>
        <div>
          <h2 className="text-base font-semibold">Admin Access</h2>
          <p className="mt-1 text-xs text-white/50">
            Only the founder can add or edit official lessons. Enter the 4-digit PIN.
          </p>
        </div>
        <input
          value={pinInput}
          onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
          onKeyDown={(e) => e.key === 'Enter' && tryUnlock()}
          inputMode="numeric"
          type="password"
          placeholder="••••"
          className="field-input text-center text-lg tracking-[0.5em]"
        />
        {pinError && <p className="text-xs text-red-400">{pinError}</p>}
        <button onClick={tryUnlock} disabled={pinInput.length !== 4} className="btn-cyan w-full">
          <Unlock className="h-4 w-4" /> Unlock
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-emerald-300">
          <ShieldCheck className="h-4 w-4" /> Admin unlocked
        </div>
        <button
          onClick={() => { sessionStorage.removeItem(SESSION_STORAGE); setUnlocked(false); }}
          className="text-xs text-white/50 underline underline-offset-2"
        >
          Lock again
        </button>
      </div>

      {saveMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#00F0FF]/30 bg-[#00F0FF]/5 px-3 py-2 text-xs text-[#00F0FF]">
          <Check className="h-3.5 w-3.5 shrink-0" /> {saveMsg}
        </div>
      )}

      <div className="card-surface p-4">
        <h3 className="mb-3 text-sm font-semibold text-white/80">Change Admin PIN</h3>
        {showPinChange ? (
          <div className="flex flex-col gap-2">
            <input
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              type="password"
              inputMode="numeric"
              placeholder="Current PIN"
              className="field-input"
            />
            <input
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              type="password"
              inputMode="numeric"
              placeholder="New 4-digit PIN"
              className="field-input"
            />
            {pinMessage && <p className="text-xs text-white/60">{pinMessage}</p>}
            <div className="flex gap-2">
              <button onClick={changePin} className="btn-cyan flex-1">Save PIN</button>
              <button
                onClick={() => { setShowPinChange(false); setPinMessage(''); }}
                className="flex-1 rounded-xl border border-white/10 px-4 py-3 text-sm text-white/70"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowPinChange(true)}
            className="rounded-xl border border-white/10 px-4 py-2 text-xs text-white/70"
          >
            Change PIN
          </button>
        )}
      </div>

      <div className="card-surface p-4">
        <h3 className="mb-3 text-sm font-semibold text-white/80">Add Board / Class / Subject</h3>
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              value={newBoard}
              onChange={(e) => setNewBoard(e.target.value)}
              placeholder="New board name (e.g. IB)"
              className="field-input flex-1"
            />
            <button onClick={() => void addBoard()} className="btn-cyan h-[46px] w-[46px] flex-none p-0" aria-label="Add board">
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="flex gap-2">
            <input
              value={newGrade}
              onChange={(e) => setNewGrade(e.target.value)}
              placeholder="New class (e.g. Class 13)"
              className="field-input flex-1"
            />
            <button onClick={() => void addGrade()} className="btn-cyan h-[46px] w-[46px] flex-none p-0" aria-label="Add class">
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="flex gap-2">
            <input
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="New subject (e.g. Hindi)"
              className="field-input flex-1"
            />
            <button onClick={() => void addSubject()} className="btn-cyan h-[46px] w-[46px] flex-none p-0" aria-label="Add subject">
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="card-surface p-4">
        <h3 className="mb-3 text-sm font-semibold text-white/80">Add Chapter</h3>
        <div className="grid grid-cols-3 gap-2">
          <select value={boardId} onChange={(e) => { setBoardId(e.target.value); setChapterId(''); }} className="field-select">
            <option value="">Board</option>
            {boards.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
          </select>
          <select value={gradeId} onChange={(e) => { setGradeId(e.target.value); setChapterId(''); }} className="field-select">
            <option value="">Class</option>
            {grades.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>
          <select value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setChapterId(''); }} className="field-select">
            <option value="">Subject</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
        <div className="mt-2 flex gap-2">
          <input
            value={newChapter}
            onChange={(e) => setNewChapter(e.target.value)}
            placeholder="Chapter title"
            className="field-input flex-1"
          />
          <button onClick={() => void addChapter()} className="btn-cyan h-[46px] w-[46px] flex-none p-0" aria-label="Add chapter">
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="card-surface p-4">
        <h3 className="mb-3 text-sm font-semibold text-white/80">Add Card</h3>
        <select
          value={chapterId}
          onChange={(e) => { setChapterId(e.target.value); loadChapterCards(e.target.value); }}
          className="field-select mb-2"
        >
          <option value="">Pick chapter</option>
          {chapters.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <div className="mb-2 flex gap-2">
          {['60-Word Summary', 'Key Date', '5-Mark Answer'].map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`flex-1 rounded-full border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                category === c
                  ? 'border-[#00F0FF] bg-[#00F0FF]/15 text-[#00F0FF]'
                  : 'border-white/10 text-white/50'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <input
          value={cardTitle}
          onChange={(e) => setCardTitle(e.target.value)}
          placeholder="Card title (e.g. 26 November 1949)"
          className="field-input mb-2"
        />
        <textarea
          value={tenglish}
          onChange={(e) => setTenglish(e.target.value)}
          placeholder="Tenglish / Hinglish text"
          rows={4}
          className="field-input mb-2 resize-none"
        />
        <textarea
          value={english}
          onChange={(e) => setEnglish(e.target.value)}
          placeholder="Simple English text"
          rows={4}
          className="field-input mb-2 resize-none"
        />
        <button onClick={() => void addCard()} className="btn-cyan w-full">
          <Plus className="h-4 w-4" /> Add card
        </button>
      </div>

      {chapterCards.length > 0 && (
        <div className="card-surface p-4">
          <h3 className="mb-3 text-sm font-semibold text-white/80">
            Cards in this chapter ({chapterCards.length})
          </h3>
          <div className="flex flex-col gap-2">
            {chapterCards.map((c) => (
              <div key={c.id} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-white/85">{c.title}</p>
                  <p className="text-[11px] text-white/40">{c.category}</p>
                </div>
                <button
                  onClick={() => void deleteCard(c.id)}
                  className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-white/40 transition-colors hover:text-red-400"
                  aria-label={`Delete ${c.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
