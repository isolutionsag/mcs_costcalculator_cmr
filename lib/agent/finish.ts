import type { AgentProposal, Recognition } from "./proposal";
import {
  applyIncidentFacts,
  declinesOwnership,
  describeResult,
  ensureWanted,
  excludeNotFromUs,
  holdAmbiguous,
  keepMentioned,
  openTopics,
  sanitizeAgentProposal,
  unmatchedWants,
} from "./validate";

/** Dieselbe Nachbearbeitung wie im produktiven Aufruf. Preise setzt dieser Schritt nicht. */
export function finishProposal(
  mapped: AgentProposal,
  recognized: Recognition,
): AgentProposal {
  const mentioned = keepMentioned(mapped, recognized.wants);
  const excluded = excludeNotFromUs(mentioned, recognized.notFromUs);
  const wanted = ensureWanted(
    excluded.proposal,
    recognized.wants,
    recognized.notFromUs,
  );
  const clean = sanitizeAgentProposal(wanted);
  const incidentDeclined = [
    ...recognized.incidentDeclined,
    ...recognized.notFromUs.filter((entry) => !declinesOwnership(entry)),
  ];
  const withIncident = applyIncidentFacts(
    clean.proposal,
    recognized.incidentWants,
    incidentDeclined,
  );
  const held = holdAmbiguous(withIncident, recognized.wants);
  const questioned = new Set(held.wants);
  const missing = openTopics(
    [
      ...held.proposal.missing,
      ...recognized.unclear,
      ...unmatchedWants(recognized.wants, held.proposal.changes).filter(
        (want) => !questioned.has(want),
      ),
    ],
    held.proposal.changes,
  ).filter((item, index, all) => item && all.indexOf(item) === index);
  const questions = held.questions.filter((item) => !missing.includes(item));
  const proposal = {
    ...held.proposal,
    missing: [...missing, ...questions],
    userCount: recognized.userCount,
  };
  return {
    ...proposal,
    reply: describeResult(proposal, [...excluded.notes, ...clean.notes]),
  };
}
