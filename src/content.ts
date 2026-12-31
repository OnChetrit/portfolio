export const profile = {
  role: "Software Developer",
  email: "onchetrit@gmail.com",
  linkedin: "https://www.linkedin.com/in/on-chetrit/",
  github: "https://github.com/OnChetrit",
  cv: import.meta.env.BASE_URL + "On-Chetrit-CV.pdf",
};

export type Project = {
  name: string;
  repo: string;
  label: string;
  type: "Web" | "Mobile";
  summary: string;
  detail: string;
  stack: string[];
  color: string;
  image?: string;
  live?: string;
  graphic?: "pantry" | "kitchen" | "vinyl";
};

export const projects: Project[] = [
  {
    name: "Wayfare",
    repo: "Wayfare",
    label: "Travel planning",
    type: "Web",
    summary: "A map-first way to plan a trip.",
    detail:
      "A visual itinerary planner that brings destinations, routes and day-by-day plans together in one interface.",
    stack: ["Next.js", "TypeScript", "Supabase", "Google Maps"],
    color: "#a5e2d0",
    image: "wayfare.webp",
    live: "https://wayfare-journey.vercel.app/",
  },
  {
    name: "Pantros",
    repo: "pantros",
    label: "Native application",
    type: "Mobile",
    summary: "From pantry to shopping list.",
    detail:
      "A native grocery and pantry companion with account-based data, cart management and a scheduled local-time reminder design using Supabase Cron and an Edge Function.",
    stack: ["React Native", "Expo", "TypeScript", "Supabase"],
    color: "#ffb98b",
    graphic: "pantry",
  },
  {
    name: "Snippet Studio",
    repo: "snippet-generator",
    label: "Developer tools",
    type: "Web",
    summary: "See your code come to life.",
    detail:
      "An editor and live result side by side, designed to make VS Code snippets easier to author and understand.",
    stack: ["React", "TypeScript", "Monaco", "Sass"],
    color: "#bdadff",
    image: "snippet-studio.webp",
    live: "https://onchetrit.github.io/snippet-generator/",
  },
  {
    name: "Looper",
    repo: "looper",
    label: "Interactive web audio",
    type: "Web",
    summary: "A mixer that stays in time.",
    detail:
      "A browser-based audio mixer with synchronized loops and interactive track controls built around the Web Audio API.",
    stack: ["React", "Web Audio API", "Canvas API"],
    color: "#efcb80",
    image: "looper.webp",
    live: "https://onchetrit.github.io/looper/",
  },
  {
    name: "VinylBox",
    repo: "vinylbox",
    label: "Collection management",
    type: "Web",
    summary: "A visual interface for a collection.",
    detail:
      "A cover-first browser for a Discogs collection, with animated browsing and collection-management flows.",
    stack: ["Next.js", "React", "GSAP", "SCSS"],
    color: "#bcd9a1",
    graphic: "vinyl",
  },
  {
    name: "Kitchen Roulette",
    repo: "KitchenRoulette",
    label: "Native application",
    type: "Mobile",
    summary: "Make the next meal easier to decide.",
    detail:
      "An Expo application for meal recommendations and a personal meal history, with local persistence.",
    stack: ["React Native", "Expo", "TypeScript", "SQLite", "TanStack Query"],
    color: "#f8a3bc",
    graphic: "kitchen",
  },
];

export const sceneProjects = projects
  .filter((project) => project.image)
  .slice(0, 3);
export const asset = (file: string) => import.meta.env.BASE_URL + file;
