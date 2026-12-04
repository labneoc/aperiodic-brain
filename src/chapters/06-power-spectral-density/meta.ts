import { defineChapter } from '@/lib/chapter'

export default defineChapter({
  part: 1,
  title: 'Power spectral density',
  micro: 'How much power exists at each frequency.',
  viz: 'psd',
  sections: ['From amplitude to power', 'Periodogram', 'Welch method', 'Units and scales', 'Reading a PSD'],
})
