import djpsImg from '../assets/images/project_djps_portal_1798115825003.jpg';
import dostifyImg from '../assets/images/project_dostify_campus_1798115821995.jpg';
import faceImg from '../assets/images/project_face_recognition_1798115822081.jpg';
import fluxImg from '../assets/images/project_flux_hub_1798115821235.jpg';
import jarvisImg from '../assets/images/project_jarvis_ai_1798115821130.jpg';
import novaImg from '../assets/images/project_nova_gesture_1798115821561.jpg';

export type ProjectCategory = 'all' | 'ai-vision' | 'web-campus';

export interface ProjectItem {
  id: string;
  title: string;
  eyebrow: string;
  category: Exclude<ProjectCategory, 'all'>;
  meta: string;
  liveUrl: string;
  linkLabel: string;
  summary: string;
  architectureNotes: string;
  highlights: string[];
  image: string;
  imageAlt: string;
}

export interface ExperienceItem {
  eyebrow: string;
  title: string;
  meta: string;
  description: string;
}

export interface EducationItem {
  date: string;
  title: string;
  sub: string;
}

export const OWNER_EMAIL = 'ashutoshs123445@gmail.com';
export const JARVIS_URL = 'https://jarvis.ashutoshsingh.online';

export const PROFILE = {
  firstName: 'Ashutosh',
  lastName: 'Singh',
  fullName: 'Ashutosh Singh',
  role: 'B.Tech Student — Artificial Intelligence',
  lede: 'I build things at the intersection of code and curiosity — from a live school website used by real students, to my own path into AI, one problem solved at a time.',
  portraitUrl: './images/ashutosh-portrait.jpg',
  email: 'ashutoshs123445@gmail.com',
  phoneHref: 'tel:+919336543886',
  phoneDisplay: '+91 93365 43886',
  whatsappUrl: 'https://wa.me/919336543886',
  linkedinUrl:
    'https://www.linkedin.com/in/ashutosh-singh-998772380?utm_source=share_via&utm_content=profile&utm_medium=member_android',
  githubUrl: 'https://github.com/ashutoshs123445-code',
  instagramUrl: 'https://www.instagram.com/ashu_singh9336/',
  instagramHandle: 'ashu_singh9336',
  footerText: 'Ashutosh Singh — Lucknow, India — Built 2026',
};

export const EXPERIENCE: ExperienceItem[] = [
  {
    eyebrow: 'Independent · Self-driven',
    title: 'Tuition Teacher',
    meta: 'Jan 2024 — Sep 2025',
    description:
      'Ran my own tutoring practice, teaching students core concepts while sharpening my own communication, patience, and time-management — skills that carry directly into how I plan and ship technical projects.',
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'djps',
    eyebrow: 'Production · Live Portal',
    title: 'Divya Jyoti Public School',
    category: 'web-campus',
    meta: 'Production · Live',
    liveUrl: 'https://djps.in',
    linkLabel: 'djps.in',
    summary:
      'Designed and built a complete website for the school where I studied — from layout to launch — giving the institution a real, working online presence.',
    architectureNotes:
      'Official website and multi-role portal for Divya Jyoti Public School (CBSE Affiliation No. 2132727), featuring admissions, notices, NCERT e-books, CBSE papers, and mandatory disclosure.',
    highlights: [
      'Multi-role portal actively serving students, parents, and faculty',
      'Admissions, notices, NCERT e-books, and CBSE papers directory',
      'Launched end-to-end in production on djps.in',
    ],
    image: djpsImg,
    imageAlt: 'Divya Jyoti Public School live website preview',
  },
  {
    id: 'jarvis',
    eyebrow: 'Production · Voice AI',
    title: 'J.A.R.V.I.S.',
    category: 'ai-vision',
    meta: 'Production · Live',
    liveUrl: 'https://jarvis.ashutoshsingh.online',
    linkLabel: 'jarvis.ashutoshsingh.online',
    summary:
      'Voice-first 3D holographic personal AI assistant with natural speech interaction and smart app and website redirection.',
    architectureNotes:
      'Combines speech recognition, voice synthesis, and an interactive holographic core to launch apps, answer queries, and route web destinations hands-free.',
    highlights: [
      'Voice-first command parsing and spoken responses',
      'Smart app and website redirection workflows',
      'Interactive 3D holographic assistant core',
    ],
    image: jarvisImg,
    imageAlt: 'J.A.R.V.I.S. AI live website preview',
  },
  {
    id: 'nova',
    eyebrow: 'Production · Gemini Gesture AI',
    title: 'NOVA',
    category: 'ai-vision',
    meta: 'Production · Live',
    liveUrl: 'https://ashutoshs123445-code.github.io/Nova-/',
    linkLabel: 'Open NOVA Live',
    summary:
      'Multimodal hand-gesture AI interface combining real-time browser hand tracking with Gemini-powered intelligence.',
    architectureNotes:
      'Tracks optical hand landmarks directly from the webcam and translates spatial gestures into interactive AI commands.',
    highlights: [
      'Real-time optical hand landmark detection in browser',
      'Gesture-controlled multimodal AI interactions',
      'Responsive visual overlay feedback',
    ],
    image: novaImg,
    imageAlt: 'NOVA Gesture AI live website preview',
  },
  {
    id: 'flux',
    eyebrow: 'Production · Academic Hub',
    title: 'FLUX',
    category: 'web-campus',
    meta: 'Production · Live',
    liveUrl: 'https://flux-projects.github.io/Flux/',
    linkLabel: 'Open FLUX Live',
    summary:
      'Central hub for academic projects and study materials featuring subject organization, material uploads, and admin access.',
    architectureNotes:
      'Built to centralize student notes, subject materials, and project repositories behind a clean, role-aware academic hub.',
    highlights: [
      'Structured academic materials organized by subject',
      'Dedicated Add Material and Admin Access workflows',
      'Live production academic directory',
    ],
    image: fluxImg,
    imageAlt: 'FLUX Academic Hub live website preview',
  },
  {
    id: 'dostify',
    eyebrow: 'Production · Campus Social',
    title: 'DOSTIFY',
    category: 'web-campus',
    meta: 'Production · Live',
    liveUrl: 'https://dostify-collegefun.github.io/Dostify/#/home',
    linkLabel: 'Open Dostify Live',
    summary:
      'Student-first campus social web app ("Apne Log, Apni Duniya.") featuring quick profile setup, community modes, and college connections.',
    architectureNotes:
      'Lightweight single-page campus social experience with profile onboarding, expressive bilingual modes, and interactive feeds.',
    highlights: [
      'Custom student profile creation and onboarding',
      'Campus-centric community modes and interactive UI',
      'Live production deployment',
    ],
    image: dostifyImg,
    imageAlt: 'Dostify live website preview',
  },
  {
    id: 'face-recognition',
    eyebrow: 'Production · Biometric Portal',
    title: 'Face Recognition',
    category: 'ai-vision',
    meta: 'Production · Live',
    liveUrl: 'https://ashutoshs123445-code.github.io/Face-recognition-/',
    linkLabel: 'Open Face Recognition Live',
    summary:
      'Face recognition identity system with account registration, phone sign-in, biometric verification, and an admin dashboard.',
    architectureNotes:
      'Integrates facial landmark matching with user enrollment, phone sign-in authentication, and an oversight dashboard.',
    highlights: [
      'Account creation paired with facial enrollment',
      'Phone Sign-In and biometric authentication',
      'Dedicated Admin Dashboard for access oversight',
    ],
    image: faceImg,
    imageAlt: 'Face Recognition System live website preview',
  },
];

export const EDUCATION: EducationItem[] = [
  {
    date: 'Jul 2026 — Present',
    title: 'B.Tech / B.E., Artificial Intelligence',
    sub: 'Goel Institute of Technology & Management, Lucknow',
  },
  {
    date: 'Apr 2024 — Mar 2025',
    title: 'Senior Secondary (12th), PCM',
    sub: 'Divya Jyoti Sr. Sec. School, Deoria',
  },
  {
    date: 'Apr 2022 — Mar 2023',
    title: 'Secondary (10th), Science',
    sub: 'Divya Jyoti Sr. Sec. School, Deoria',
  },
];

export const CORE_STRENGTHS: string[] = [
  'Problem-solving',
  'Multitasking',
  'Time management',
  'Comfortable with AI',
];

export const CERTIFICATIONS: string[] = [
  'AI Fundamentals',
  'AI for Brainstorming and Planning',
  'AI for Research and Insights',
  'AI for Content Creation',
  'AI for Data Analysis',
];
