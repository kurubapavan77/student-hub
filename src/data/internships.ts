export interface VerifiedInternship {
  id: string;
  title: string;
  organization: string;
  category: 'Open Source & Fellowships' | 'Software & Cloud' | 'AI & Research' | 'Cybersecurity & Data';
  location: string;
  verificationStatus: 'Verified Official Portal' | 'Seasonal Cycle — Verify Deadlines' | 'Cycle Closed / Check Next Cohort';
  sourceNote: string;
  eligibility: string[];
  requiredSkills: string[];
  applicationGuidance: string[];
  resumeTips: string[];
  interviewPrep: string[];
  officialUrl: string;
}

export const VERIFIED_INTERNSHIPS: VerifiedInternship[] = [
  {
    id: 'gsoc',
    title: 'Google Summer of Code (GSoC)',
    organization: 'Google Open Source & Mentoring Orgs',
    category: 'Open Source & Fellowships',
    location: 'Remote (Global)',
    verificationStatus: 'Verified Official Portal',
    sourceNote: 'Official recurring annual open-source mentorship program; verify active cohort dates directly on the official portal.',
    eligibility: [
      '18 years or older at the time of registration',
      'New or beginner contributors to open source (students and career switchers eligible)',
      'Eligible to work in your country of residence during the program window'
    ],
    requiredSkills: ['Git & GitHub', 'Language matching chosen org (Python, C++, TypeScript, Rust, Java)', 'Reading large codebases', 'Technical writing'],
    applicationGuidance: [
      'Browse the accepted mentoring organizations list early and narrow down to 1–2 projects you genuinely enjoy.',
      'Make 2–4 small, thoughtful pull requests or bug fixes before proposal submissions open.',
      'Draft a concrete weekly timeline in your proposal and request mentor feedback early.'
    ],
    resumeTips: [
      'Highlight merged open-source PRs with direct links to issues you resolved.',
      'Emphasize collaborative code review and documentation contributions.'
    ],
    interviewPrep: [
      'Most orgs evaluate via proposal quality and pre-application PRs rather than whiteboard algorithms.',
      'Be ready to walk maintainers through your proposed architecture and edge cases.'
    ],
    officialUrl: 'https://summerofcode.withgoogle.com/'
  },
  {
    id: 'mlh-fellowship',
    title: 'MLH Fellowship (Software Engineering & Open Source)',
    organization: 'Major League Hacking',
    category: 'Open Source & Fellowships',
    location: 'Remote (Global)',
    verificationStatus: 'Verified Official Portal',
    sourceNote: 'Official recurring 12-week fellowship with Spring, Summer, and Fall cohorts.',
    eligibility: [
      'Currently enrolled college student or recent graduate passionate about software engineering',
      'Available 15–30 hours/week depending on part-time or full-time track',
      'Strong sample project repository showing clean, working code you authored'
    ],
    requiredSkills: ['Git', 'JavaScript/TypeScript or Python', 'Web or Backend APIs', 'Collaborative communication'],
    applicationGuidance: [
      'Submit a well-documented code sample repository where you wrote the majority of the code.',
      'Include a clear README with setup steps, architecture notes, and screenshots.',
      'Apply 6–8 weeks ahead of the target cohort start date.'
    ],
    resumeTips: [
      'Lead with 2–3 shipped projects that demonstrate independent problem-solving.',
      'Include hackathon builds or campus software tools with measurable outcomes.'
    ],
    interviewPrep: [
      'Expect an introductory behavioral chat followed by a 15-minute live code walkthrough of your submitted project.',
      'Be ready to explain why you chose specific libraries and how you would improve the project next.'
    ],
    officialUrl: 'https://fellowship.mlh.io/'
  },
  {
    id: 'lfx-mentorship',
    title: 'LFX Mentorship Program',
    organization: 'The Linux Foundation',
    category: 'Software & Cloud',
    location: 'Remote (Global)',
    verificationStatus: 'Seasonal Cycle — Verify Deadlines',
    sourceNote: 'Official Linux Foundation mentorship cohorts (Spring, Summer, Fall); individual project deadlines vary by term.',
    eligibility: [
      'Open to students and aspiring cloud/systems developers meeting project prerequisites',
      'Able to commit to the term schedule (12 weeks full-time or 24 weeks part-time)',
      'Clean GitHub/LFX profile with prerequisite task completion when specified'
    ],
    requiredSkills: ['Go, Rust, C, or Python', 'Linux & Docker', 'Kubernetes / Cloud Native basics', 'Git workflows'],
    applicationGuidance: [
      'Check specific prerequisite tasks listed inside each LFX project posting.',
      'Engage respectfully in the project CNCF/LF Slack or GitHub discussions before applying.',
      'Write a focused cover letter explaining how your background maps to the project milestones.'
    ],
    resumeTips: [
      'Include systems coursework (OS, Networking, Distributed Systems) and Linux lab experience.',
      'List containerization or CI/CD automation projects clearly.'
    ],
    interviewPrep: [
      'Mentors often ask about your familiarity with the project issue tracker and local build setup.',
      'Review core Linux, container networking, and Git rebase/commit hygiene.'
    ],
    officialUrl: 'https://mentorship.lfx.linuxfoundation.org/'
  },
  {
    id: 'outreachy',
    title: 'Outreachy Open Source & Open Science Internships',
    organization: 'Software Freedom Conservancy',
    category: 'Open Source & Fellowships',
    location: 'Remote (Global)',
    verificationStatus: 'Seasonal Cycle — Verify Deadlines',
    sourceNote: 'Official twice-yearly internship cohorts (May–August and December–March); check initial application window.',
    eligibility: [
      'Open to applicants worldwide facing under-representation in tech (see official eligibility rules)',
      'Available full-time (30 hrs/week) for the 13-week internship window',
      'Must complete the contribution phase with a participating open-source community'
    ],
    requiredSkills: ['Python, JS, Rust, or UX/Documentation', 'Git', 'Async written communication'],
    applicationGuidance: [
      'Submit the initial eligibility application as soon as the cohort opens.',
      'During the contribution phase, record every contribution carefully on the Outreachy portal.',
      'Focus on consistency and clear communication with mentors over quantity.'
    ],
    resumeTips: [
      'Outreachy emphasizes initial application essays and recorded contributions over traditional resumes.',
      'Detail collaborative teamwork, writing clarity, and community problem-solving.'
    ],
    interviewPrep: [
      'Selection is heavily grounded in your contribution-phase collaboration and final project timeline.',
      'Ask clarifying questions early when scoping your final project milestones.'
    ],
    officialUrl: 'https://www.outreachy.org/'
  },
  {
    id: 'microsoft-university',
    title: 'Microsoft University & Explore Internships',
    organization: 'Microsoft Careers',
    category: 'Software & Cloud',
    location: 'Global / Regional Hubs (Hybrid / On-site)',
    verificationStatus: 'Verified Official Portal',
    sourceNote: 'Official Microsoft University Recruiting portal; openings vary by country and academic recruiting season.',
    eligibility: [
      'Enrolled in a Bachelor’s, Master’s, or PhD program in Computer Science or related STEM field',
      'Returning to school for at least one semester/quarter after completing the internship',
      'Explore program specifically targets 1st and 2nd year undergraduates (where offered)'
    ],
    requiredSkills: ['C#, Java, Python, C++, or TypeScript', 'Data Structures & Algorithms', 'Debugging & Testing'],
    applicationGuidance: [
      'Filter by "Internship" and your country/region directly on Microsoft Careers.',
      'Apply early in the fall/autumn recruiting cycle when most summer roles open.',
      'Tailor your resume to highlight collaborative engineering projects and CS fundamentals.'
    ],
    resumeTips: [
      'Use crisp action-impact bullets showing what you built, with what tech, and measurable outcome.',
      'Keep your resume to 1 page with clean typography and clickable GitHub links.'
    ],
    interviewPrep: [
      'Practice medium-level DSA (arrays, strings, trees, hash maps) while communicating edge cases clearly.',
      'Prepare behavioral stories showing growth mindset, teamwork, and handling ambiguity.'
    ],
    officialUrl: 'https://careers.microsoft.com/students/us/en'
  },
  {
    id: 'google-students',
    title: 'Google Student & STEP / SWE Internships',
    organization: 'Google Careers',
    category: 'AI & Research',
    location: 'Global Engineering Hubs',
    verificationStatus: 'Verified Official Portal',
    sourceNote: 'Official Google Careers Students portal; regional deadlines and STEP/SWE windows open seasonally.',
    eligibility: [
      'Currently pursuing a Bachelor’s, Master’s, or PhD degree in Computer Science or related technical field',
      'Returning to full-time education after the internship concludes',
      'Experience coding in one or more general-purpose languages (C++, Java, Python, Go, JS)'
    ],
    requiredSkills: ['Algorithms & Data Structures', 'Python / C++ / Java / Go', 'Software Testing', 'System Fundamentals'],
    applicationGuidance: [
      'Check region-specific postings on buildyourfuture.withgoogle.com and Google Careers.',
      'Ensure your transcript dates and expected graduation month are accurate on your resume.',
      'Apply promptly when your region’s window opens—many roles review on a rolling basis.'
    ],
    resumeTips: [
      'Quantify scale, latency improvements, or test coverage in your technical projects.',
      'List relevant university coursework only if you are in 1st or 2nd year with fewer projects.'
    ],
    interviewPrep: [
      'Focus on clean, bug-free code on a plain editor (Google Docs style) without autocomplete.',
      'Practice analyzing time/space complexity and testing your code manually with small examples.'
    ],
    officialUrl: 'https://buildyourfuture.withgoogle.com/internships'
  },
  {
    id: 'amazon-university',
    title: 'Amazon University Talent — SDE & Data Internships',
    organization: 'Amazon Jobs',
    category: 'Software & Cloud',
    location: 'Global / Regional Tech Centers',
    verificationStatus: 'Verified Official Portal',
    sourceNote: 'Official Amazon Student Programs portal; regional availability and timelines vary by country.',
    eligibility: [
      'Currently enrolled in an accredited undergraduate or graduate degree in CS, Engineering, or Data',
      'Expected graduation date after the internship end date',
      'Strong foundation in object-oriented design and problem solving'
    ],
    requiredSkills: ['Java, Python, or C++', 'Data Structures & Algorithms', 'OOP Design', 'SQL / Cloud Basics'],
    applicationGuidance: [
      'Submit through the official Amazon University Talent portal for your geographic region.',
      'Expect an online coding and work-style assessment as an early screening step.',
      'Review Amazon’s Leadership Principles alongside technical preparation.'
    ],
    resumeTips: [
      'Include ownership examples—projects where you identified a bottleneck and fixed it end-to-end.',
      'Keep skill lists honest and focused on technologies you can defend in live interviews.'
    ],
    interviewPrep: [
      'Prepare structured STAR stories mapped to Ownership, Dive Deep, Learn and Be Curious, and Deliver Results.',
      'Practice clean modular code for trees, graphs, sliding windows, and hash tables.'
    ],
    officialUrl: 'https://www.amazon.jobs/en/teams/university-tech'
  },
  {
    id: 'github-campus-octernships',
    title: 'GitHub Education & Open Source Campus Programs',
    organization: 'GitHub Education',
    category: 'Cybersecurity & Data',
    location: 'Remote / Campus',
    verificationStatus: 'Cycle Closed / Check Next Cohort',
    sourceNote: 'Note: GitHub Octernships cohorts pause/rotate periodically—verify active status on GitHub Education before preparing an application.',
    eligibility: [
      'Verified student status via GitHub Student Developer Pack (official .edu or student ID)',
      'Active GitHub portfolio demonstrating consistent commits and collaborative projects',
      'Eligibility varies by specific partner track when cohorts reopen'
    ],
    requiredSkills: ['Git & GitHub Actions', 'TypeScript / Python', 'Open Source Collaboration', 'Documentation'],
    applicationGuidance: [
      'Verify your student status in GitHub Education first so you receive cohort announcements.',
      'Use the time between cohorts to polish 2 flagship repositories and earn Student Pack cloud credits.',
      'Never rely on third-party aggregator sites claiming active Octernship seats without checking GitHub Education directly.'
    ],
    resumeTips: [
      'Pin your 4 strongest repositories on your GitHub profile with clear live demo or architecture docs.',
      'Show CI workflows and automated tests inside your projects.'
    ],
    interviewPrep: [
      'Be ready to discuss Git branching workflows, code review etiquette, and CI automation.',
      'Practice debugging failing tests in unfamiliar repositories.'
    ],
    officialUrl: 'https://education.github.com/'
  }
];
