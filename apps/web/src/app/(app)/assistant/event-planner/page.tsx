import type { Metadata } from "next";
import { EventPlanner } from "@/components/events/event-planner";

export const metadata: Metadata = { title: "Rencana acara" };

export default function EventPlannerPage() {
  return <EventPlanner />;
}
