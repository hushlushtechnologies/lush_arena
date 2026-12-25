"use client";
import { Failure } from "@lush/ui";
export default function PageError({ error, reset }: { error: Error; reset: () => void }) { return <Failure title="This screen stopped working" message={error.message} retry={reset} retryLabel="Try again" />; }
