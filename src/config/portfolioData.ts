export interface SkillCategory {
  id: string;
  title: string;
  tag: string;
  description: string;
  items: string[];
}

export interface TimelineEntry {
  id: string;
  type: 'experience' | 'education' | 'leadership';
  period: string;
  title: string;
  organization: string;
  location?: string;
  badge?: string;
  description: string;
  highlights: string[];
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  institution?: string;
  date: string;
  instructor?: string;
  pdfUrl?: string;
  verifiedSource: string;
  summary: string;
}

export interface AchievementItem {
  id: string;
  category: 'Academic' | 'Hackathon' | 'Leadership';
  title: string;
  organization: string;
  detail: string;
}

export const skillCategories: SkillCategory[] = [
  {
    id: 'programming',
    title: 'Programming',
    tag: '01 / LANGUAGES',
    description: 'Core languages for web interfaces, backend logic, and system scripting.',
    items: ['PHP', 'Python', 'JavaScript', 'HTML', 'CSS'],
  },
  {
    id: 'frameworks',
    title: 'Frameworks & Development',
    tag: '02 / FRAMEWORKS',
    description: 'Modern frontend tooling and Python web frameworks for scalable applications.',
    items: ['React', 'Bootstrap', 'Flask', 'FastAPI', 'Vite'],
  },
  {
    id: 'databases',
    title: 'Database',
    tag: '03 / DATA LAYER',
    description: 'Relational database design, structured queries, and schema administration.',
    items: ['MySQL', 'PostgreSQL'],
  },
  {
    id: 'tools',
    title: 'Tools & Platforms',
    tag: '04 / WORKFLOW',
    description: 'Version control, authentication, cloud backend services, and development tooling.',
    items: ['Git', 'GitHub', 'Visual Studio Code', 'Supabase', 'Clerk'],
  },
  {
    id: 'networking',
    title: 'IT & Networking',
    tag: '05 / INFRASTRUCTURE',
    description: 'Hands-on enterprise network setup, simulation, diagnostics, and technical support.',
    items: [
      'Computer Networking',
      'Network Administration',
      'IT Support',
      'Technical Troubleshooting',
    ],
  },
];

export const timelineEntries: TimelineEntry[] = [
  {
    id: 'qantro-role',
    type: 'experience',
    period: '2026 – Present',
    title: 'Technical Analyst',
    organization: 'Qantro Software Labs Ltd',
    badge: 'Current Role',
    description:
      'Contributing to software product delivery, platform engineering, and collaborative technical problem-solving.',
    highlights: [
      'Work on CoolCredit, an environmental and surface management system, as part of the software engineering team.',
      'Participate in hackathons and collaborative team-based software development cycles.',
    ],
  },
  {
    id: 'custech-siwes',
    type: 'experience',
    period: '2025 – 2026',
    title: 'IT Trainee (SIWES)',
    organization: 'CUSTECH ICT Unit',
    location: 'Osara, Kogi State',
    badge: 'Internship',
    description:
      'Hands-on industrial training in university network infrastructure, systems configuration, and software development.',
    highlights: [
      'Built and simulated enterprise network topologies using Cisco Packet Tracer.',
      'Set up, configured, and troubleshot live network infrastructure across CUSTECH campus buildings.',
      'Applied Python programming, relational database management, and technical documentation in daily operations.',
    ],
  },
  {
    id: 'custech-bsc',
    type: 'education',
    period: '2022 – 2026',
    title: 'B.Sc. Information Technology — Information Technology Graduate',
    organization: 'Confluence University of Science and Technology (CUSTECH)',
    location: 'Osara, Kogi State',
    badge: 'Academic Excellence · CGPA: 4.51/5.00',
    description:
      'Faculty of Computing and Informatics — Department of Information Technology.',
    highlights: [
      'Recognized for Academic Excellence as an Information Technology Graduate (CGPA: 4.51/5.00).',
      'Final-Year Project: Design and Implementation of a Blood Donation Information Management System using Python, HTML, JavaScript, and MySQL.',
    ],
  },
  {
    id: 'custech-leadership',
    type: 'leadership',
    period: '2022 – 2026',
    title: 'Student Leadership & Faculty Representation',
    organization: 'CUSTECH, Osara',
    badge: 'Leadership',
    description:
      'Elected to represent students across departmental, faculty, and university-wide governance bodies.',
    highlights: [
      'IT Class President — coordinated academic communication and peer collaboration within the Department of Information Technology.',
      'Faculty of Computing and Informatics Representative — advocated for computing students across faculty initiatives.',
      'Auditor General, Student Representative Council (SRC) & Public Relations Officer (P.R.O.), MSSN.',
    ],
  },
  {
    id: 'secondary-edu',
    type: 'education',
    period: '2015 – 2021',
    title: 'Secondary School Education',
    organization: 'Mubarak Model Academy, Ege',
    badge: 'WAEC & NECO',
    description:
      'Completed secondary education with a strong early focus on computing fundamentals.',
    highlights: [
      'Obtained WAEC and NECO certificates with Computer Science and Information Technology subjects.',
    ],
  },
];

export const certifications: CertificationItem[] = [
  {
    id: 'cisco-python-2',
    title: 'Python Essentials 2',
    issuer: 'Cisco Networking Academy',
    institution: 'Confluence University of Science and Technology, Osara',
    date: '28 Feb 2025',
    instructor: 'Salami Emmanuel',
    pdfUrl: '/assets/certificates/cisco-python.pdf',
    verifiedSource: 'Official Certificate PDF Supplied',
    summary:
      'Intermediate Python programming covering modules, packages, object-oriented programming, exception handling, and practical application development.',
  },
  {
    id: 'cisco-networking',
    title: 'Cisco Networking Essentials',
    issuer: 'Cisco Networking Academy',
    institution: 'Confluence University of Science and Technology, Osara',
    date: '2024',
    verifiedSource: 'Verified on CV (PDF upload pending)',
    summary:
      'Foundational computer networking principles, IP addressing, network topologies, router and switch configuration, and network troubleshooting.',
  },
];

export const achievements: AchievementItem[] = [
  {
    id: 'academic-excellence',
    category: 'Academic',
    title: 'Academic Excellence — B.Sc. Information Technology',
    organization: 'Confluence University of Science and Technology (CUSTECH), Osara',
    detail:
      'Information Technology Graduate (2026) from the Faculty of Computing and Informatics · CGPA: 4.51/5.00.',
  },
  {
    id: 'ecobank-hackathon',
    category: 'Hackathon',
    title: 'Ecobank Blaze Innovations Hackathon Participant',
    organization: 'Ecobank Blaze Innovations',
    detail:
      'Competed in rapid solution ideation and collaborative software prototyping under hackathon deadlines.',
  },
  {
    id: 'class-president',
    category: 'Leadership',
    title: 'IT Class President & Faculty Representative',
    organization: 'Faculty of Computing and Informatics, CUSTECH',
    detail:
      'Served as Department of Information Technology Class President and Faculty Representative.',
  },
  {
    id: 'src-auditor',
    category: 'Leadership',
    title: 'Auditor General, Student Representative Council (SRC)',
    organization: 'CUSTECH Student Representative Council',
    detail:
      'Entrusted with financial oversight, accountability, and transparent record auditing for student governance.',
  },
  {
    id: 'mssn-pro',
    category: 'Leadership',
    title: 'Public Relations Officer (P.R.O.)',
    organization: "Muslim Students' Society of Nigeria (MSSN)",
    detail:
      'Managed official communications, outreach coordination, and community engagement.',
  },
];
