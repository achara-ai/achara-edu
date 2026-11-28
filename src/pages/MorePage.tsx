import { Sprout as GreenSproutIcon } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import lotusIcon from "@/assets/new-logo.png";
import { 
  Download, 
  UserRound,
  Info, 
  BookOpen, 
  Globe, 
  Mail,
  Star,
  Settings,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import SEO from "@/components/SEO";

interface MoreMenuItem {
  icon: LucideIcon;
  label: string;
  description: string;
  path?: string;
  href?: string;
}

const menuItems: MoreMenuItem[] = [
  {
    icon: GreenSproutIcon,
    label: "Green ĀCHĀRA",
    description: "Plant trees, track their health and manage My Garden",
    path: "/green",
  },

  { icon: UserRound, label: "Student Profile", description: "Your identity and AI preferences", path: "/profile" },
  {
    icon: BookOpen,
    label: "Trusted Resources",
    description: "Verified education websites",
    path: "/resources",
  },
  {icon: Star, label: "Support & Feedback", description: "FAQs, contact support, report an issue and reviews", path: "/reviews"},
  {
    icon: Settings,
    label: "Settings",
    description: "Customize your experience",
    path: "/settings",
  },
  {
    icon: Info,
    label: "About Āchāra",
    description: "Learn more about us",
    path: "/about",
  },
];

const MorePage = () => {
  return (
    <AppLayout>
      <SEO title={`More — Settings, resources & support | Āchāra`} description={`Explore more of Āchāra: settings, support, feedback, and resources for your study tools.`} path="/more" />
      <div className="min-h-screen px-6 pt-8">
        <motion.header
          className="flex flex-col items-center mb-10"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <motion.div
            className="w-24 h-24 mb-4 rounded-full bg-card shadow-lotus flex items-center justify-center overflow-hidden"
            animate={{ scale: [1, 1.05, 1], rotate: [0, 2, -2, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          >
            <img src={lotusIcon} alt="Āchāra" className="w-[78%] h-[78%] object-cover" />
          </motion.div>
          <h1 className="text-2xl font-serif font-semibold text-foreground">Āchāra</h1>
          <p className="text-sm text-muted-foreground">Voice-First Study Assistant</p>
        </motion.header>

        <motion.div 
          className="space-y-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            const rowClassName = cn(
              "glass-card rounded-2xl p-4 flex items-center gap-4",
              "hover:shadow-lotus transition-all group"
            );
            const rowContent = (
              <>
                <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
                  <Icon className="w-5 h-5 text-foreground" />
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-foreground">{item.label}</h4>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
              </>
            );
            return (
              <motion.div
                key={item.href ?? item.path}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + index * 0.05 }}
              >
                {item.href ? (
                  <a href={item.href} className={rowClassName}>
                    {rowContent}
                  </a>
                ) : (
                  <Link to={item.path!} className={rowClassName}>
                    {rowContent}
                  </Link>
                )}
              </motion.div>
            );
          })}
        </motion.div>

        <motion.div
          className="mt-6 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <p className="text-xs text-muted-foreground">Version 2.0.0</p>
          <p className="text-xs text-muted-foreground mt-1">
            Made with 🪷 for students everywhere
          </p>
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default MorePage;
