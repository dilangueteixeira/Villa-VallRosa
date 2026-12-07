import { notFound } from "next/navigation";
import { getWeeklyPeriod } from "@/lib/weekly-export";
import WeeklyPrintReport from "./weekly-print-report";

export const dynamic = "force-dynamic";

type PrintPageProps = { searchParams: Promise<{ week?: string }> };

export default async function WeeklyPrintPage({ searchParams }: PrintPageProps) {
  const { week = "" } = await searchParams;
  if (!getWeeklyPeriod(week)) notFound();
  return <WeeklyPrintReport week={week} />;
}
