/* ==========================================================================
   Researcher Page Data — Edit ONLY this file to customize your site.
   Loaded via window.SITE_DATA so it works on GitHub Pages and local file://.
   ========================================================================== */

window.SITE_DATA = {
  meta: {
    siteTitle: "Yunseong Lee — Researcher",
    description:
      "Personal academic webpage of Yunseong Lee (M.S. Student in Mechanical Design Robot Engineering at SeoulTech).",
    lastUpdated: "2026.12",
  },

  profile: {
    eyebrow: "",
    name: "Yunseong Lee",
    nameSub: "이윤성 · M.S. Student",
    affiliation: [
      "Seoul National University of Science and Technology (SeoulTech)",
      "Mechanical Design Robot Engineering",
    ],
    location: "Seoul, South Korea",
    avatar: "assets/avatar.jpg",
    avatarAlt: "Portrait of Yunseong Lee",
    bio: `I research deploying <strong>robots in the physical world</strong>. I am interested in <strong>imitation learning</strong> and <strong>reinforcement learning</strong>, particularly in improving robot policies through reinforcement learning.`,
    email: "dbstjd55@seoultech.ac.kr",
    interests: [
      "Robotics",
      "Imitation Learning",
      "Reinforcement Learning",
      "Mechanical Design",
      "Control Systems",
    ],
    // Supported icons: scholar, github, orcid, linkedin, cv, mail (or iconImg path)
    links: [
      { label: "GitHub", url: "https://github.com/YSL2683", icon: "github" },
      { label: "LinkedIn", url: "https://www.linkedin.com/in/윤성-이-941438434", icon: "linkedin" },
      {
        label: "MoAI Lab",
        url: "https://moai.seoultech.ac.kr/home",
        iconImg: "assets/moai-symbol.png",
      },
    ],
  },

  news: [
    {
      date: "2026.03.01",
      tag: "News",
      tagType: "news",
      text: `Joined <a href="https://moai.seoultech.ac.kr/home" target="_blank" rel="noopener noreferrer"><strong>MoAI Lab</strong></a> for the M.S. program.`,
    },
  ],

  highlightAuthors: ["Yunseong Lee", "이윤성"],

  publications: [
    /* Example:
    {
      id: "pub-1",
      title: "Paper Title",
      authors: ["Yunseong Lee", "Coauthor Name"],
      venue: "Venue 2027",
      venueFull: "Full Conference or Journal Name",
      year: 2027,
      award: "",
      thumbnail: "assets/paper-1.svg",
      tags: ["Robotics"],
      abstract: "Brief abstract goes here.",
      links: {
        pdf: "https://arxiv.org/",
        code: "https://github.com/YSL2683",
      },
      bibtex: `@article{lee2027example,
  title   = {Paper Title},
  author  = {Lee, Yunseong and Name, Coauthor},
  journal = {Venue},
  year    = {2027}
}`,
    },
    */
  ],

  projects: [
    {
      eyebrow: "Competition",
      metric: "",
      title: "Autonomous Driving Competition",
      description:
        "Participated in an autonomous driving competition, developing perception, path planning, and vehicle control modules for an autonomous platform.",
      tags: ["Autonomous Driving", "Robotics", "Perception", "Control"],
      featured: true,
      repoUrl: "https://github.com/SEOULTECH-MDS/autocar-erp",
      repoLabel: "GitHub",
      links: [],
    },
    /* Rich Project Example — copy and fill in when ready:
    {
      eyebrow: "Research Project",
      metric: "2026",
      title: "Project Title",
      period: "2026.03 – 2026.08",
      role: "Lead Developer",
      media: {
        type: "image", // "image" (PNG/JPG/GIF) or "video" (MP4)
        src: "assets/project-demo.gif",
        alt: "Demo of Project Title",
        // poster: "assets/project-poster.jpg", // optional for video
      },
      description: "Concise 1–2 sentence overview shown on the card.",
      highlights: [
        "Key technical contribution or architecture highlight.",
        "Measured result or milestone.",
      ],
      details: "Optional longer explanation displayed inside the detail modal.",
      tags: ["PyTorch", "ROS 2", "MuJoCo"],
      featured: false,
      repoUrl: "https://github.com/YSL2683/repo-name",
      repoLabel: "GitHub",
      links: [
        { label: "Paper", url: "https://arxiv.org/" },
      ],
    },
    */
  ],

  education: [
    {
      period: "2026 – Present",
      title: "M.S. in Mechanical Design Robot Engineering",
      sub: "Seoul National University of Science and Technology (SeoulTech)",
      detail: "Advisor: Prof. Ki-In Na",
      logo: "assets/seoultech-logo.png",
      logoAlt: "SeoulTech emblem",
    },
    {
      period: "2020 – 2026",
      title: "B.S. in Mechanical System Design Engineering",
      sub: "Seoul National University of Science and Technology (SeoulTech)",
      logo: "assets/seoultech-logo.png",
      logoAlt: "SeoulTech emblem",
    },
  ],

  skills: [
    { category: "Languages", items: ["Python", "C++"] },
    {
      category: "AI & Learning",
      items: ["PyTorch", "Reinforcement Learning", "Imitation Learning"],
    },
    { category: "Robotics & Sim", items: ["ROS", "ROS 2", "MuJoCo"] },
    { category: "Mechanical Design", items: ["CAD", "SolidWorks"] },
    { category: "Tools & Infra", items: ["Linux", "Git", "Docker"] },
  ],
};
