import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="md:flex">
      <Sidebar role={user.role} name={user.name} email={user.email} />
      <main className="flex-1 min-h-screen pb-20 md:pb-0">{children}</main>
      <BottomNav />
    </div>
  );
}
