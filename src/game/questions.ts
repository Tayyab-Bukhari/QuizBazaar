import general from '@/data/questions/general.json';
import islamic from '@/data/questions/islamic.json';
import pakistan from '@/data/questions/pakistan.json';
import science from '@/data/questions/science.json';
import sports from '@/data/questions/sports.json';
import geography from '@/data/questions/geography.json';
import movies from '@/data/questions/movies.json';
import math from '@/data/questions/math.json';
import type { Category, CategoryId, Question } from './types';

export const CATEGORIES: Category[] = [
  { id: 'general', name: 'General Knowledge', emoji: '🧠', color: '#F2762E' },
  { id: 'islamic', name: 'Islamic Studies', emoji: '🕌', color: '#0F6E75' },
  { id: 'pakistan', name: 'Pakistan', emoji: '🇵🇰', color: '#2E9E5B' },
  { id: 'science', name: 'Science', emoji: '🔬', color: '#7B4FD8' },
  { id: 'sports', name: 'Cricket & Sports', emoji: '🏏', color: '#D6453D' },
  { id: 'geography', name: 'Geography', emoji: '🌍', color: '#2D7FD3' },
  { id: 'movies', name: 'Movies & Entertainment', emoji: '🎬', color: '#C2398F' },
  { id: 'math', name: 'Math Puzzles', emoji: '➗', color: '#C98A00' },
];

export const QUESTION_BANK: Record<CategoryId, Question[]> = {
  general, islamic, pakistan, science, sports, geography, movies, math,
};

export const getCategory = (id: string): Category | undefined =>
  CATEGORIES.find((c) => c.id === id);

export const isCategoryId = (id: string): id is CategoryId => getCategory(id) !== undefined;
