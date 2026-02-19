import RoleGate from "@/app/components/RoleGate";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <RoleGate allow={["SUPER_ADMIN"]}>{children}</RoleGate>;
}
