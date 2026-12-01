export type EvidenceCard = {
  title: string;
  text: string;
};

export type CaseOption = {
  id: string;
  text: string;
  origin: string;
};

export type DailyCase = {
  id: string;
  title: string;
  region: string;
  scenario: string;
  evidence: EvidenceCard[];
  options: CaseOption[];
  answer: string;
  explanation: string;
  sources: string[];
  difficulty: 1 | 2 | 3;
};

export type Reasoning = 'experience' | 'pattern' | 'logic' | 'gut';

export const REASONINGS: Reasoning[] = ['experience', 'pattern', 'logic', 'gut'];

export type PublicCase = Omit<DailyCase, 'answer' | 'explanation' | 'sources'> & {
  date: string;
};

export type ResultsPayload = {
  choice: string;
  correct: boolean;
  explanation: string;
  sources: string[];
  answer: string;
  distribution: Record<string, number>;
  totalVotes: number;
  reasons: Record<string, number>;
  streak: number;
  answeredDates: string[];
};

export type InitResponse =
  | {
      status: 'ok';
      postId: string;
      username: string;
      caseData: PublicCase;
      answered: false;
      totalVotes: number;
      serverTime: string;
    }
  | {
      status: 'ok';
      postId: string;
      username: string;
      caseData: PublicCase;
      answered: true;
      results: ResultsPayload;
      serverTime: string;
    }
  | { status: 'error'; message: string };

export type AnswerRequest = {
  caseId: string;
  choice: string;
  reasoning?: Reasoning;
};

export type AnswerResponse =
  | { status: 'ok'; results: ResultsPayload }
  | { status: 'error'; message: string };

export type ArchiveEntry = {
  id: string;
  date: string;
  title: string;
  region: string;
  answered: boolean;
  correct: boolean | null;
};

export type ArchiveResponse =
  | { status: 'ok'; entries: ArchiveEntry[] }
  | { status: 'error'; message: string };

export type RevealResponse =
  | {
      status: 'ok';
      caseData: PublicCase;
      explanation: string;
      sources: string[];
      answer: string;
      distribution: Record<string, number>;
      totalVotes: number;
    }
  | { status: 'error'; message: string };
