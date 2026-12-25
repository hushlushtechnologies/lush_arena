import { TicketView } from "@/components/help";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <TicketView id={(await params).id} />; }
