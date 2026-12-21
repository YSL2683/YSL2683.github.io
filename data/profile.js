/* ==========================================================================
   Researcher Page Data — Edit ONLY this file to customize your site.
   Loaded via window.SITE_DATA so it works on GitHub Pages and local file://.
   ========================================================================== */

window.SITE_DATA = {
  meta: {
    siteTitle: "Your Name — Researcher",
    description:
      "Personal academic webpage template featuring publications, research projects, news, and CV.",
    lastUpdated: "2026.12",
  },

  profile: {
    eyebrow: "Open to Research Collaboration",
    name: "Your Name",
    nameSub: "홍길동 · Ph.D. Candidate",
    affiliation: "Department of Computer Science, Your University",
    location: "Seoul, South Korea",
    avatar: "assets/avatar-placeholder.svg",
    avatarAlt: "Portrait of Your Name",
    bio: `I research <strong>embodied AI</strong>, <strong>efficient multimodal learning</strong>, and <strong>human-centered interactive systems</strong>. My work focuses on building reliable models that perceive, reason, and act smoothly in the physical world.`,
    email: "dbstjd55@seoultech.ac.kr",
    interests: [
      "Embodied AI",
      "Multimodal Learning",
      "Robotics & Control",
      "On-Device Efficiency",
    ],
    // Supported icons: scholar, github, orcid, linkedin, cv, mail
    links: [
      { label: "Google Scholar", url: "https://scholar.google.com/", icon: "scholar" },
      { label: "GitHub", url: "https://github.com/YSL2683", icon: "github" },
      { label: "ORCID", url: "https://orcid.org/", icon: "orcid" },
      { label: "LinkedIn", url: "https://linkedin.com/", icon: "linkedin" },
      { label: "CV (PDF)", url: "#background", icon: "cv", primary: false },
    ],
  },

  news: [
    {
      date: "2026.11",
      tag: "Paper",
      tagType: "paper",
      text: `One paper accepted at <strong>ICLR 2027</strong> on continuous trajectory distillation for real-time manipulation.`,
    },
    {
      date: "2026.08",
      tag: "Release",
      tagType: "release",
      text: `Released <strong>OpenMotion-Bench</strong>, a lightweight evaluation suite for cross-embodiment control policies.`,
    },
    {
      date: "2026.05",
      tag: "Award",
      tagType: "award",
      text: `Received the <strong>Best Paper Finalist</strong> recognition at ICRA 2026 Workshop on Generalist Policies.`,
    },
    {
      date: "2026.01",
      tag: "News",
      tagType: "news",
      text: `Started a research internship at <strong>Example Research Lab</strong> working on efficient vision-language-action models.`,
    },
  ],

  highlightAuthors: ["Your Name", "홍길동"],

  publications: [
    {
      id: "pub-1",
      title: "SmoothFlow: Continuous Trajectory Policies with Deterministic On-Device Distillation",
      authors: ["Your Name", "Alex Kim", "Minji Park", "Daniel Chen"],
      venue: "ICLR 2027",
      venueFull: "International Conference on Learning Representations (Oral)",
      year: 2027,
      category: "conference", // conference | journal | preprint
      award: "Spotlight",
      thumbnail: "assets/paper-1.svg",
      tags: ["Robotics", "Distillation"],
      abstract:
        "We introduce SmoothFlow, a flow-matching trajectory policy distilled into a single-step deterministic controller suitable for 120 Hz on-device execution. Across twelve real-world manipulation tasks, SmoothFlow preserves multi-modal action quality while cutting inference latency by 6.4× compared to multi-step diffusion baselines.",
      links: {
        pdf: "https://arxiv.org/",
        code: "https://github.com/",
        project: "https://github.com/",
      },
      bibtex: `@inproceedings{yourname2027smoothflow,
  title     = {SmoothFlow: Continuous Trajectory Policies with Deterministic On-Device Distillation},
  author    = {Name, Your and Kim, Alex and Park, Minji and Chen, Daniel},
  booktitle = {International Conference on Learning Representations (ICLR)},
  year      = {2027}
}`,
    },
    {
      id: "pub-2",
      title: "Cross-Modal Token Fusion for Long-Horizon Tactile and Visual Reasoning",
      authors: ["Seoyeon Lee", "Your Name", "Hao Wang", "Sophia Miller"],
      venue: "NeurIPS 2026",
      venueFull: "Advances in Neural Information Processing Systems",
      year: 2026,
      category: "conference",
      award: "",
      thumbnail: "assets/paper-2.svg",
      tags: ["Multimodal", "Tactile"],
      abstract:
        "Combining high-frequency tactile streams with sparse visual observations poses a severe temporal mismatch for modern transformers. We propose an adaptive cross-modal token router that synchronizes sensory cues dynamically, yielding significant gains on contact-rich assembly and deformable-object manipulation benchmarks.",
      links: {
        pdf: "https://arxiv.org/",
        code: "https://github.com/",
      },
      bibtex: `@inproceedings{lee2026crossmodal,
  title     = {Cross-Modal Token Fusion for Long-Horizon Tactile and Visual Reasoning},
  author    = {Lee, Seoyeon and Name, Your and Wang, Hao and Miller, Sophia},
  booktitle = {Advances in Neural Information Processing Systems (NeurIPS)},
  year      = {2026}
}`,
    },
    {
      id: "pub-3",
      title: "Pareto-Optimal Quantization for Vision-Language-Action Models on Edge Silicon",
      authors: ["Your Name", "Joonho Choi", "Emily Sato"],
      venue: "IEEE RA-L 2026",
      venueFull: "IEEE Robotics and Automation Letters",
      year: 2026,
      category: "journal",
      award: "Best Paper Finalist",
      thumbnail: "assets/paper-3.svg",
      tags: ["Efficiency", "Quantization"],
      abstract:
        "Deploying generalist vision-language-action policies on mobile platforms demands strict memory and thermal budgets. We characterize the sensitivity of action-head layers under mixed-precision quantization and derive a calibration schedule that achieves near-FP16 success rates at 4-bit weights on compact edge accelerators.",
      links: {
        pdf: "https://arxiv.org/",
        code: "https://github.com/",
        project: "https://github.com/",
      },
      bibtex: `@article{yourname2026pareto,
  title   = {Pareto-Optimal Quantization for Vision-Language-Action Models on Edge Silicon},
  author  = {Name, Your and Choi, Joonho and Sato, Emily},
  journal = {IEEE Robotics and Automation Letters},
  volume  = {11},
  number  = {3},
  pages   = {1420--1427},
  year    = {2026}
}`,
    },
    {
      id: "pub-4",
      title: "Evaluating Uncertainty Calibration in Closed-Loop Embodied Planners",
      authors: ["Your Name", "Lucas Meyer", "Minji Park"],
      venue: "arXiv 2026",
      venueFull: "Preprint · Under Review",
      year: 2026,
      category: "preprint",
      award: "",
      thumbnail: "assets/paper-1.svg",
      tags: ["Safety", "Planning"],
      abstract:
        "Open-loop confidence metrics frequently fail to predict failure modes once a planner enters closed-loop interaction with uncertain environments. We formalize a step-wise calibration protocol and show that lightweight conformal abstention layers reduce catastrophic rollouts by over 40% without sacrificing task throughput.",
      links: {
        pdf: "https://arxiv.org/",
      },
      bibtex: `@article{yourname2026calibration,
  title   = {Evaluating Uncertainty Calibration in Closed-Loop Embodied Planners},
  author  = {Name, Your and Meyer, Lucas and Park, Minji},
  journal = {arXiv preprint arXiv:2604.00000},
  year    = {2026}
}`,
    },
    {
      id: "pub-5",
      title: "Structured Memory Graphs for Everyday Domestic Assistance",
      authors: ["Hanna Park", "Your Name", "David Ross"],
      venue: "IJRR 2025",
      venueFull: "International Journal of Robotics Research",
      year: 2025,
      category: "journal",
      award: "",
      thumbnail: "assets/paper-2.svg",
      tags: ["Memory", "Scene Graphs"],
      abstract:
        "We present a compact episodic scene-graph memory updated continuously from egocentric RGB-D streams. By separating static architectural structure from transient object affordances, our system answers multi-day spatial queries with minimal compute overhead.",
      links: {
        pdf: "https://arxiv.org/",
        code: "https://github.com/",
      },
      bibtex: `@article{park2025structured,
  title   = {Structured Memory Graphs for Everyday Domestic Assistance},
  author  = {Park, Hanna and Name, Your and Ross, David},
  journal = {The International Journal of Robotics Research},
  year    = {2025}
}`,
    },
  ],

  projects: [
    {
      eyebrow: "Open-Source Benchmark",
      metric: "★ 1.2k · MIT License",
      title: "OpenMotion-Bench",
      description:
        "A unified, reproducible evaluation suite for continuous control and vision-language-action policies. Includes standardized latency profiling, sim-to-real calibration scripts, and clean Python APIs.",
      tags: ["Python", "PyTorch", "MuJoCo", "Benchmark"],
      featured: true,
      links: [
        { label: "GitHub Repository", url: "https://github.com/" },
        { label: "Documentation", url: "https://github.com/" },
      ],
    },
    {
      eyebrow: "Library",
      metric: "v0.9 · Active",
      title: "TinyVLA Runtime",
      description:
        "Lightweight inference wrapper for deploying quantized multimodal policies on Apple Silicon and embedded GPUs with deterministic scheduling.",
      tags: ["Metal / MPS", "CUDA", "C++"],
      featured: false,
      links: [{ label: "Source Code", url: "https://github.com/" }],
    },
    {
      eyebrow: "Dataset",
      metric: "48k Episodes",
      title: "Touch & Sight Corpus",
      description:
        "Synchronized high-rate tactile and multi-view RGB-D demonstrations covering everyday dexterous assembly tasks across three grippers.",
      tags: ["Multimodal", "Dataset", "CC BY 4.0"],
      featured: false,
      links: [{ label: "Explore Dataset", url: "https://github.com/" }],
    },
  ],

  education: [
    {
      period: "2023 – Present",
      title: "Ph.D. in Computer Science",
      sub: "Your University · Advisor: Prof. Jane Doe",
      detail: "Dissertation: Efficient Perception and Control for Embodied Agents",
    },
    {
      period: "2021 – 2023",
      title: "M.S. in Artificial Intelligence",
      sub: "Your University",
      detail: "Thesis on cross-modal representation learning",
    },
    {
      period: "2017 – 2021",
      title: "B.S. in Electrical & Computer Engineering",
      sub: "Undergraduate University",
      detail: "Summa Cum Laude",
    },
  ],

  experience: [
    {
      period: "2026.01 – 06",
      title: "Research Intern",
      sub: "Example Research Lab",
      detail: "On-device distillation and evaluation for multimodal policies",
    },
    {
      period: "2023 – Present",
      title: "Graduate Research Assistant",
      sub: "Intelligent Systems Lab, Your University",
      detail: "Lead researcher for tactile-visual reasoning benchmarks",
    },
    {
      period: "2024 – 2025",
      title: "Teaching Assistant",
      sub: "CS 480 · Introduction to Robotics & Machine Learning",
      detail: "Designed laboratory assignments and grading rubrics",
    },
  ],

  awards: [
    {
      period: "2026",
      title: "Best Paper Finalist",
      sub: "IEEE RA-L / ICRA Workshop on Generalist Policies",
    },
    {
      period: "2025",
      title: "Doctoral Research Fellowship",
      sub: "National Research Foundation",
    },
    {
      period: "2023",
      title: "Outstanding Master's Thesis Award",
      sub: "Department of Computer Science, Your University",
    },
  ],

  service: [
    "Reviewer · NeurIPS 2025–2026",
    "Reviewer · ICLR 2026–2027",
    "Reviewer · ICML 2026",
    "Reviewer · ICRA / CoRL 2025–2026",
    "Reviewer · IEEE RA-L",
    "Workshop Organizer · Efficient Embodied AI @ ICRA 2026",
  ],
};
