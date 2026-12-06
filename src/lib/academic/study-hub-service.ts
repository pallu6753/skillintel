/**
 * SkillIntel Academic Study Hub Service
 * Organizes university/institutional subjects (1YEAR_22SCHEME_2022-2026 & higher DS semesters),
 * Previous Year Question Papers (PYQs), Study Notes/Guides, and student review tracking
 * with automatic localStorage offline/demo fallback and safe optional Supabase sync.
 */

import { supabase } from "@/integrations/supabase/client";

export const REFERENCE_DRIVE_FOLDER_URL =
  "https://drive.google.com/drive/folders/1IpV9IxwlIXPC1211or24iS09mRntfBOS";

export type SubjectCategory =
  | "Mathematics"
  | "Basic Sciences"
  | "Core Computing"
  | "Engineering Core"
  | "Humanities & Design"
  | "Data Science & Web";

export interface AcademicSubject {
  id: string;
  code: string;
  title: string;
  semester: number;
  scheme: string;
  category: SubjectCategory;
  credits: number;
  description: string;
  driveFolderUrl?: string;
  relatedSkills: string[];
  prepLinks: { label: string; route: string }[];
}

export type ExamType = "Internal Assessment" | "Semester End Exam" | "Model Paper";
export type ResourceAvailability = "Available" | "Pending Information" | "Unavailable";

export interface PyqRecord {
  id: string;
  subjectCode: string;
  subjectTitle: string;
  semester: number;
  year: string;
  scheme: string;
  examType: ExamType;
  availability: ResourceAvailability;
  solutionKeyStatus: ResourceAvailability;
  resourceUrl?: string;
  summary: string;
  curatedBy?: string;
  isCustom?: boolean;
}

export interface StudyNoteRecord {
  id: string;
  subjectCode: string;
  subjectTitle: string;
  semester: number;
  moduleTopic: string;
  availability: ResourceAvailability;
  resourceUrl?: string;
  summary: string;
  keyTopics: string[];
  curatedBy?: string;
  updatedAt: string;
  isCustom?: boolean;
}

export interface StudyProgressEntry {
  itemId: string;
  itemType: "subject" | "pyq" | "note";
  subjectCode: string;
  completed: boolean;
  updatedAt: string;
}

export interface StudyHubMetrics {
  totalSubjects: number;
  subjectsReviewed: number;
  totalNotes: number;
  notesReviewed: number;
  totalPyqs: number;
  pyqsReviewed: number;
  totalTrackedItems: number;
  completedItems: number;
  consistencyPercent: number;
}

export const ACADEMIC_SUBJECTS: AcademicSubject[] = [
  {
    id: "subj-bmats101",
    code: "BMATS101",
    title: "Mathematics-1",
    semester: 1,
    scheme: "2022 Scheme",
    category: "Mathematics",
    credits: 4,
    description: "Differential calculus, modular arithmetic, linear algebra, matrices, and eigenvalues.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["Statistics", "Problem Solving"],
    prepLinks: [
      { label: "Skills Hub", route: "/skills-db" },
      { label: "Aptitude & Math Quiz", route: "/quiz/aptitude" },
    ],
  },
  {
    id: "subj-bmats201",
    code: "BMATS201",
    title: "Mathematics-2",
    semester: 2,
    scheme: "2022 Scheme",
    category: "Mathematics",
    credits: 4,
    description: "Multivariable calculus, vector calculus, ordinary differential equations, and numerical methods.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["Statistics", "Machine Learning"],
    prepLinks: [
      { label: "Skills Hub", route: "/skills-db" },
      { label: "Skill Gap", route: "/skill-gap" },
    ],
  },
  {
    id: "subj-bphys102",
    code: "BPHYS102",
    title: "Applied Physics",
    semester: 1,
    scheme: "2022 Scheme",
    category: "Basic Sciences",
    credits: 4,
    description: "Quantum mechanics fundamentals, lasers, optical fibers, semiconductors, and electrical properties.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["Analytical Thinking"],
    prepLinks: [{ label: "Skills Hub", route: "/skills-db" }],
  },
  {
    id: "subj-bches202",
    code: "BCHES202/102",
    title: "Applied Chemistry",
    semester: 2,
    scheme: "2022 Scheme",
    category: "Basic Sciences",
    credits: 4,
    description: "Electrochemistry, energy storage systems, corrosion science, e-waste, and polymer sensors.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["Research", "Materials Analysis"],
    prepLinks: [{ label: "Skills Hub", route: "/skills-db" }],
  },
  {
    id: "subj-bpops103",
    code: "BPOPS103/203",
    title: "Principles of Programming",
    semester: 1,
    scheme: "2022 Scheme",
    category: "Core Computing",
    credits: 3,
    description: "Structured programming in C: control flow, arrays, functions, pointers, structures, and file I/O.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["C", "Problem Solving"],
    prepLinks: [
      { label: "Coding Practice", route: "/coding-practice" },
      { label: "Skills Hub", route: "/skills-db" },
      { label: "Skill Gap", route: "/skill-gap" },
    ],
  },
  {
    id: "subj-besck104b",
    code: "BESCK104B",
    title: "Basic Electronics and Engineering",
    semester: 1,
    scheme: "2022 Scheme",
    category: "Engineering Core",
    credits: 3,
    description: "PN junctions, BJT/MOSFET amplifiers, operational amplifiers, digital logic gates, and transducers.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["Digital Logic", "Hardware Systems"],
    prepLinks: [{ label: "Skills Hub", route: "/skills-db" }],
  },
  {
    id: "subj-besck204a",
    code: "BESCK204A",
    title: "Introduction to Civil Engineering",
    semester: 2,
    scheme: "2022 Scheme",
    category: "Engineering Core",
    credits: 3,
    description: "Infrastructure systems, statics & equilibrium, structural materials, smart cities, and sustainability.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["Project Planning"],
    prepLinks: [{ label: "Skills Hub", route: "/skills-db" }],
  },
  {
    id: "subj-bcedk103",
    code: "BCEDK103",
    title: "CAD",
    semester: 1,
    scheme: "2022 Scheme",
    category: "Engineering Core",
    credits: 3,
    description: "Computer-Aided Engineering Drawing: orthographic projections, solids, isometric views, and CAE tools.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["CAD", "Spatial Modeling"],
    prepLinks: [{ label: "Skills Hub", route: "/skills-db" }],
  },
  {
    id: "subj-betck105h",
    code: "BETCK105H",
    title: "Introduction to Internet of Things",
    semester: 1,
    scheme: "2022 Scheme",
    category: "Core Computing",
    credits: 3,
    description: "IoT sensing architectures, MQTT/HTTP telemetry, microcontrollers, cloud actuation, and edge analytics.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["Python", "Linux", "Cloud"],
    prepLinks: [
      { label: "Skills Hub", route: "/skills-db" },
      { label: "Skill Gap", route: "/skill-gap" },
    ],
  },
  {
    id: "subj-idt",
    code: "BIDTK158/258",
    title: "Innovation and Design Thinking (IDT)",
    semester: 1,
    scheme: "2022 Scheme",
    category: "Humanities & Design",
    credits: 1,
    description: "Empathize-define-ideate-prototype-test lifecycle, empathy mapping, and rapid product validation.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["Communication", "Problem Solving"],
    prepLinks: [{ label: "Skill Gap", route: "/skill-gap" }],
  },
  {
    id: "subj-bico107",
    code: "BICO107",
    title: "Indian Constitution & Engineering Ethics",
    semester: 1,
    scheme: "2022 Scheme",
    category: "Humanities & Design",
    credits: 1,
    description: "Fundamental rights, directive principles, governance structure, and professional engineering ethics.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["Communication"],
    prepLinks: [{ label: "Skills Hub", route: "/skills-db" }],
  },
  {
    id: "subj-bengk106",
    code: "BENGK106",
    title: "Communicative English",
    semester: 1,
    scheme: "2022 Scheme",
    category: "Humanities & Design",
    credits: 1,
    description: "Phonetics, technical writing, comprehension, presentation clarity, and interview articulation.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["Communication"],
    prepLinks: [{ label: "Interview Prep", route: "/interview-simulator" }],
  },
  {
    id: "subj-bkskk107",
    code: "BKSKK107",
    title: "Samskruthika Kannada",
    semester: 2,
    scheme: "2022 Scheme",
    category: "Humanities & Design",
    credits: 1,
    description: "Regional literature, cultural heritage texts, technical terminology, and structured prose.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["Communication"],
    prepLinks: [{ label: "Skills Hub", route: "/skills-db" }],
  },
  {
    id: "subj-bkbkk107",
    code: "BKBKK107",
    title: "Balake Kannada",
    semester: 2,
    scheme: "2022 Scheme",
    category: "Humanities & Design",
    credits: 1,
    description: "Functional spoken and written Kannada conversation for daily and workplace communication.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["Communication"],
    prepLinks: [{ label: "Skills Hub", route: "/skills-db" }],
  },
  {
    id: "subj-webprog",
    code: "WEB202/358",
    title: "Web Programming",
    semester: 3,
    scheme: "2022 Scheme",
    category: "Data Science & Web",
    credits: 3,
    description: "Semantic HTML5, responsive CSS3, DOM scripting with JavaScript, REST APIs, and modern React patterns.",
    driveFolderUrl: REFERENCE_DRIVE_FOLDER_URL,
    relatedSkills: ["HTML", "CSS", "JavaScript", "React"],
    prepLinks: [
      { label: "Coding Practice", route: "/coding-practice" },
      { label: "Skills Hub", route: "/skills-db" },
      { label: "Skill Gap", route: "/skill-gap" },
    ],
  },
  {
    id: "subj-bcs401",
    code: "BCS401",
    title: "Analysis & Design of Algorithms",
    semester: 4,
    scheme: "2022 Scheme",
    category: "Core Computing",
    credits: 4,
    description: "Asymptotic complexity, divide-and-conquer, dynamic programming, greedy algorithms, and graph traversal.",
    relatedSkills: ["Python", "Java", "Problem Solving"],
    prepLinks: [
      { label: "Coding Practice", route: "/coding-practice" },
      { label: "Skill Gap", route: "/skill-gap" },
    ],
  },
  {
    id: "subj-bds502",
    code: "BDS502",
    title: "Database Management Systems & SQL",
    semester: 5,
    scheme: "2022 Scheme",
    category: "Data Science & Web",
    credits: 4,
    description: "Relational algebra, 3NF normalization, B-Tree indexing, ACID transactions, and analytical SQL.",
    relatedSkills: ["SQL", "PostgreSQL", "MongoDB"],
    prepLinks: [
      { label: "SQL Challenges", route: "/coding-practice" },
      { label: "Skills Hub", route: "/skills-db" },
    ],
  },
  {
    id: "subj-bds601",
    code: "BDS601",
    title: "Machine Learning & Applied AI",
    semester: 6,
    scheme: "2022 Scheme",
    category: "Data Science & Web",
    credits: 4,
    description: "Supervised regression/classification, SVMs, ensembles, model validation, and feature engineering.",
    relatedSkills: ["Python", "Machine Learning", "Scikit-Learn", "Statistics"],
    prepLinks: [
      { label: "Career Intel", route: "/career" },
      { label: "Coding Practice", route: "/coding-practice" },
      { label: "Skill Gap", route: "/skill-gap" },
    ],
  },
  {
    id: "subj-bds602",
    code: "BDS602",
    title: "Data Visualization & BI Analytics",
    semester: 6,
    scheme: "2022 Scheme",
    category: "Data Science & Web",
    credits: 3,
    description: "Visual encodings, executive KPI dashboards, DAX/Power BI workflows, and storytelling with data.",
    relatedSkills: ["Power BI", "Data Visualization", "Tableau", "Excel"],
    prepLinks: [
      { label: "Skills Hub", route: "/skills-db" },
      { label: "Skill Gap", route: "/skill-gap" },
    ],
  },
];

export const DEFAULT_PYQS: PyqRecord[] = [
  {
    id: "pyq-bmats101-see-2024",
    subjectCode: "BMATS101",
    subjectTitle: "Mathematics-1",
    semester: 1,
    year: "2024",
    scheme: "2022 Scheme",
    examType: "Semester End Exam",
    availability: "Available",
    solutionKeyStatus: "Pending Information",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Covers polar curves, Taylor series, rank/echelon matrices, and eigenvalues (Drive Repository).",
  },
  {
    id: "pyq-bmats101-model-2023",
    subjectCode: "BMATS101",
    subjectTitle: "Mathematics-1",
    semester: 1,
    year: "2023",
    scheme: "2022 Scheme",
    examType: "Model Paper",
    availability: "Available",
    solutionKeyStatus: "Available",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Official 2022-scheme blueprint question bank with module-wise marks distribution.",
  },
  {
    id: "pyq-bmats201-see-2024",
    subjectCode: "BMATS201",
    subjectTitle: "Mathematics-2",
    semester: 2,
    year: "2024",
    scheme: "2022 Scheme",
    examType: "Semester End Exam",
    availability: "Available",
    solutionKeyStatus: "Pending Information",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Multiple integrals, Green's/Stokes' theorems, higher-order ODEs, and Finite Differences.",
  },
  {
    id: "pyq-bphys102-see-2024",
    subjectCode: "BPHYS102",
    subjectTitle: "Applied Physics",
    semester: 1,
    year: "2024",
    scheme: "2022 Scheme",
    examType: "Semester End Exam",
    availability: "Available",
    solutionKeyStatus: "Pending Information",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Schrodinger equation derivations, optical fiber attenuation, and Fermi-Dirac statistics.",
  },
  {
    id: "pyq-bches202-ia-2024",
    subjectCode: "BCHES202/102",
    subjectTitle: "Applied Chemistry",
    semester: 2,
    year: "2024",
    scheme: "2022 Scheme",
    examType: "Internal Assessment",
    availability: "Pending Information",
    solutionKeyStatus: "Unavailable",
    summary: "Internal Assessment-II battery chemistry & sensor question set awaiting faculty upload.",
  },
  {
    id: "pyq-bpops103-see-2024",
    subjectCode: "BPOPS103/203",
    subjectTitle: "Principles of Programming",
    semester: 1,
    year: "2024",
    scheme: "2022 Scheme",
    examType: "Semester End Exam",
    availability: "Available",
    solutionKeyStatus: "Available",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "C pointers, recursion, matrix multiplication, string parsing, and file handling problems.",
  },
  {
    id: "pyq-besck104b-model-2023",
    subjectCode: "BESCK104B",
    subjectTitle: "Basic Electronics and Engineering",
    semester: 1,
    year: "2023",
    scheme: "2022 Scheme",
    examType: "Model Paper",
    availability: "Available",
    solutionKeyStatus: "Pending Information",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Bridge rectifiers, op-amp summing/integrator circuits, Boolean minimization, and embedded overview.",
  },
  {
    id: "pyq-betck105h-see-2024",
    subjectCode: "BETCK105H",
    subjectTitle: "Introduction to Internet of Things",
    semester: 1,
    year: "2024",
    scheme: "2022 Scheme",
    examType: "Semester End Exam",
    availability: "Available",
    solutionKeyStatus: "Pending Information",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "IoT protocol stack, LoRaWAN vs Zigbee comparisons, and smart-home architecture diagrams.",
  },
  {
    id: "pyq-webprog-see-2024",
    subjectCode: "WEB202/358",
    subjectTitle: "Web Programming",
    semester: 3,
    year: "2024",
    scheme: "2022 Scheme",
    examType: "Semester End Exam",
    availability: "Available",
    solutionKeyStatus: "Available",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Semantic forms, Flexbox/Grid layout debugging, async JS fetch patterns, and DOM state updates.",
  },
  {
    id: "pyq-bds502-ia-2025",
    subjectCode: "BDS502",
    subjectTitle: "Database Management Systems & SQL",
    semester: 5,
    year: "2025",
    scheme: "2022 Scheme",
    examType: "Internal Assessment",
    availability: "Unavailable",
    solutionKeyStatus: "Pending Information",
    summary: "2025 Internal Assessment paper not yet published; use Coding Practice SQL suite meanwhile.",
  },
  {
    id: "pyq-bds601-model-2025",
    subjectCode: "BDS601",
    subjectTitle: "Machine Learning & Applied AI",
    semester: 6,
    year: "2025",
    scheme: "2022 Scheme",
    examType: "Model Paper",
    availability: "Available",
    solutionKeyStatus: "Available",
    summary: "Bias-variance tradeoff, gradient descent derivations, ROC-AUC, and ensemble bagging/boosting.",
  },
];

export const DEFAULT_NOTES: StudyNoteRecord[] = [
  {
    id: "note-bmats101-m1",
    subjectCode: "BMATS101",
    subjectTitle: "Mathematics-1",
    semester: 1,
    moduleTopic: "Module 1 & 2: Calculus, Polar Curves & Linear Algebra",
    availability: "Available",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Formula sheet covering radius of curvature, partial derivatives, Jacobians, and Gauss-Jordan elimination.",
    keyTopics: ["Polar Curvature", "Maclaurin Series", "Eigenvalues & Cayley-Hamilton"],
    updatedAt: "2026-01-15",
  },
  {
    id: "note-bmats201-m3",
    subjectCode: "BMATS201",
    subjectTitle: "Mathematics-2",
    semester: 2,
    moduleTopic: "Module 3: Vector Calculus & Differential Equations",
    availability: "Available",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Gradient, divergence, curl identities with solved boundary-value problems.",
    keyTopics: ["Green's Theorem", "Cauchy-Euler ODE", "Simpson's 1/3 Rule"],
    updatedAt: "2026-01-15",
  },
  {
    id: "note-bphys102-m2",
    subjectCode: "BPHYS102",
    subjectTitle: "Applied Physics",
    semester: 1,
    moduleTopic: "Module 1–3: Quantum Mechanics, Lasers & Optical Fibers",
    availability: "Available",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Heisenberg uncertainty, wave function normalization, Einstein coefficients, and numerical aperture.",
    keyTopics: ["Particle in 1D Box", "Population Inversion", "Superconductivity"],
    updatedAt: "2026-01-15",
  },
  {
    id: "note-bpops103-m4",
    subjectCode: "BPOPS103/203",
    subjectTitle: "Principles of Programming",
    semester: 1,
    moduleTopic: "Modules 1–5: C Syntax, Arrays, Strings & Pointers",
    availability: "Available",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Complete traced examples for C sorting/searching, recursion, pointer arithmetic, and structures.",
    keyTopics: ["Binary Search & Bubble Sort", "Dynamic Memory (malloc/calloc)", "Structs & Unions"],
    updatedAt: "2026-01-20",
  },
  {
    id: "note-besck104b-m1",
    subjectCode: "BESCK104B",
    subjectTitle: "Basic Electronics and Engineering",
    semester: 1,
    moduleTopic: "Module 1–2: Semiconductor Diodes, Rectifiers & Op-Amps",
    availability: "Available",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Waveforms and ripple calculations for half/full-wave rectifiers plus ideal op-amp configurations.",
    keyTopics: ["Zener Regulation", "Inverting/Non-Inverting Op-Amp", "Logic Gates"],
    updatedAt: "2026-01-18",
  },
  {
    id: "note-bcedk103-cad",
    subjectCode: "BCEDK103",
    subjectTitle: "CAD",
    semester: 1,
    moduleTopic: "First-Angle Orthographic & Isometric Projections Guide",
    availability: "Available",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Step-by-step projection rules for points, lines inclined to HP/VP, prisms, and pyramids.",
    keyTopics: ["Trace & True Length", "Section of Solids", "Isometric Scale"],
    updatedAt: "2026-01-18",
  },
  {
    id: "note-betck105h-iot",
    subjectCode: "BETCK105H",
    subjectTitle: "Introduction to Internet of Things",
    semester: 1,
    moduleTopic: "IoT Sensing, Connectivity & Edge Prototyping",
    availability: "Available",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "MQTT pub/sub model, CoAP REST mapping, Arduino/ESP32 pinout, and cloud gateway architectures.",
    keyTopics: ["MQTT vs CoAP", "Smart Sensors", "Actuator Relay Interface"],
    updatedAt: "2026-01-22",
  },
  {
    id: "note-webprog-react",
    subjectCode: "WEB202/358",
    subjectTitle: "Web Programming",
    semester: 3,
    moduleTopic: "DOM, Async Fetch & Component State Handbook",
    availability: "Available",
    resourceUrl: REFERENCE_DRIVE_FOLDER_URL,
    summary: "Modern semantic HTML5 landmarks, CSS Flexbox/Grid cheatsheet, Promises/async-await, and form validation.",
    keyTopics: ["CSS Grid & Flexbox", "Fetch API & JSON", "State Lifting & Props"],
    updatedAt: "2026-02-01",
  },
  {
    id: "note-bds502-sql",
    subjectCode: "BDS502",
    subjectTitle: "Database Management Systems & SQL",
    semester: 5,
    moduleTopic: "Normalization (1NF–BCNF) & SQL Window Functions",
    availability: "Available",
    summary: "Practical guide to functional dependencies, lossless joins, and OVER (PARTITION BY) analytics.",
    keyTopics: ["BCNF Decomposition", "RANK / DENSE_RANK", "Indexing & Query Plans"],
    updatedAt: "2026-02-04",
  },
  {
    id: "note-bds601-ml",
    subjectCode: "BDS601",
    subjectTitle: "Machine Learning & Applied AI",
    semester: 6,
    moduleTopic: "Model Evaluation, Cross-Validation & Ensembles",
    availability: "Pending Information",
    summary: "Module 4 deep-learning lab handout pending faculty upload.",
    keyTopics: ["Precision-Recall vs ROC", "XGBoost / Random Forest", "Regularization (L1/L2)"],
    updatedAt: "2026-02-10",
  },
];

const PROGRESS_STORAGE_PREFIX = "skillintel_study_hub_progress_";
const CUSTOM_NOTES_STORAGE_KEY = "skillintel_study_hub_custom_notes_v1";
const CUSTOM_PYQS_STORAGE_KEY = "skillintel_study_hub_custom_pyqs_v1";

function isCloudUuid(val?: string | null): boolean {
  return Boolean(
    val &&
      val !== "current" &&
      !val.startsWith("demo-") &&
      !val.startsWith("offline-") &&
      !val.startsWith("csv-")
  );
}

export function loadStudyProgress(userId: string): Record<string, StudyProgressEntry> {
  try {
    const raw = localStorage.getItem(`${PROGRESS_STORAGE_PREFIX}${userId}`);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, StudyProgressEntry>;
  } catch {
    return {};
  }
}

export async function toggleStudyItemProgress(params: {
  userId: string;
  profileId?: string;
  itemId: string;
  itemType: "subject" | "pyq" | "note";
  subjectCode: string;
}): Promise<Record<string, StudyProgressEntry>> {
  const current = loadStudyProgress(params.userId);
  const existing = current[params.itemId];
  const nextCompleted = !existing?.completed;
  const nowIso = new Date().toISOString();

  const updated: Record<string, StudyProgressEntry> = {
    ...current,
    [params.itemId]: {
      itemId: params.itemId,
      itemType: params.itemType,
      subjectCode: params.subjectCode,
      completed: nextCompleted,
      updatedAt: nowIso,
    },
  };

  try {
    localStorage.setItem(`${PROGRESS_STORAGE_PREFIX}${params.userId}`, JSON.stringify(updated));
  } catch {
    // ignore storage limits
  }

  // Optional Supabase cloud persistence when online with UUID student profile
  if (isCloudUuid(params.userId) && isCloudUuid(params.profileId)) {
    try {
      await supabase.from("skill_progress").upsert(
        {
          student_id: params.profileId!,
          user_id: params.userId,
          skill: `${params.subjectCode}:${params.itemId}`,
          action_type: `study_${params.itemType}`,
          status: nextCompleted ? "completed" : "in_progress",
          completed_at: nextCompleted ? nowIso : null,
          updated_at: nowIso,
        },
        { onConflict: "student_id,skill,action_type" }
      );
    } catch {
      // Offline / schema fallback handled locally
    }
  }

  window.dispatchEvent(
    new CustomEvent("skillintel_study_hub_updated", { detail: { userId: params.userId } })
  );
  return updated;
}

export function loadCustomNotes(): StudyNoteRecord[] {
  try {
    const raw = localStorage.getItem(CUSTOM_NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudyNoteRecord[]) : [];
  } catch {
    return [];
  }
}

export function loadCustomPyqs(): PyqRecord[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PYQS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PyqRecord[]) : [];
  } catch {
    return [];
  }
}

export function getAllNotes(): StudyNoteRecord[] {
  return [...loadCustomNotes(), ...DEFAULT_NOTES];
}

export function getAllPyqs(): PyqRecord[] {
  return [...loadCustomPyqs(), ...DEFAULT_PYQS];
}

export function addFacultyCuratedNote(input: {
  subjectCode: string;
  moduleTopic: string;
  summary: string;
  keyTopics?: string[];
  resourceUrl?: string;
  curatedBy: string;
}): StudyNoteRecord {
  const subject = ACADEMIC_SUBJECTS.find((s) => s.code === input.subjectCode);
  const record: StudyNoteRecord = {
    id: `note-custom-${Date.now()}`,
    subjectCode: input.subjectCode,
    subjectTitle: subject?.title ?? input.subjectCode,
    semester: subject?.semester ?? 1,
    moduleTopic: input.moduleTopic.trim(),
    availability: "Available",
    resourceUrl: input.resourceUrl?.trim() || undefined,
    summary: input.summary.trim(),
    keyTopics: input.keyTopics?.filter(Boolean) ?? [],
    curatedBy: input.curatedBy,
    updatedAt: new Date().toISOString().split("T")[0],
    isCustom: true,
  };
  const updated = [record, ...loadCustomNotes()];
  try {
    localStorage.setItem(CUSTOM_NOTES_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent("skillintel_study_hub_updated"));
  return record;
}

export function addFacultyCuratedPyq(input: {
  subjectCode: string;
  year: string;
  examType: ExamType;
  summary: string;
  resourceUrl?: string;
  solutionKeyAvailable?: boolean;
  curatedBy: string;
}): PyqRecord {
  const subject = ACADEMIC_SUBJECTS.find((s) => s.code === input.subjectCode);
  const record: PyqRecord = {
    id: `pyq-custom-${Date.now()}`,
    subjectCode: input.subjectCode,
    subjectTitle: subject?.title ?? input.subjectCode,
    semester: subject?.semester ?? 1,
    year: input.year.trim() || String(new Date().getFullYear()),
    scheme: subject?.scheme ?? "2022 Scheme",
    examType: input.examType,
    availability: input.resourceUrl?.trim() ? "Available" : "Pending Information",
    solutionKeyStatus: input.solutionKeyAvailable ? "Available" : "Pending Information",
    resourceUrl: input.resourceUrl?.trim() || undefined,
    summary: input.summary.trim(),
    curatedBy: input.curatedBy,
    isCustom: true,
  };
  const updated = [record, ...loadCustomPyqs()];
  try {
    localStorage.setItem(CUSTOM_PYQS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent("skillintel_study_hub_updated"));
  return record;
}

export function filterSubjects(
  subjects: AcademicSubject[],
  options: { query?: string; semester?: number | "all"; category?: SubjectCategory | "all" }
): AcademicSubject[] {
  const q = (options.query ?? "").trim().toLowerCase();
  return subjects.filter((s) => {
    const matchesQuery =
      !q ||
      s.code.toLowerCase().includes(q) ||
      s.title.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.relatedSkills.some((sk) => sk.toLowerCase().includes(q));
    const matchesSemester =
      options.semester === undefined ||
      options.semester === "all" ||
      s.semester === options.semester;
    const matchesCategory =
      options.category === undefined ||
      options.category === "all" ||
      s.category === options.category;
    return matchesQuery && matchesSemester && matchesCategory;
  });
}

export function filterPyqs(
  pyqs: PyqRecord[],
  options: { subjectCode?: string | "all"; year?: string | "all"; examType?: ExamType | "all" }
): PyqRecord[] {
  return pyqs.filter((p) => {
    const matchesSubject =
      !options.subjectCode || options.subjectCode === "all" || p.subjectCode === options.subjectCode;
    const matchesYear = !options.year || options.year === "all" || p.year === options.year;
    const matchesType =
      !options.examType || options.examType === "all" || p.examType === options.examType;
    return matchesSubject && matchesYear && matchesType;
  });
}

export function filterNotes(
  notes: StudyNoteRecord[],
  options: { subjectCode?: string | "all"; query?: string }
): StudyNoteRecord[] {
  const q = (options.query ?? "").trim().toLowerCase();
  return notes.filter((n) => {
    const matchesSubject =
      !options.subjectCode || options.subjectCode === "all" || n.subjectCode === options.subjectCode;
    const matchesQuery =
      !q ||
      n.moduleTopic.toLowerCase().includes(q) ||
      n.summary.toLowerCase().includes(q) ||
      n.subjectTitle.toLowerCase().includes(q) ||
      n.keyTopics.some((t) => t.toLowerCase().includes(q));
    return matchesSubject && matchesQuery;
  });
}

export function computeStudyHubMetrics(
  userId: string,
  notes: StudyNoteRecord[] = getAllNotes(),
  pyqs: PyqRecord[] = getAllPyqs(),
  progressOverride?: Record<string, StudyProgressEntry>
): StudyHubMetrics {
  const progress = progressOverride ?? loadStudyProgress(userId);
  const subjectsReviewed = ACADEMIC_SUBJECTS.filter((s) => progress[s.id]?.completed).length;
  const notesReviewed = notes.filter((n) => progress[n.id]?.completed).length;
  const pyqsReviewed = pyqs.filter((p) => progress[p.id]?.completed).length;

  const totalTrackedItems = ACADEMIC_SUBJECTS.length + notes.length + pyqs.length;
  const completedItems = subjectsReviewed + notesReviewed + pyqsReviewed;
  const consistencyPercent =
    totalTrackedItems > 0 ? Math.round((completedItems / totalTrackedItems) * 100) : 0;

  return {
    totalSubjects: ACADEMIC_SUBJECTS.length,
    subjectsReviewed,
    totalNotes: notes.length,
    notesReviewed,
    totalPyqs: pyqs.length,
    pyqsReviewed,
    totalTrackedItems,
    completedItems,
    consistencyPercent,
  };
}
