import { defineChapter } from '@/lib/chapter'

// Copy this folder to src/chapters/NN-your-slug/ (NN = two-digit chapter number).
// Everything here appears on the home page, chapter list, search and navigation.
export default defineChapter({
  part: 1, // 1 Fundamentals · 2 Aperiodic Core · 3 Advanced Neurophysiology
  title: 'Chapter title',
  micro: 'One line that describes the chapter.',
  viz: 'waveform', // small illustration: see VizKey in src/lib/chapter.ts
  sections: ['First section', 'Second section', 'Third section'],
  summary: 'A two-sentence introduction shown under the chapter title.',
  readTime: '≈ 15 min · 1 interaction',
  authors: ['Your Name'],
  published: false, // set to true when the chapter is ready for readers
})
