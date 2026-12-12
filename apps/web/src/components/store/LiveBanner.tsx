"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { readLive } from "@/lib/live-shopping";
import "../../../app/live/live.css";
export function LiveBanner() {
  const { data, isError } = useQuery({
    queryKey: ["active-live"],
    queryFn: ({ signal }) => readLive(undefined, signal),
    staleTime: 15000,
    refetchInterval: 15000,
    retry: false,
  });
  if (!data || data.status !== "LIVE" || isError) return null;
  return (
    <Link className="live-banner" href={`/live?session=${data.id}`}>
      ● {data.title} — انضموا إلى التسوق المباشر ←
    </Link>
  );
}
