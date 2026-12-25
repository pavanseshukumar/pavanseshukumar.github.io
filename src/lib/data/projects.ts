/**
 * The project record. Single source of truth for the Selected Work gallery,
 * the `/projects/[slug]` pages, the sitemap and every figure quoted anywhere
 * else on the site.
 *
 * PROVENANCE — this is a hiring document.
 *
 * Titles, subtitles, technologies, engineering detail and every impact figure
 * below are supplied verbatim by Pavan. Nothing is inferred, rounded, or
 * filled in to make a section look fuller. Where a case-study section has not
 * been written yet the field is simply absent, and the page renders one fewer
 * section rather than a paragraph nobody wrote.
 *
 * `links` holds only addresses that still open.
 */

/** Selects the generated composition in components/visuals/ProjectVisual.tsx. */
export type ProjectVisual =
  | "assess"
  | "mobile"
  | "booking";

/** A measured outcome. `value` is display text — never re-derived or rounded. */
export type ImpactStat = {
  value: string;
  label: string;
};

export type ProjectLink = {
  label: string;
  href: string;
};

/**
 * The six sections a full case study will carry. Only `overview`,
 * `implementation` and `impact` are written; the rest wait for real content
 * rather than being invented here.
 */
export type CaseStudy = {
  overview?: string;
  problem?: string;
  approach?: string;
  architecture?: string;
  implementation?: readonly string[];
};

export type Project = {
  /** Display index, and the order the gallery runs in. */
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  /** The project's role in the set — its billing, not a category label. */
  kicker: string;
  description: string;
  technologies: readonly string[];
  role: string;
  impact: readonly ImpactStat[];
  /** Engineering detail, as supplied. */
  highlights: readonly string[];
  /** Product capabilities, where the project has a capability surface. */
  capabilities?: readonly string[];
  visualType: ProjectVisual;
  featured: boolean;
  links: readonly ProjectLink[];
  caseStudy: CaseStudy;
};

/**
 * Assess Pro's capability surface, as supplied. Declared before the project
 * list so the headline figure can be counted from it rather than typed twice.
 */
const assessCapabilities = [
  "Learner portal",
  "Admin portal",
  "Topic management",
  "AI-generated question papers",
  "Proctored exams",
  "MCQ questions",
  "Coding questions",
  "Descriptive questions",
  "Exam timers",
  "Auto-save",
  "Fullscreen enforcement",
  "Tab-switch detection",
  "Monaco Editor",
  "Python",
  "SQL",
  "JavaScript",
  "Java",
  "Conversational AI chatbot",
  "Requirement input",
  "Test strategy generation",
  "Guided interactions",
  "AI-assisted question paper generation",
  "Agent simulation from Beginner to Expert",
  "Learner performance dashboards",
  "Custom data visualizations",
] as const;

/**
 * JS Fitness Coach's capability surface, as supplied. Declared before the
 * project list so the headline figure can be counted from it rather than
 * typed twice.
 */
const fitnessCapabilities = [
  "Trainer profile",
  "Service listing",
  "Time-slot availability",
  "Time-slot booking",
  "Automated email confirmations",
] as const;

export const projects: readonly Project[] = [
  {
    id: "01",
    slug: "assess-pro",
    title: "Assess Pro",
    subtitle: "AI-powered online assessment platform",
    kicker: "Flagship",
    description:
      "A full-stack AI-powered online assessment platform with separate learner and admin portals.",
    technologies: [
      "Next.js",
      "React",
      "Tailwind CSS",
      "shadcn/ui",
      "FastAPI",
      "REST APIs",
      "Monaco Editor",
      "Context API",
      "AI workflows",
    ],
    role: "Full-stack",
    /*
     * No percentages exist for this one, so the figures count what the
     * product actually contains. The first is derived, so it can never drift
     * away from the list it describes.
     */
    impact: [
      {
        value: String(assessCapabilities.length).padStart(2, "0"),
        label: "Capabilities",
      },
      { value: "04", label: "Editor languages" },
      { value: "02", label: "Portals" },
    ],
    capabilities: assessCapabilities,
    highlights: [
      "Built a responsive Next.js frontend.",
      "Created reusable React components.",
      "Used Context API for global state including authentication, student data, notifications and agent execution.",
      "Implemented complete exam workflows.",
      "Integrated Monaco Editor for Python, SQL, JavaScript and Java.",
      "Implemented exam timers and auto-save.",
      "Implemented fullscreen enforcement.",
      "Implemented tab-switch detection.",
      "Built conversational UI for AI-assisted assessment workflows.",
      "Built admin portal with AI-assisted question paper generation.",
      "Implemented agent simulation from Beginner through Expert.",
      "Built learner performance dashboards and data visualizations.",
      "Used AI-assisted development tools to accelerate component generation, API integration and debugging.",
    ],
    visualType: "assess",
    featured: true,
    links: [],
    caseStudy: {
      overview:
        "A full-stack AI-powered online assessment platform with separate learner and admin portals.",
    },
  },
  {
    id: "02",
    slug: "happily-health",
    title: "Happily Health",
    subtitle: "Health & wellness mobile platform",
    kicker: "Mobile / scale",
    description:
      "A cross-platform health and wellness application, built and led with a team of four engineers.",
    technologies: ["React Native", "Node.js"],
    role: "Front-end lead, team of 4",
    impact: [
      { value: "10,000+", label: "Downloads" },
      { value: "30%", label: "Faster feature development" },
    ],
    highlights: [
      "Led development with a team of 4 engineers.",
      "Built a cross-platform mobile application.",
      "Achieved 10,000+ downloads during the initial release cycle.",
      "Created scalable and reusable UI component architecture.",
      "Reduced feature development time by approximately 30%.",
      "Implemented secure authentication.",
      "Integrated APIs.",
      "Built backend services.",
      "Focused on healthcare data protection requirements.",
      "Optimized application performance.",
      "Improved user flows and usability.",
    ],
    visualType: "mobile",
    featured: false,
    links: [
      {
        label: "Google Play",
        href: "https://play.google.com/store/apps/details?id=com.sunpooh.Health&hl=en",
      },
    ],
    caseStudy: {
      overview:
        "A cross-platform health and wellness application that reached 10,000+ downloads in its initial release cycle.",
    },
  },
  {
    id: "03",
    slug: "js-fitness-coach",
    title: "JS Fitness Coach",
    subtitle: "Personal trainer booking platform",
    kicker: "Booking / scheduling",
    description:
      "A booking platform for a personal fitness coach — trainer profile and services, time-slot scheduling, and automated email confirmations.",
    technologies: ["Next.js", "React", "Tailwind CSS", "EmailJS"],
    role: "Full-stack (solo)",
    impact: [
      {
        value: String(fitnessCapabilities.length).padStart(2, "0"),
        label: "Capabilities",
      },
    ],
    capabilities: fitnessCapabilities,
    highlights: [
      "Built a Next.js application for a personal fitness coach's public booking site.",
      "Designed a trainer profile and service listing.",
      "Implemented time-slot based availability for the trainer's schedule.",
      "Built a booking flow for visitors to reserve an available time slot.",
      "Integrated EmailJS to send automated booking confirmation emails.",
      "Styled the interface with Tailwind CSS.",
      "Deployed the application to Netlify.",
    ],
    visualType: "booking",
    featured: false,
    links: [
      { label: "Visit site", href: "https://jsfitnesscoach.netlify.app/" },
    ],
    caseStudy: {
      overview:
        "A booking platform for a personal fitness coach: trainer profile, service details, and time-slot scheduling with automated email confirmations.",
    },
  },
];

export const featuredProject =
  projects.find((project) => project.featured) ?? projects[0];

export function projectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

/**
 * The flagship's scroll story: the platform workflow, one phase per beat.
 * Each phase names a capability the product actually has.
 */
export const assessPhases = [
  { id: "assess", index: "01", label: "Assess", note: "Topic management, guided workflows" },
  { id: "generate", index: "02", label: "Generate", note: "AI-authored question papers" },
  { id: "execute", index: "03", label: "Execute", note: "Proctored, timed, auto-saved" },
  { id: "analyze", index: "04", label: "Analyze", note: "Learner performance dashboards" },
  { id: "improve", index: "05", label: "Improve", note: "Agent simulation, Beginner to Expert" },
] as const;

/**
 * Every technology that ships inside a project here, listed once.
 *
 * Deduplicated on a canonical key rather than the literal string: the
 * projects were written up naming the same library as both "React" and
 * "React.js", and a plain Set would report that as two technologies. The
 * first spelling encountered is the one displayed.
 */
export const shippedStack: readonly string[] = (() => {
  const seen = new Map<string, string>();
  for (const project of projects) {
    for (const technology of project.technologies) {
      const key = technology.toLowerCase().replace(/.js$/, "");
      if (!seen.has(key)) seen.set(key, technology);
    }
  }
  return [...seen.values()];
})();

export const work = {
  title: ["Things", "I've", "built."],
  /** The one word that resolves to accent. */
  titleAccent: "built.",
  note: "An assessment platform, a wellness app and a booking site.",
  outro: { kicker: "Next", index: "06", title: "Impact" },
} as const;
