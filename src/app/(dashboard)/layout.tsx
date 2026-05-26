import { Sidebar } from "@/components/Sidebar";
import { SessionLocker } from "@/components/SessionLocker";
import { NavigationLoadingIndicator } from "@/components/NavigationLoadingIndicator";
import { AiChatWindow } from "@/components/chat/AiChatWindow";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-background transition-colors duration-500">
      <NavigationLoadingIndicator />
      <SessionLocker />
      <Sidebar />
      <main className="flex-1 overflow-x-hidden relative">
         <div className="absolute inset-x-0 top-0 h-96 bg-gradient-to-b from-indigo-500/5 via-transparent to-transparent pointer-events-none" />
         {children}
      </main>
      <AiChatWindow />
    </div>
  );
}
