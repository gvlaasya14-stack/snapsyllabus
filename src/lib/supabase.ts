import { createClient } from '@supabase/supabase-js';

const projectRef = 'wpcwglyotondvdginzdf';
const supabaseUrl = 'https://' + 'wpcwglyotondvdginzdf' + '.supabase.co';
const supabaseAnonKey = 'sb_publishable_gP3jOT_8OuHadrOWF8DVsw_-IiEGlaO';



export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Board = {
  id: string;
  name: string;
  slug: string;
};

export type GradeLevel = {
  id: string;
  label: string;
  sort_order: number;
};

export type Subject = {
  id: string;
  name: string;
};

export type Chapter = {
  id: string;
  board_id: string;
  grade_id: string;
  subject_id: string;
  title: string;
};

export type Card = {
  id: string;
  chapter_id: string;
  category: string;
  title: string;
  tenglish: string;
  english: string;
  sort_order: number;
};
  
