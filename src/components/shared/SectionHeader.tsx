import { ReactNode } from "react";

const SectionHeader = ({ title, action }: { title: string; action?: ReactNode }) => (
  <div className="flex items-center justify-between">
    <p className="text-sm font-semibold text-foreground">{title}</p>
    {action}
  </div>
);

export default SectionHeader;
