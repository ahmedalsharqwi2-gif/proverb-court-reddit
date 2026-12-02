/** Book of Wisdom: client-safe payload contract. The server builds this per player.
 *  A MISSING page carries no content: no title, no theme, no wording, no case id.
 *  The client renders its own "Missing page" label for status 'missing'. */

export type Mastery = 'discovered' | 'understood' | 'applied';

export type BookPage = {
  id: string;
  caseId: string;
  title: string;
  status: 'missing' | 'recovered';
  chapter: string;
  theme: string;
  mastery?: Mastery;
  original?: string;
  language?: string;
  translation?: string;
  meaning?: string;
  learned?: string;
  context?: string;
  sources?: { title: string; url: string }[];
  recoveredAt?: string;
  relatedIds?: string[];
};

export type BookView = {
  chapters: { id: string; name: string; pages: BookPage[] }[];
  themes: string[];
  progress: { recovered: number; total: number };
};

/** The Book is a fictional storytelling device, never a real artifact (campaign spec, book.rule). */
export const BOOK_NAME = 'The Book of Wisdom';
