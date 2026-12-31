import { Link } from "@tanstack/react-router";
import { FlaskConical } from "lucide-react";

export function Logo({ to = "/" }: { to?: "/" | "/dashboard" }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 font-semibold text-foreground">
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-soft">
        <FlaskConical className="size-5" />
      </span>
      <span className="leading-tight">
        AI Lab Report <span className="text-primary">Explainer</span>
      </span>
    </Link>
  );
}
