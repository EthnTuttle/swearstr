import {
  RegExpMatcher,
  englishDataset,
  englishRecommendedTransformers,
} from 'obscenity'
import type { ProfanityMatch } from '../types.js'

const matcher = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
})

export function checkProfanity(text: string): ProfanityMatch | null {
  const matches = matcher.getAllMatches(text, true)
  if (matches.length === 0) return null

  const match = matches[0]
  const payload = englishDataset.getPayloadWithPhraseMetadata(match)

  const word = payload?.phraseMetadata?.originalWord
    ?? text.slice(match.startIndex, match.endIndex + 1)

  return {
    word,
    startIndex: match.startIndex,
    endIndex: match.endIndex,
  }
}

export function hasProfanity(text: string): boolean {
  return matcher.hasMatch(text)
}

export function censorDetectedWord(word: string): string {
  if (word.length <= 2) return '***'
  return word[0] + '*'.repeat(word.length - 2) + word[word.length - 1]
}
