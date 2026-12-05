import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://wpcwglyotondvdginzdf.supabase.co";
const supabaseAnonKey = "sb_publishable_gP3jOT_8OuHadrOWF8DVsw_-IiEGlaO";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

1. New Tables
- `boards`: education boards (CBSE, State Board, ICSE) with a unique slug.
- `grade_levels`: class levels (Class 6 to Class 12) with a sort order.
- `subjects`: subjects (Social Science, Science, Maths, English).
- `chapters`: chapters linked to a board + class + subject.
- `cards`: short-form flashcards linked to a chapter, with a category
  ('60-Word Summary' | 'Key Date' | '5-Mark Answer'), a display title, a
  Tenglish/Hinglish body, a Simple English body, and a sort order.

2. Security
- Enable RLS on every table.
- This app has NO sign-in screen: the entire curriculum is intentionally
  shared/public, so all policies target `anon, authenticated`. Reading is
  open; writing (adding lessons/cards) is allowed so the PIN-protected
  admin tab works — the PIN gate is a convenience gate in the app UI.
- Grants: SELECT for readers, plus INSERT/UPDATE/DELETE for the admin
  forms, all to anon + authenticated.

3. Notes
- Idempotent: CREATE TABLE IF NOT EXISTS and DROP POLICY IF EXISTS.
- Cards reference chapters ON DELETE CASCADE; chapters reference
  boards/grades/subjects ON DELETE RESTRICT to protect curriculum data.
*/

CREATE TABLE IF NOT EXISTS boards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS grade_levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id uuid NOT NULL REFERENCES boards(id) ON DELETE RESTRICT,
  grade_id uuid NOT NULL REFERENCES grade_levels(id) ON DELETE RESTRICT,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  title text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id uuid NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  category text NOT NULL DEFAULT '60-Word Summary',
  title text NOT NULL,
  tenglish text NOT NULL,
  english text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chapters_scope_idx ON chapters (board_id, grade_id, subject_id);
CREATE INDEX IF NOT EXISTS cards_chapter_idx ON cards (chapter_id, sort_order);

ALTER TABLE boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE grade_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE cards ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON boards, grade_levels, subjects, chapters, cards TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON boards, grade_levels, subjects, chapters, cards TO anon, authenticated;

DROP POLICY IF EXISTS "curriculum_public_read" ON boards;
CREATE POLICY "curriculum_public_read" ON boards FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "curriculum_public_insert" ON boards;
CREATE POLICY "curriculum_public_insert" ON boards FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "curriculum_public_update" ON boards;
CREATE POLICY "curriculum_public_update" ON boards FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "curriculum_public_delete" ON boards;
CREATE POLICY "curriculum_public_delete" ON boards FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "curriculum_public_read" ON grade_levels;
CREATE POLICY "curriculum_public_read" ON grade_levels FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "curriculum_public_insert" ON grade_levels;
CREATE POLICY "curriculum_public_insert" ON grade_levels FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "curriculum_public_update" ON grade_levels;
CREATE POLICY "curriculum_public_update" ON grade_levels FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "curriculum_public_delete" ON grade_levels;
CREATE POLICY "curriculum_public_delete" ON grade_levels FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "curriculum_public_read" ON subjects;
CREATE POLICY "curriculum_public_read" ON subjects FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "curriculum_public_insert" ON subjects;
CREATE POLICY "curriculum_public_insert" ON subjects FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "curriculum_public_update" ON subjects;
CREATE POLICY "curriculum_public_update" ON subjects FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "curriculum_public_delete" ON subjects;
CREATE POLICY "curriculum_public_delete" ON subjects FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "curriculum_public_read" ON chapters;
CREATE POLICY "curriculum_public_read" ON chapters FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "curriculum_public_insert" ON chapters;
CREATE POLICY "curriculum_public_insert" ON chapters FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "curriculum_public_update" ON chapters;
CREATE POLICY "curriculum_public_update" ON chapters FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "curriculum_public_delete" ON chapters;
CREATE POLICY "curriculum_public_delete" ON chapters FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "curriculum_public_read" ON cards;
CREATE POLICY "curriculum_public_read" ON cards FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "curriculum_public_insert" ON cards;
CREATE POLICY "curriculum_public_insert" ON cards FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "curriculum_public_update" ON cards;
CREATE POLICY "curriculum_public_update" ON cards FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "curriculum_public_delete" ON cards;
CREATE POLICY "curriculum_public_delete" ON cards FOR DELETE TO anon, authenticated USING (true);
