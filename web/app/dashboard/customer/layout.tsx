import RoleGate from "@/app/components/RoleGate";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return <RoleGate allow={["CUSTOMER"]}>{children}</RoleGate>;
}
