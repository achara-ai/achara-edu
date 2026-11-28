import AppLayout from "@/components/layout/AppLayout";
import GreenAchara from "@/components/green/GreenAchara";
import { Link } from "react-router-dom";

export default function GreenPage() {
  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto p-5 space-y-5">
        <Link to="/more" className="text-sm text-primary">
          ← More
        </Link>
        <GreenAchara />
      </div>
    </AppLayout>
  );
}
