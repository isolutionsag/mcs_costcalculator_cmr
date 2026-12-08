import type { Calculation } from "../data/types";
import type { AgentRequest } from "./proposal";

function blankPlaceholder(value: string): string {
  return /^(noch offen|ai-entwurf|ki-entwurf)$/i.test(value.trim()) ? "" : value;
}

export function agentStateFromCalculation(
  calculation: Calculation,
): AgentRequest["current"] {
  return {
    customer: blankPlaceholder(calculation.customer),
    contactPerson: calculation.contactPerson,
    projectName: blankPlaceholder(calculation.name),
    userCount: calculation.userCount ?? null,
    lines: Object.entries(calculation.lines)
      .filter(([, line]) => line.included)
      .map(([id, line]) => ({
        id,
        quantity: line.quantity,
        incidentManagement: line.incidentManagement ?? null,
        selectedOptionId: line.selectedOptionId ?? null,
      })),
  };
}
