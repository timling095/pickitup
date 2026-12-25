import { useMemo } from 'react';
import vocabData from './assets/processed_vocabulary.json';

export type AffixType = 'none' | 'prefix' | 'suffix';

// All pos values present in the dataset. The five user-visible filter categories
// are: verb, na_adj, i_adj, noun, other. The remaining pos values (pronoun,
// interjection, conjunction, pre_noun, counter, adverb, phrase, prefix, suffix,
// and the catch-all other) all collapse into the "other" filter bucket.
export type PosType =
  | 'verb' | 'na_adj' | 'i_adj' | 'noun'
  | 'adverb' | 'pronoun' | 'interjection' | 'conjunction'
  | 'pre_noun' | 'counter' | 'prefix' | 'suffix' | 'phrase'
  | 'other';

export interface Vocabulary {
  id: string;
  raw_term: string;
  term: string;
  reading: string;
  definition: string;
  pitch_accent: number;
  affix_type: AffixType;
  lesson_id: string;
  // Part-of-speech data sourced from the tableConvert CSVs.
  pos: PosType;
  pos_raw: string;           // Original Chinese 詞性 label, kept for traceability.
  dic_form?: string;
  dic_form_reading?: string;
  dic_form_pitch_accent?: number;
}

export const DICTIONARY = vocabData as Vocabulary[];

// Regular lessons have numeric ids ("1", "2", …). Supplementary travel lessons are
// "T1"–"T6", so they never collide with the teacher's future lesson numbers.
export function lessonLabel(lessonId: string): string {
  return /^\d/.test(lessonId) ? `L${lessonId}` : lessonId;
}

// Numeric lessons first in order, then the travel lessons in order.
export function compareLessonIds(a: string, b: string): number {
  const isTravel = (id: string) => (/^\d/.test(id) ? 0 : 1);
  return isTravel(a) - isTravel(b) || parseInt(a.replace(/\D/g, ''), 10) - parseInt(b.replace(/\D/g, ''), 10);
}

export function useVocabulary(selectedLessons: Record<string, boolean>) {
  return useMemo(() => {
    return DICTIONARY.filter(v => selectedLessons[v.lesson_id]);
  }, [selectedLessons]);
}

// The five user-visible word-type filter categories.
export type WordType = 'verb' | 'na_adj' | 'i_adj' | 'noun' | 'other';

// Maps a vocabulary entry's pos to one of the five filter buckets.
export function wordTypeOf(v: Vocabulary): WordType {
  if (v.pos === 'verb')   return 'verb';
  if (v.pos === 'na_adj') return 'na_adj';
  if (v.pos === 'i_adj')  return 'i_adj';
  if (v.pos === 'noun')   return 'noun';
  return 'other';
}

// isVerb is kept for backward compatibility (FlashcardEngine, TermsList, etc.)
// and now reads from the pos field rather than the dic_form heuristic.
export function isVerb(v: Vocabulary): boolean {
  return v.pos === 'verb';
}

// Terms Viewer "form" column labels, in the same style as the Word Type filter
// chips (short English words, hiragana prefix where the chips use one) rather
// than traditional dictionary abbreviations.
const POS_LABELS: Record<PosType, string> = {
  verb: 'Verb',
  na_adj: 'な-adj',
  i_adj: 'い-adj',
  noun: 'Noun',
  adverb: 'Adverb',
  pronoun: 'Pronoun',
  interjection: 'Interjection',
  conjunction: 'Conjunction',
  pre_noun: 'Pre-noun',
  counter: 'Counter',
  prefix: 'Prefix',
  suffix: 'Suffix',
  phrase: 'Phrase',
  other: 'Other',
};

export function posLabel(v: Vocabulary): string {
  return POS_LABELS[v.pos];
}

export function filterByWordType(vocabList: Vocabulary[], selectedWordTypes: Record<WordType, boolean>): Vocabulary[] {
  return vocabList.filter(v => selectedWordTypes[wordTypeOf(v)]);
}

// Same short English labels the Home screen's Word Type chips use, shared so every
// word-type chip in the app (Home's own scope chips, and the per-screen Word Type
// facets in TermsList.tsx/SearchSheet.tsx) reads identically.
export const WORD_TYPE_LABELS: Record<WordType, string> = {
  verb: 'Verbs',
  na_adj: 'な-adj',
  i_adj: 'い-adj',
  noun: 'Nouns',
  other: 'Others',
};

const WORD_TYPE_ORDER: WordType[] = ['verb', 'na_adj', 'i_adj', 'noun', 'other'];

// Which of the five word-type buckets actually appear in a list — the facet chips in
// TermsList/SearchSheet only ever show options relevant to what's currently in view
// (the current scope, or the current search hits) rather than always all five, since
// an option with nothing behind it isn't a filter, just clutter.
export function presentWordTypes(vocabList: Vocabulary[]): WordType[] {
  const present = new Set(vocabList.map(wordTypeOf));
  return WORD_TYPE_ORDER.filter(t => present.has(t));
}

// For verbs with a recorded dictionary (辞書形) form, swaps term/reading/pitch_accent
// over to it — everything downstream (drills, terms list) reads those three fields
// generically, so no other code needs to know which form is active.
export function applyVerbForm(vocabList: Vocabulary[], useDicForm: boolean): Vocabulary[] {
  if (!useDicForm) return vocabList;
  return vocabList.map(v => {
    if (v.dic_form === undefined || v.dic_form_reading === undefined || v.dic_form_pitch_accent === undefined) {
      return v;
    }
    return {
      ...v,
      term: v.dic_form,
      reading: v.dic_form_reading,
      pitch_accent: v.dic_form_pitch_accent
    };
  });
}
