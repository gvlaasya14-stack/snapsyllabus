import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://kvzarrchsrardlrxvmwj.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt2emFycmNoc3JhcmRscnh2bXdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzODM4OTgsImV4cCI6MjExMTk1OTg5OH0.1J7hHBdFJwogZdOUADm20uymwogm7DJ680lApsro9W8";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const supabase = createClient(supabaseUrl, supabaseAnonKey);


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
 
