
import DashboardClient from "./dashboard-client";

// Cette page utilise un rendu classique plutôt que
// la validation de navigation instantanée.
export const instant = false;

export default function DashboardPage() {
  return <DashboardClient />;
}
