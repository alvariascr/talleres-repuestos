import RoleGate from "@/app/components/RoleGate";

export default function WorkshopLayout({ children }: { children: React.ReactNode }) {
  return <RoleGate allow={["WORKSHOP"]}>{children}</RoleGate>;
}
