import { Suspense } from "react";
import RoomClient from "./RoomClient";

async function RoomPageContent({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <RoomClient code={code.toUpperCase()} />;
}

export default function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#121212] text-sm text-zinc-400">
          Loading room…
        </div>
      }
    >
      <RoomPageContent params={params} />
    </Suspense>
  );
}
