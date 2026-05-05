import { ChevronLeft } from "lucide-react";
import { ReactNode } from "react";
import { useNavigate } from "react-router-dom";

const BackHeader = ({ title, to, action }: { title: string; to?: string; action?: ReactNode }) => {
  const navigate = useNavigate();
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <button
          onClick={() => (to ? navigate(to) : navigate(-1))}
          className="text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="text-xl font-bold text-foreground">{title}</h1>
      </div>
      {action}
    </div>
  );
};

export default BackHeader;
