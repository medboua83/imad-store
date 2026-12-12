import type { Metadata } from "next";
import { Suspense } from "react";
import LiveShopping from "./shopping";
export const metadata: Metadata = { title: "التسوق المباشر", alternates: { canonical: "/live" } };
export default function LivePage() {
  return (
    <Suspense fallback={<p role="status">تحميل البث…</p>}>
      <LiveShopping />
    </Suspense>
  );
}
