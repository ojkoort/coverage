export type AlertDecisionInput = {
  askedAt: Date;
  now: Date;
  slaMinutes: number;
  firstResponseAt: Date | null;
  alertedAt: Date | null;
  alertsEnabled: boolean;
};

export function shouldPostSlaAlert(input: AlertDecisionInput): boolean {
  if (!input.alertsEnabled) return false;
  if (input.alertedAt) return false;
  if (input.firstResponseAt) return false;
  if (input.slaMinutes <= 0) return false;
  const deadline = input.askedAt.getTime() + input.slaMinutes * 60_000;
  return input.now.getTime() >= deadline;
}

export function claimAlertSlot(alertedAt: Date | null): "claim" | "skip" {
  return alertedAt ? "skip" : "claim";
}

export function slaDeadline(askedAt: Date, slaMinutes: number): Date {
  return new Date(askedAt.getTime() + slaMinutes * 60_000);
}
