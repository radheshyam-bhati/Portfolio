// ---------------------------------------------------------------------------
// Curated per-repo overrides (NOT replaceable via GitHub metadata)
// ---------------------------------------------------------------------------
//
// GitHub only reports the *primary* detected language and cannot express
// design/UI tools (Figma, UI/UX) or databases (MySQL) that don't appear as
// code languages. `extraLanguages` are ADDED to the GitHub-detected breakdown
// — existing languages are never removed. `summary` supplies a description
// when the repo has none (e.g. IntelliDine has no GitHub description).

/**
 * @type {Record<string, { summary?: string, extraLanguages?: string[], hidden?: boolean }>}
 */
export const projectOverrides = {
  IntelliDine: {
    summary:
      'IntelliDine — an AI-powered restaurant discovery and ordering platform. Built with a full-stack TypeScript/JavaScript frontend and Python/MySQL backend, with a polished UI/UX and a live demo on Vercel.',
    extraLanguages: ['Python', 'CSS', 'MySQL', 'Figma', 'UI/UX', 'JavaScript', 'Java'],
  },
};

// Public profile and pinned repositories for periods when GitHub is unavailable.
export const fallbackProfile = {
  avatar: 'https://avatars.githubusercontent.com/u/222760314?v=4',
  location: 'India',
  bio: 'When I catch myself thinking “there’s gotta be a better way,” I try to build it',
};

export const pinnedProjects = [
  { name: 'IntelliDine', language: 'TypeScript' },
  {
    name: 'MafiaAttack',
    language: 'TypeScript',
    description: 'An immersive, real-time social deduction game with built-in voice chat and cinematic phases.',
  },
  {
    name: 'Portfolio',
    language: 'JavaScript',
    description: 'My personal developer portfolio - auto-synced from GitHub with curated skills and case studies.',
  },
  {
    name: 'News-Feed',
    language: 'JavaScript',
    description: 'A fast, lightweight news reader built with HTML, CSS and JavaScript.',
  },
];

// ---------------------------------------------------------------------------
// Curated Technical Skills baseline
// ---------------------------------------------------------------------------
//
// These skills ALWAYS appear in the Technical Skills section, merged with
// skills auto-detected from GitHub (primary languages + topics). New repos
// automatically add their languages/topics on top — nothing is ever removed.
// Edit this list (no code logic changes) to add/remove the guaranteed skills.

/**
 * Skills that are always shown in the Technical Skills section, grouped by
 * the category they render under.
 *
 * @type {string[]}
 */
export const curatedSkills = [
  // Programming Languages
  'Python', 'C', 'C++', 'Java', 'JavaScript',
  // Frontend (Web & Full-Stack)
  'HTML5', 'CSS3', 'React',
  // Backend (Web & Full-Stack)
  'Node.js', 'FastAPI', 'Firebase',
  // Databases
  'PostgreSQL', 'MySQL', 'IndexedDB', 'LocalStorage',
  // AI & Data
  'OpenAI API', 'Power BI', 'Data Analysis', 'Dashboarding',
  // Tools & Platforms
  'Git', 'GitHub', 'VS Code', 'GSAP', 'Lenis', 'Linux', 'GitHub Pages',
  // Concepts
  'OOP', 'DSA', 'REST APIs', 'Client-Side Architecture', 'Agile Development',
];

export const portfolioData = {
  personalInfo: {
    name: 'Radheshyam Bhati',
    role: 'Computer Science & Engineering student',
    tagline: 'Building Agentic AI Systems | AI Product Engineering | Systems Thinking | CSE.',
    location: 'Jodhpur, Rajasthan, India',
    about: [
      'I’m a software engineer who enjoys figuring out how things work and why they don’t. Before I build anything, I look at how people handle the problem today and where they get stuck. Then I build a fix, try it out, and see what still needs work. That process is what I enjoy most.',
    ],
    resumeLink: import.meta.env.BASE_URL + 'docs/Resume.pdf',
    email: 'radheshyambhati747@gmail.com',
    linkedin: 'https://www.linkedin.com/in/radheshyam-bhati/',
    github: 'https://github.com/radheshyam-bhati',
  },
  education: [
    {
      period: '2023 – 2025',
      title: 'JEE Journey',
      institution: 'Matrix, Sikar',
      description: 'Spent 2023 – 2025 in Sikar at Matrix, building a strong foundation in PCM and preparing through a focused JEE learning journey.',
    },
    {
      period: '2025 – Present',
      title: 'B.Tech — Computer Science & Engineering',
      institution: 'PW Institute of Innovation (PWIOI)',
      status: 'Active',
      points: [
        'Started my B.Tech in Computer Science & Engineering at PW Institute of Innovation, Pune, focusing on building strong foundations in programming and development.',
        'Learned core technologies including C, C++, Java, Python, HTML, CSS, and JavaScript while continuously exploring new ideas and problem-solving approaches.',
        'Continuously improving my technical skills, product thinking, and ability to build practical solutions through hands-on projects and competitions.',
      ],
    },
  ],
};
