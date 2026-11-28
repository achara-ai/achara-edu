import { motion } from "framer-motion";
import AppLayout from "@/components/layout/AppLayout";
import { ExternalLink, BookOpen, GraduationCap, FlaskConical, Calculator, Globe, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import SEO from "@/components/SEO";

const resources = [
  {
    category: "General Learning",
    items: [
      { 
        name: "Khan Academy", 
        url: "https://www.khanacademy.org", 
        description: "Free courses in math, science, and more",
        icon: GraduationCap
      },
      { 
        name: "Coursera", 
        url: "https://www.coursera.org", 
        description: "University courses from top institutions",
        icon: BookOpen
      },
      { 
        name: "edX", 
        url: "https://www.edx.org", 
        description: "Online courses from Harvard, MIT & more",
        icon: GraduationCap
      },
    ]
  },
  {
    category: "Science & Math",
    items: [
      { 
        name: "Wolfram Alpha", 
        url: "https://www.wolframalpha.com", 
        description: "Computational knowledge engine",
        icon: Calculator
      },
      { 
        name: "PhET Simulations", 
        url: "https://phet.colorado.edu", 
        description: "Interactive science simulations",
        icon: FlaskConical
      },
      { 
        name: "Brilliant", 
        url: "https://brilliant.org", 
        description: "Interactive STEM learning",
        icon: FlaskConical
      },
    ]
  },
  {
    category: "Video Learning",
    items: [
      { 
        name: "YouTube EDU", 
        url: "https://www.youtube.com/education", 
        description: "Educational video content",
        icon: Video
      },
      { 
        name: "TED-Ed", 
        url: "https://ed.ted.com", 
        description: "Lessons worth sharing",
        icon: Video
      },
      { 
        name: "CrashCourse", 
        url: "https://www.youtube.com/crashcourse", 
        description: "Fun educational video series",
        icon: Video
      },
    ]
  },
  {
    category: "Indian Education",
    items: [
      { 
        name: "NPTEL", 
        url: "https://nptel.ac.in", 
        description: "IIT & IISc courses",
        icon: GraduationCap
      },
      { 
        name: "SWAYAM", 
        url: "https://swayam.gov.in", 
        description: "Government e-learning portal",
        icon: Globe
      },
      { 
        name: "DIKSHA", 
        url: "https://diksha.gov.in", 
        description: "School education portal",
        icon: BookOpen
      },
    ]
  },
];

const ResourcesPage = () => {
  return (
    <AppLayout>
      <SEO title={`Resources — Curated study tools & links | Āchāra`} description={`A curated collection of educational resources, tools, and references chosen to support your study with Āchāra.`} path="/resources" />
      <div className="min-h-screen px-6 pt-8 pb-8">
        <motion.header
          className="mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-serif font-semibold text-foreground mb-2">
            Trusted Resources
          </h1>
          <p className="text-muted-foreground">
            Verified educational websites for your learning journey
          </p>
        </motion.header>

        <div className="space-y-8">
          {resources.map((category, catIndex) => (
            <motion.section
              key={category.category}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: catIndex * 0.1 }}
            >
              <h2 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">
                {category.category}
              </h2>
              <div className="space-y-3">
                {category.items.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <motion.a
                      key={item.name}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "w-full glass-card rounded-2xl p-4 flex items-center gap-4 text-left",
                        "hover:shadow-lotus transition-all group"
                      )}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: catIndex * 0.1 + index * 0.05 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-foreground">{item.name}</h3>
                        <p className="text-sm text-muted-foreground truncate">{item.description}</p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
                    </motion.a>
                  );
                })}
              </div>
            </motion.section>
          ))}
        </div>
      </div>
    </AppLayout>
  );
};

export default ResourcesPage;
