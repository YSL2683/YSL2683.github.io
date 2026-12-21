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
    eyebrow: "M.S. Student · SeoulTech",
    name: "Yunseong Lee",
    nameSub: "이윤성 · M.S. Student",
    affiliation:
      "Mechanical Design Robot Engineering, Seoul National University of Science and Technology (SeoulTech)",
    location: "Seoul, South Korea",
    avatar: "assets/avatar-placeholder.svg",
    avatarAlt: "Portrait of Yunseong Lee",
    bio: `I research <strong>embodied AI</strong>, <strong>efficient multimodal learning</strong>, and <strong>human-centered interactive systems</strong>. My work focuses on building reliable models that perceive, reason, and act smoothly in the physical world.`,
    email: "dbstjd55@seoultech.ac.kr",
    interests: [
      "Robotics",
      "Autonomous Driving",
      "Mechanical Design",
      "Control Systems",
    ],
    // Supported icons: scholar, github, orcid, linkedin, cv, mail
    links: [
      { label: "GitHub", url: "https://github.com/YSL2683", icon: "github" },
      { label: "LinkedIn", url: "https://linkedin.com/", icon: "linkedin" },
      { label: "CV", url: "#education", icon: "cv", primary: false },
    ],
  },

  news: [
    /* Example:
    {
      date: "2026.12",
      tag: "News",
      tagType: "news",
      text: `Started M.S. program at <strong>SeoulTech</strong>.`,
    },
    */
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
      links: [],
    },
  ],

  education: [
    {
      period: "2026 – Present",
      title: "M.S. in Mechanical Design Robot Engineering",
      sub: "Seoul National University of Science and Technology (SeoulTech)",
      detail: "Advisor: Prof. Ki-In Na",
    },
    {
      period: "2020 – 2026",
      title: "B.S. in Mechanical System Design Engineering",
      sub: "Seoul National University of Science and Technology (SeoulTech)",
    },
  ],
};
