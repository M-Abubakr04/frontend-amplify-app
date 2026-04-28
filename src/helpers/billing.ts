/** Human-readable label for subscription addon ids from the billing API. */
export function billingAddonLabel(id: string): string {
  const map: Record<string, string> = {
    "crm-sync-mindbody": "Mindbody Online",
    "crm-sync-motionsoft": "Motionsoft",
    "crm-sync-abc-fitness": "ABC Fitness",
    "crm-sync-club-ready": "ClubReady",
    "crm-sync-hapana": "Hapana",
    "crm-sync-club-automation": "Club Automation",
  };
  return map[id] ?? id;
}
