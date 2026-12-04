import { defineChapter } from '@/lib/chapter'

export default defineChapter({
  part: 1,
  title: 'Sampling, aliasing and signal preparation',
  micro: 'Turning continuous signals into samples without losing the phenomenon.',
  viz: 'sampling',
  sections: ['Sampling rate', 'Nyquist', 'Aliasing', 'Filters', 'Referencing and preprocessing'],
})
