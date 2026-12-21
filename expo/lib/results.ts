export interface SurveyFigures {
  avgGeneral: number;
  avgCommunication: number;
  pctEnvironment: number;
  pctInformed: number;
  pctSpace: number;
}

/**
 * What a leader's survey says they do well and where to improve, by the portal's rules: a grade of 7 or more and
 * a "yes" share of 70% or more count as strengths.
 */
export function insights(survey: SurveyFigures): { strengths: string[]; improvements: string[] } {
  const strengths: string[] = [];
  const improvements: string[] = [];
  const sort = (good: boolean, strength: string, improvement: string) =>
    good ? strengths.push(strength) : improvements.push(improvement);
  sort(survey.avgGeneral >= 7, "Boa avaliação geral dos alunos", "Busque melhorar a percepção geral da turma sobre sua atuação");
  sort(survey.avgCommunication >= 7, "Comunicação bem avaliada", "Invista em melhorar a comunicação com a turma");
  sort(survey.pctEnvironment >= 70, "Contribui para um ambiente agradável", "Trabalhe para criar um ambiente mais acolhedor");
  sort(survey.pctInformed >= 70, "Mantém a turma bem informada", "Compartilhe mais informações sobre eventos do colégio");
  sort(survey.pctSpace >= 70, "Abre espaço para demandas dos colegas", "Crie mais oportunidades para ouvir os colegas");
  return { strengths, improvements };
}

/** The released results a leader has not been told about yet: the Home pop-up shows while there is one. */
export function unseenResults(released: string[], seen: string[]): string[] {
  return released.filter((id) => !seen.includes(id));
}
