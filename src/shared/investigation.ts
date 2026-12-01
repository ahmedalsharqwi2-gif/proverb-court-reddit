export interface InvestigationCase {
  id: string;
  questionBudget: number;
  evidenceIds: readonly string[];
  questionIds: readonly string[];
  decisiveEvidenceIds: readonly string[];
  decisiveQuestionIds: readonly string[];
  correctVerdictId: string;
  correctReasonId: string;
}
export interface InvestigationAttempt {
  evidenceIds: readonly string[];
  questionIds: readonly string[];
  verdictId: string;
  reasonId: string;
}
export function scoreInvestigation(c: InvestigationCase, a: InvestigationAttempt) {
  const evidence = new Set(a.evidenceIds);
  const questions = new Set(a.questionIds);
  if (evidence.size !== a.evidenceIds.length || questions.size !== a.questionIds.length ||
      questions.size > c.questionBudget ||
      [...evidence].some(id => !c.evidenceIds.includes(id)) ||
      [...questions].some(id => !c.questionIds.includes(id))) {
    throw new Error("Invalid investigation attempt");
  }
  const decisive = c.decisiveEvidenceIds.length + c.decisiveQuestionIds.length;
  const found = c.decisiveEvidenceIds.filter(id => evidence.has(id)).length +
    c.decisiveQuestionIds.filter(id => questions.has(id)).length;
  const verdictCorrect = a.verdictId === c.correctVerdictId;
  const reasonCorrect = a.reasonId === c.correctReasonId;
  const score = (verdictCorrect ? 50 : 0) + (reasonCorrect ? 30 : 0) +
    (decisive ? Math.round(20 * found / decisive) : 0);
  return { score, verdictCorrect, reasonCorrect, decisiveFound: found, decisiveTotal: decisive };
}
