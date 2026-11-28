import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import acharaLogo from "@/assets/new-logo.png";
import { 
  Smartphone, 
  Apple, 
  Monitor,
  ArrowLeft,
  Share,
  PlusSquare,
  MoreHorizontal,
  Download
} from "lucide-react";
import { cn } from "@/lib/utils";
import SEO from "@/components/SEO";

const platforms = [
  {
    id: "android",
    name: "Android",
    icon: Smartphone,
    steps: [
      "Open Chrome browser",
      "Tap the menu icon (⋮) in the top right",
      "Select 'Add to Home screen'",
      "Tap 'Add' to confirm",
    ],
  },
  {
    id: "ios",
    name: "iPhone / iPad",
    icon: Apple,
    steps: [
      "Open Safari browser",
      "Tap the Share button at the bottom",
      "Scroll down and tap 'Add to Home Screen'",
      "Tap 'Add' in the top right",
    ],
  },
  {
    id: "windows",
    name: "Windows",
    icon: Monitor,
    steps: [
      "Open Chrome or Edge browser",
      "Click the install icon in the address bar",
      "Or click menu (⋮) → 'Install Āchāra'",
      "Click 'Install' to confirm",
    ],
  },
];

const InstallPage = () => {
  return (
    <AppLayout>
      <SEO title={`Install Āchāra — Add to your home screen`} description={`Install Āchāra as a Progressive Web App on your phone or laptop for a native, distraction-free study experience.`} path="/install" />
      <div className="min-h-screen px-6 pt-8">
        {/* Back Link */}
        <Link 
          to="/more" 
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back</span>
        </Link>

        {/* Header */}
        <motion.header
          className="text-center mb-10"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <motion.div 
            className="w-20 h-20 rounded-full shadow-glow mx-auto mb-4 overflow-hidden flex items-center justify-center"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <img src={acharaLogo} alt="Āchāra" className="w-full h-full object-cover" />
          </motion.div>
          <h1 className="text-3xl font-serif font-semibold text-foreground mb-2">
            Install Āchāra
          </h1>
          <p className="text-muted-foreground">
            Add to your home screen for the best experience
          </p>
        </motion.header>

        {/* Platform Instructions */}
        <motion.div 
          className="space-y-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          {platforms.map((platform, pIndex) => {
            const Icon = platform.icon;
            return (
              <motion.div
                key={platform.id}
                className="glass-card rounded-2xl overflow-hidden"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + pIndex * 0.1 }}
              >
                <div className="p-4 flex items-center gap-3 border-b border-border/50">
                  <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                    <Icon className="w-5 h-5 text-foreground" />
                  </div>
                  <h3 className="font-medium text-foreground">{platform.name}</h3>
                </div>
                <div className="p-4">
                  <ol className="space-y-3">
                    {platform.steps.map((step, sIndex) => (
                      <motion.li
                        key={sIndex}
                        className="flex items-start gap-3"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 + pIndex * 0.1 + sIndex * 0.05 }}
                      >
                        <span className={cn(
                          "w-6 h-6 rounded-full text-xs font-medium flex items-center justify-center flex-shrink-0",
                          "lotus-gradient text-primary-foreground"
                        )}>
                          {sIndex + 1}
                        </span>
                        <span className="text-sm text-foreground pt-0.5">{step}</span>
                      </motion.li>
                    ))}
                  </ol>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Benefits */}
        <motion.div
          className="mt-8 p-6 rounded-2xl lotus-gradient"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h3 className="font-medium text-primary-foreground mb-3">Why install?</h3>
          <ul className="space-y-2 text-sm text-primary-foreground/90">
            <li>• Works offline with core features</li>
            <li>• Faster loading and smoother experience</li>
            <li>• Quick access from your home screen</li>
            <li>• No app store required</li>
          </ul>
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default InstallPage;