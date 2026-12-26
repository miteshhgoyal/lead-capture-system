/**
 * Which Bynix link a partner's channel is given in a broker promo:
 * the partner's own link if they saved one, else ours (their sub-admin's, else the admin's).
 * A partner who saved only a referral code gets our link with their code under it.
 */
import { bynixDomains, checkBynixUrl, loadBynixNodes, resolveBynix } from "@/lib/bynix-links";

export interface BrokerLink {
  /** What replaces {broker_link}. */
  block: string;
  /** "partner" = carries the partner's own link or code. */
  source: "partner" | "team";
}

export type BrokerTeam = Awaited<ReturnType<typeof loadBynixNodes>>;

export interface BrokerPartner {
  bynixReferralLink?: string | null;
  createdByAdminId?: unknown;
}

export function brokerLinkFor(partner: BrokerPartner, team: BrokerTeam): BrokerLink | null {
  const own = partner.bynixReferralLink?.trim() ?? "";
  const domains = bynixDomains(team.adminUrl);
  // Partners type this themselves: once we know the broker's domain, only that domain is posted.
  if (/^https:\/\//i.test(own) && !/\s/.test(own) && (!domains.length || checkBynixUrl(own, domains).ok)) {
    return { block: own, source: "partner" };
  }
  const ours = resolveBynix(partner.createdByAdminId ? String(partner.createdByAdminId) : null, team.nodes, team.adminUrl);
  if (!ours) return null;
  return /^[A-Za-z0-9_-]{2,64}$/.test(own)
    ? { block: `${ours.url}\nReferral code: ${own}`, source: "partner" }
    : { block: ours.url, source: "team" };
}

export const loadBrokerTeam = loadBynixNodes;
