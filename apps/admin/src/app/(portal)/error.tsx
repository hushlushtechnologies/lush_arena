"use client";
import { Button } from "@lush/ui";
import { TriangleAlert } from "lucide-react";
import { Message } from "@/components/parts";
export default function PageError({ error, reset }: { error: Error; reset: () => void }) { return <div role="alert"><Message icon={TriangleAlert} title="This page stopped working" action={<Button size="sm" onClick={reset}>Try again</Button>}>{error.message}</Message></div>; }
