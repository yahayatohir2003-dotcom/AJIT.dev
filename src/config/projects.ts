export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  category: string;
  image: string;
  imageAlt: string;
  shortDescription: string;
  overview: string;
  problemAddressed: string;
  features: string[];
  contribution: string;
  technologies: string[];
  status: string;
  /** Add a valid https:// URL when ready; leave empty to hide clickable link */
  githubUrl: string;
  /** Add a valid https:// URL when live; leave empty to hide clickable link */
  liveDemoUrl: string;
  featured?: boolean;
}

/**
 * Central editable project configuration for AJIT.dev.
 * Add GitHub repository URLs or live demo URLs here whenever projects are published.
 */
export const projects: ProjectItem[] = [
  {
    id: 'danpay',
    index: '01',
    title: 'DanPay',
    subtitle: 'Digital Payments & Wallet Interface',
    category: 'FinTech Web Application',
    image: '/assets/projects/danpay.png',
    imageAlt: 'DanPay digital wallet and everyday bill payments web interface',
    shortDescription:
      'A straightforward digital payment experience designed for managing wallet balances, funding accounts, buying airtime and data, and settling everyday bills.',
    overview:
      'DanPay brings everyday personal payments into one uncluttered web interface. Designed around clarity and immediate usability, the platform surfaces wallet balances, funding pathways, and essential bill payment services without friction.',
    problemAddressed:
      'Everyday bill settlement, airtime top-ups, and wallet tracking are frequently split across complicated interfaces that create unnecessary friction for users.',
    features: [
      'Clean wallet dashboard displaying active balance status and quick money-in / money-out actions',
      'Dedicated wallet funding and essential bill payment workflows',
      'Airtime and mobile data purchase entry points',
      'Responsive modern layout with clear onboarding calls to action',
    ],
    contribution:
      'Designed and implemented the web interface architecture, wallet overview components, and responsive page structure.',
    technologies: ['React', 'JavaScript', 'HTML', 'CSS'],
    status: 'In Development',
    githubUrl: '',
    liveDemoUrl: '',
    featured: true,
  },
  {
    id: 'quantro-website',
    index: '02',
    title: 'Quantro Software Labs Website',
    subtitle: 'Corporate Platform & Product Showcase',
    category: 'Corporate Web Platform',
    image: '/assets/projects/Quantro-website.png',
    imageAlt: 'Quantro Software Labs dark-themed corporate website hero section',
    shortDescription:
      'A dark-themed corporate web platform for Quantro Software Labs highlighting software engineering capabilities, digital innovation, and product solutions.',
    overview:
      'Developed as a modern web platform for Quantro Software Labs Ltd to communicate its engineering capabilities, showcase digital products, and provide a streamlined path for prospective clients to initiate conversations.',
    problemAddressed:
      'Technology studios need a sharp, authoritative web presence that reflects engineering rigor while guiding visitors cleanly to services, products, and inquiries.',
    features: [
      'Structured navigation across Home, About, Services, Products, and Contact sections',
      'High-contrast visual hierarchy emphasizing software engineering and digital innovation',
      'Dedicated product discovery and direct consultation CTAs',
      'Fast, responsive frontend engineered with Vite',
    ],
    contribution:
      'Contributed to frontend UI development, layout precision, and responsive implementation as part of the Quantro Software Labs software team.',
    technologies: ['React', 'Vite', 'JavaScript', 'CSS'],
    status: 'Team Platform',
    githubUrl: '',
    liveDemoUrl: '',
  },
  {
    id: 'traceguard',
    index: '03',
    title: 'TraceGuard',
    subtitle: 'Digital Evidence & Metadata Verification Workspace',
    category: 'Digital Forensics / Verification',
    image: '/assets/projects/traceguard.png',
    imageAlt: 'TraceGuard overview dashboard showing active cases, SHA-256 verification, and MIME mismatch detection',
    shortDescription:
      'A structured digital evidence workspace for ingesting artefacts, recording SHA-256 byte integrity, detecting MIME-type mismatches, and inspecting extracted file metadata.',
    overview:
      'TraceGuard ("Detect. Verify. Report.") is a digital evidence verification prototype built to support transparent, human-reviewed inspection of JPEG, PNG, and PDF artefacts. On ingestion, files are hashed with SHA-256, checked against magic-byte MIME types, and parsed for EXIF, XMP, and PDF metadata.',
    problemAddressed:
      'Evaluating digital files manually leaves room for overlooked file extension spoofing, altered timestamps, and unverified file integrity during review workflows.',
    features: [
      'Investigation case management and evidence artefact ingestion workspace',
      'SHA-256 byte-equality receipt hashing recorded with UTC timestamps',
      'Automatic comparison between claimed file extensions and finfo/magic MIME types',
      'Extraction and structured review of EXIF, XMP, PDF Info, and client metadata records',
      'Modular foundation designed to support an extensible Phase 2 verification rule engine',
    ],
    contribution:
      'Architected and built the Phase 1 foundation, evidence ingestion pipeline, MIME/hash verification logic, and administrative dashboard.',
    technologies: ['PHP', 'JavaScript', 'MySQL', 'HTML', 'CSS'],
    status: 'Phase 1 Complete',
    githubUrl: '',
    liveDemoUrl: '',
  },
  {
    id: 'smart-attendance',
    index: '04',
    title: 'RFID & Facial Recognition Attendance System',
    subtitle: 'SmartAttend Institutional Attendance Portal',
    category: 'Academic Systems & Biometrics',
    image: '/assets/projects/attendance-system.png',
    imageAlt: 'SmartAttend admin dashboard showing department charts, RFID card assignment, and student enrolments',
    shortDescription:
      'An intelligent university attendance management portal integrating RFID identification, facial recognition readiness, departmental analytics, and enrolment workflows.',
    overview:
      'SmartAttend modernizes academic attendance administration across university departments by combining RFID card management and facial recognition verification readiness with real-time administrative oversight of students, lecturers, and courses.',
    problemAddressed:
      'Conventional paper attendance registers are slow to audit, vulnerable to proxy attendance, and lack structured department-wide reporting for academic administrators.',
    features: [
      'Administrative dashboard tracking total students, active lecturers, courses, and daily sessions',
      'Live breakdown chart of students and courses across registered departments (CSC, CYB, IFT, SEN)',
      'Virtual RFID card assignment tracking and onboarding readiness progress indicators',
      'Written privacy consent tracking integrated into student onboarding records',
      'Management modules for departments, lecturers, students, and course enrolments',
    ],
    contribution:
      'Built the web administration portal, relational database structure, departmental chart views, and RFID card management workflow.',
    technologies: ['PHP', 'Python', 'MySQL', 'JavaScript', 'HTML', 'CSS'],
    status: 'Phase 1 Implementation',
    githubUrl: '',
    liveDemoUrl: '',
  },
  {
    id: 'blood-donation-system',
    index: '05',
    title: 'CUSTECH Blood Donation Management System',
    subtitle: 'Final-Year B.Sc. Project — Hospital Blood Bank System',
    category: 'Healthcare Web System',
    image: '/assets/projects/blood-system.png',
    imageAlt: 'CUSTECH Teaching Hospital Blood Bank and Emergency System portal homepage',
    shortDescription:
      'A web-based hospital blood donation and emergency response system for CUSTECH Teaching Hospital connecting voluntary donors, lab scientists, and administrators.',
    overview:
      'Developed as my Final-Year B.Sc. Information Technology project for CUSTECH Teaching Hospital, Okene, this web platform coordinates voluntary blood donor registration, role-based screening workflows, real-time blood group matching, QR-based donation slips, and orderly queue management.',
    problemAddressed:
      'Paper-based hospital blood bank workflows create delays during emergency blood sourcing, make donor eligibility intervals hard to verify, and complicate queue coordination.',
    features: [
      'Voluntary donor registration, Donor Portal login, and automated 90-day eligibility checks',
      'Role-based access portals for Donors, Laboratory Scientists / Staff, and Administrators',
      'Real-time compatible alerts matching blood group and genotype availability',
      'QR-based donation slip workflow for verifiable donor check-in and records',
      'First-Come, First-Served (FCFS) donation queue management for fair hospital processing',
    ],
    contribution:
      'Designed and developed the full system end-to-end—including requirements analysis, MySQL schema design, Python backend logic, frontend portals, and thesis documentation.',
    technologies: ['Python', 'HTML', 'JavaScript', 'MySQL', 'CSS'],
    status: 'Completed — Final-Year Project',
    githubUrl: '',
    liveDemoUrl: '',
    featured: true,
  },
];
