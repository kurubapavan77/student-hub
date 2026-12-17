export interface CareerOption {
  id: string;
  title: string;
  category: 'Artificial Intelligence' | 'Software & Web' | 'Data & Analytics' | 'Infrastructure & Security' | 'Design & Product';
  overview: string;
  requiredSkills: string[];
  requiredKnowledge: string[];
  roadmapStages: {
    stage: string;
    duration: string;
    focus: string;
  }[];
  suggestedProjects: {
    title: string;
    description: string;
    skillsUsed: string[];
  }[];
  preparationSteps: string[];
}

export const CAREER_PATHS: CareerOption[] = [
  {
    id: 'ai-engineer',
    title: 'AI Engineer',
    category: 'Artificial Intelligence',
    overview:
      'Designs, integrates, and deploys applied AI systems—combining large language models, retrieval pipelines, evaluation harnesses, and scalable API backends into real user products.',
    requiredSkills: ['Python', 'TypeScript', 'REST APIs', 'Prompt Engineering', 'Vector Databases', 'Evaluation Frameworks', 'Git'],
    requiredKnowledge: [
      'LLM context windows, structured JSON outputs, and tool calling',
      'Retrieval-Augmented Generation (RAG) architecture and chunking',
      'Latency, token cost, and safety/hallucination mitigation',
      'Backend API design, caching, and streaming responses'
    ],
    roadmapStages: [
      { stage: '01. Core Programming & Web APIs', duration: '4–6 weeks', focus: 'Python or TypeScript backend services, JSON schemas, async HTTP calls' },
      { stage: '02. Applied LLM Integration', duration: '4 weeks', focus: 'Structured outputs, multi-turn memory, grounding, and streaming' },
      { stage: '03. Retrieval & Evaluation', duration: '4–6 weeks', focus: 'Embeddings, semantic search, automated test sets, and reliability checks' },
      { stage: '04. Production Deployment', duration: '4 weeks', focus: 'Rate limiting, observability, security boundaries, and portfolio demos' }
    ],
    suggestedProjects: [
      {
        title: 'Course Syllabus Q&A Assistant',
        description: 'Upload lecture PDFs and build a cited question-answering tool using embeddings and page-level references.',
        skillsUsed: ['TypeScript', 'Embeddings', 'React', 'Node.js']
      },
      {
        title: 'Automated Code Review Rubric Checker',
        description: 'Build a CLI or web service that checks student pull requests against style and security checklists using structured schemas.',
        skillsUsed: ['Python', 'JSON Schema', 'GitHub API']
      }
    ],
    preparationSteps: [
      'Master one backend stack (Node.js/TypeScript or Python/FastAPI) before specializing in AI tooling.',
      'Build 2 end-to-end AI apps with clear evaluation metrics instead of simple chat wrappers.',
      'Document architecture decisions, failure modes, and latency trade-offs in your project READMEs.',
      'Practice explaining API security, input validation, and cost controls in technical interviews.'
    ]
  },
  {
    id: 'ml-engineer',
    title: 'Machine Learning Engineer',
    category: 'Artificial Intelligence',
    overview:
      'Builds, trains, validates, and productionizes predictive and deep learning models from raw datasets through reproducible training pipelines and inference services.',
    requiredSkills: ['Python', 'PyTorch', 'scikit-learn', 'NumPy', 'Pandas', 'SQL', 'Docker'],
    requiredKnowledge: [
      'Linear algebra, probability, calculus, and optimization',
      'Supervised and unsupervised algorithms, feature engineering, cross-validation',
      'Overfitting diagnosis, bias-variance trade-off, and evaluation metrics',
      'Model serving, experiment tracking, and data versioning'
    ],
    roadmapStages: [
      { stage: '01. Math & Python Foundations', duration: '6 weeks', focus: 'NumPy, Pandas, probability distributions, and linear algebra intuition' },
      { stage: '02. Classical Machine Learning', duration: '6 weeks', focus: 'Regression, trees, ensembles, clustering, and scikit-learn pipelines' },
      { stage: '03. Deep Learning with PyTorch', duration: '6–8 weeks', focus: 'Neural networks, CNNs, transformers, training loops, and regularization' },
      { stage: '04. MLOps & Serving', duration: '4 weeks', focus: 'FastAPI model endpoints, Docker containers, and baseline monitoring' }
    ],
    suggestedProjects: [
      {
        title: 'Campus Energy Demand Forecaster',
        description: 'Predict hourly building electricity load using time-series features, baseline comparisons, and error analysis.',
        skillsUsed: ['Python', 'scikit-learn', 'Pandas']
      },
      {
        title: 'Plant Disease Image Classifier',
        description: 'Fine-tune a vision backbone in PyTorch with confusion-matrix diagnostics and a lightweight web inference demo.',
        skillsUsed: ['PyTorch', 'FastAPI', 'Docker']
      }
    ],
    preparationSteps: [
      'Focus deeply on clean data splitting (preventing data leakage) and strong baseline models.',
      'Implement core algorithms from scratch once to cement mathematical understanding.',
      'Publish reproducible notebooks with clear error analysis and dataset citations.',
      'Prepare for both Python coding rounds and ML fundamentals interviews.'
    ]
  },
  {
    id: 'software-developer',
    title: 'Software Developer',
    category: 'Software & Web',
    overview:
      'Architects, writes, tests, and maintains reliable software systems across backend services, desktop/mobile apps, and distributed infrastructure.',
    requiredSkills: ['Java or C++ or TypeScript', 'Data Structures & Algorithms', 'SQL', 'Git', 'Testing', 'Linux'],
    requiredKnowledge: [
      'Object-oriented and modular software design',
      'Time and space complexity analysis (DSA)',
      'Relational databases, indexing, and transactions',
      'Unit/integration testing, debugging, and version control workflows'
    ],
    roadmapStages: [
      { stage: '01. Core Language & Git', duration: '4–6 weeks', focus: 'Write clean modular programs in Java, Python, C++, or TypeScript' },
      { stage: '02. Data Structures & Algorithms', duration: '8–10 weeks', focus: 'Arrays, trees, graphs, recursion, dynamic programming, and complexity' },
      { stage: '03. Databases & Backend Services', duration: '6 weeks', focus: 'SQL modeling, REST APIs, authentication, and error handling' },
      { stage: '04. Testing & System Design Basics', duration: '4 weeks', focus: 'Automated tests, caching, queues, and clean system documentation' }
    ],
    suggestedProjects: [
      {
        title: 'University Course Scheduling Engine',
        description: 'Build a conflict-free timetable solver with constraint checks, REST endpoints, and unit tests.',
        skillsUsed: ['Java or TypeScript', 'Graphs', 'PostgreSQL']
      },
      {
        title: 'Distributed Task Queue Worker',
        description: 'Implement a job runner with retries, exponential backoff, and structured execution logs.',
        skillsUsed: ['Node.js or Go', 'Redis', 'SQL']
      }
    ],
    preparationSteps: [
      'Solve 120–150 curated DSA problems focusing on patterns rather than memorization.',
      'Build 2 backend-heavy projects with automated test suites and clean READMEs.',
      'Practice reading existing codebases and writing clear pull request descriptions.',
      'Do mock coding interviews explaining your thought process out loud.'
    ]
  },
  {
    id: 'web-developer',
    title: 'Web Developer',
    category: 'Software & Web',
    overview:
      'Creates fast, accessible, responsive full-stack web applications connecting intuitive browser interfaces with secure APIs and persistent databases.',
    requiredSkills: ['HTML5', 'CSS3 / Tailwind CSS', 'TypeScript', 'React', 'Node.js', 'PostgreSQL / Firestore', 'REST APIs'],
    requiredKnowledge: [
      'Semantic HTML, WCAG accessibility, and responsive CSS layouts',
      'Component state management, hooks, and client-side routing',
      'Authentication flows, input validation, and browser security (XSS/CSRF)',
      'Core Web Vitals, bundle optimization, and deployment'
    ],
    roadmapStages: [
      { stage: '01. Semantic Web & Modern CSS', duration: '4 weeks', focus: 'HTML semantics, Flexbox, Grid, Tailwind, and mobile-first accessibility' },
      { stage: '02. JavaScript & TypeScript Mastery', duration: '4–6 weeks', focus: 'Async/await, DOM APIs, closures, and strict TypeScript interfaces' },
      { stage: '03. React & Full-Stack Integration', duration: '6 weeks', focus: 'React state patterns, Express/Next APIs, auth, and database persistence' },
      { stage: '04. Performance & Quality', duration: '3–4 weeks', focus: 'Lighthouse audits, E2E testing, CI/CD, and live portfolio deployment' }
    ],
    suggestedProjects: [
      {
        title: 'Student Club Event & RSVP Platform',
        description: 'Full-stack portal with role-based event management, calendar export, and responsive accessibility.',
        skillsUsed: ['React', 'TypeScript', 'Tailwind CSS', 'Firebase']
      },
      {
        title: 'Collaborative Markdown Study Notes App',
        description: 'Rich workspace with instant search, keyboard shortcuts, and offline draft saving.',
        skillsUsed: ['TypeScript', 'Node.js', 'SQL']
      }
    ],
    preparationSteps: [
      'Ensure every project you deploy works smoothly on both mobile and desktop screens.',
      'Learn browser DevTools (Network, Performance, Elements) for real debugging.',
      'Understand how HTTP status codes, cookies, JWTs, and CORS actually work.',
      'Build one polished full-stack application with real auth and database rules.'
    ]
  },
  {
    id: 'data-analyst',
    title: 'Data Analyst',
    category: 'Data & Analytics',
    overview:
      'Transforms raw operational and academic datasets into accurate metrics, clear visual reports, and actionable insights for decision-makers.',
    requiredSkills: ['SQL', 'Excel / Spreadsheets', 'Python (Pandas)', 'Tableau or Power BI', 'Data Cleaning', 'Statistics'],
    requiredKnowledge: [
      'Complex SQL joins, window functions, CTEs, and aggregations',
      'Descriptive statistics, hypothesis testing, and A/B test basics',
      'Data cleaning, missing value strategies, and anomaly checks',
      'Clear chart selection and executive storytelling without misleading axes'
    ],
    roadmapStages: [
      { stage: '01. Spreadsheets & Analytical Thinking', duration: '3 weeks', focus: 'Pivot tables, lookups, KPI definitions, and structured problem framing' },
      { stage: '02. SQL for Analytics', duration: '5 weeks', focus: 'Joins, subqueries, window functions, cohort retention queries' },
      { stage: '03. Python Data Wrangling', duration: '4 weeks', focus: 'Pandas cleaning pipelines, exploratory analysis, and Matplotlib/Seaborn' },
      { stage: '04. BI Dashboards & Case Studies', duration: '4 weeks', focus: 'Interactive Power BI/Tableau dashboards and business recommendation memos' }
    ],
    suggestedProjects: [
      {
        title: 'E-Commerce Funnel & Cohort Retention Analysis',
        description: 'Analyze user drop-off across checkout steps using SQL window functions and publish an executive findings brief.',
        skillsUsed: ['SQL', 'Python', 'Tableau']
      },
      {
        title: 'Public Transit Punctuality Dashboard',
        description: 'Clean open city transit feeds and visualize peak-hour delays by route and weather condition.',
        skillsUsed: ['Pandas', 'Power BI', 'Statistics']
      }
    ],
    preparationSteps: [
      'Practice SQL daily until window functions (ROW_NUMBER, LAG, SUM OVER) feel natural.',
      'Always pair every chart with a 1-sentence insight and a concrete next action.',
      'Include data-cleaning assumptions and limitations in your case studies.',
      'Prepare 2–3 structured STAR stories about solving ambiguous problems with data.'
    ]
  },
  {
    id: 'data-scientist',
    title: 'Data Scientist',
    category: 'Data & Analytics',
    overview:
      'Combines statistical modeling, experimentation design, and machine learning to forecast outcomes, uncover causal patterns, and guide product strategy.',
    requiredSkills: ['Python', 'SQL', 'Statistics', 'scikit-learn', 'Pandas', 'Experimentation (A/B Testing)', 'Jupyter'],
    requiredKnowledge: [
      'Probability, Bayesian vs frequentist inference, confidence intervals',
      'Experimental design, sample size calculation, and p-hacking pitfalls',
      'Predictive modeling, feature importance, and model calibration',
      'Translating business questions into measurable mathematical objectives'
    ],
    roadmapStages: [
      { stage: '01. Probability & Statistical Inference', duration: '5 weeks', focus: 'Distributions, central limit theorem, hypothesis testing, regression' },
      { stage: '02. SQL & Exploratory Python', duration: '5 weeks', focus: 'Dataset extraction, feature creation, and diagnostic visualizations' },
      { stage: '03. Predictive Modeling & Experimentation', duration: '6 weeks', focus: 'Classification, forecasting, uplift/A-B analysis, and validation' },
      { stage: '04. End-to-End Decision Case Studies', duration: '4 weeks', focus: 'Present clear trade-offs, uncertainty intervals, and business impact' }
    ],
    suggestedProjects: [
      {
        title: 'Student Retention Early-Warning Model',
        description: 'Build an interpretable logistic/gradient-boosted classifier with fairness checks across subgroups.',
        skillsUsed: ['Python', 'scikit-learn', 'Statistics']
      },
      {
        title: 'A/B Test Simulator & Power Calculator',
        description: 'Interactive tool showing false-positive inflation, peeking bias, and minimum detectable effects.',
        skillsUsed: ['Python', 'SciPy', 'Visualization']
      }
    ],
    preparationSteps: [
      'Be ready to explain precision vs recall, ROC-AUC, and confidence intervals in plain English.',
      'Practice product sense questions (e.g., how to measure success of a new feature).',
      'Write clean, modular Python scripts alongside exploratory notebooks.',
      'Check every model for data leakage and baseline accuracy.'
    ]
  },
  {
    id: 'cybersecurity-analyst',
    title: 'Cybersecurity Analyst',
    category: 'Infrastructure & Security',
    overview:
      'Protects systems, networks, and applications by identifying vulnerabilities, monitoring security telemetry, investigating incidents, and hardening defenses.',
    requiredSkills: ['Linux', 'Networking (TCP/IP)', 'Python / Bash', 'OWASP Top 10', 'Wireshark', 'SIEM Basics'],
    requiredKnowledge: [
      'TCP/IP, DNS, HTTP/TLS, firewalls, and network segmentation',
      'Authentication, authorization, encryption, and key management',
      'Common web vulnerabilities (XSS, SQLi, SSRF, IDOR) and fixes',
      'Log analysis, threat modeling, and incident response lifecycles'
    ],
    roadmapStages: [
      { stage: '01. Networking & Linux Internals', duration: '5 weeks', focus: 'OSI/TCP layers, packet inspection, bash scripting, file permissions' },
      { stage: '02. Web Application Security', duration: '5 weeks', focus: 'OWASP Top 10 vulnerabilities, secure coding patterns, Burp basics' },
      { stage: '03. Defensive Monitoring & Logs', duration: '5 weeks', focus: 'Analyzing auth logs, detecting anomalies, writing detection rules' },
      { stage: '04. Lab Practice & Certifications', duration: '4 weeks', focus: 'Legal CTF labs, incident reports, and security audit writeups' }
    ],
    suggestedProjects: [
      {
        title: 'Log Anomaly & Brute-Force Detector',
        description: 'Parse SSH and web access logs in Python to flag suspicious spikes and generate structured alerts.',
        skillsUsed: ['Python', 'Linux', 'Regex']
      },
      {
        title: 'OWASP Vulnerability Audit Lab Report',
        description: 'Audit an intentionally vulnerable local training app and write reproducible remediation patches.',
        skillsUsed: ['HTTP', 'OWASP', 'Secure Coding']
      }
    ],
    preparationSteps: [
      'Practice exclusively on authorized, legal training environments and local labs.',
      'Learn how developers write code so you can recommend realistic fixes.',
      'Write clear, concise incident summary reports after every lab exercise.',
      'Master fundamental networking concepts—most security interviews test TCP/DNS/TLS deeply.'
    ]
  },
  {
    id: 'cloud-engineer',
    title: 'Cloud Engineer',
    category: 'Infrastructure & Security',
    overview:
      'Designs, automates, and operates scalable cloud architectures covering compute, storage, IAM security, networking, and infrastructure-as-code.',
    requiredSkills: ['Linux', 'Docker', 'AWS / GCP / Azure', 'Terraform', 'CI/CD (GitHub Actions)', 'Networking'],
    requiredKnowledge: [
      'Virtual machines, containers, serverless functions, and load balancers',
      'Least-privilege IAM roles, VPC subnets, and secrets management',
      'Infrastructure-as-Code (IaC) and automated deployment pipelines',
      'Monitoring, logging, backups, and cloud cost optimization'
    ],
    roadmapStages: [
      { stage: '01. Linux & Networking Basics', duration: '4 weeks', focus: 'SSH, systemd, DNS, HTTP reverse proxies, and CIDR subnetting' },
      { stage: '02. Containers & CI/CD', duration: '5 weeks', focus: 'Multi-stage Dockerfiles, GitHub Actions, automated build/test pipelines' },
      { stage: '03. Core Cloud Services & IAM', duration: '6 weeks', focus: 'Compute, object storage, managed databases, and least-privilege policies' },
      { stage: '04. Infrastructure as Code', duration: '4 weeks', focus: 'Terraform modules, remote state, and reproducible staging environments' }
    ],
    suggestedProjects: [
      {
        title: 'Containerized App with CI/CD & Health Checks',
        description: 'Package a full-stack web service in Docker with automated GitHub Actions testing and zero-downtime deployment.',
        skillsUsed: ['Docker', 'GitHub Actions', 'Linux']
      },
      {
        title: 'Terraform Static + API Architecture',
        description: 'Provision isolated network rules, storage buckets, and least-privilege service accounts using Terraform.',
        skillsUsed: ['Terraform', 'IAM', 'Cloud Networking']
      }
    ],
    preparationSteps: [
      'Always set billing alerts on cloud free-tier accounts before provisioning resources.',
      'Practice drawing clean architecture diagrams explaining traffic flow and failure recovery.',
      'Learn why least-privilege IAM matters as much as uptime.',
      'Automate manual console clicks with scripts or Terraform whenever possible.'
    ]
  },
  {
    id: 'ui-ux-designer',
    title: 'UI/UX Designer',
    category: 'Design & Product',
    overview:
      'Researches student and user needs, structures intuitive information flows, and crafts accessible, cohesive visual interfaces and design systems.',
    requiredSkills: ['Figma', 'Wireframing', 'User Research', 'Design Systems', 'Prototyping', 'Accessibility (WCAG)', 'HTML/CSS Basics'],
    requiredKnowledge: [
      'User interviews, usability testing, and task-flow analysis',
      'Visual hierarchy, typography scales, grid systems, and color contrast',
      'Component tokens, states (hover/focus/error/empty), and responsive breakpoints',
      'Collaborating smoothly with frontend engineers during handoff'
    ],
    roadmapStages: [
      { stage: '01. Design Principles & Typography', duration: '4 weeks', focus: 'Layout grids, spacing systems, contrast ratios, and visual hierarchy' },
      { stage: '02. UX Research & User Flows', duration: '4 weeks', focus: 'Problem framing, user journeys, information architecture, low-fi wireframes' },
      { stage: '03. Figma Systems & Prototyping', duration: '6 weeks', focus: 'Auto-layout components, variables, interactive prototypes, state variants' },
      { stage: '04. Usability Testing & Case Studies', duration: '4 weeks', focus: '5-user testing sessions, iteration logs, and 2–3 deep portfolio case studies' }
    ],
    suggestedProjects: [
      {
        title: 'Campus Course Registration Redesign',
        description: 'Conduct student interviews, identify scheduling friction, prototype a clearer flow, and validate with usability tasks.',
        skillsUsed: ['Figma', 'User Research', 'Prototyping']
      },
      {
        title: 'Accessible Multi-Theme Component Library',
        description: 'Create a documented token and component system supporting light/dark modes and WCAG AA contrast.',
        skillsUsed: ['Design Systems', 'Figma', 'Accessibility']
      }
    ],
    preparationSteps: [
      'Show your reasoning, discarded drafts, and usability findings—not just final glossy screens.',
      'Always design empty states, loading skeletons, and error states for every screen.',
      'Learn basic CSS Flexbox/Grid so your layouts translate naturally to engineering.',
      'Practice 15-minute portfolio walkthroughs focused on problem, trade-offs, and outcome.'
    ]
  },
  {
    id: 'devops-sre',
    title: 'DevOps & Site Reliability Engineer',
    category: 'Infrastructure & Security',
    overview:
      'Bridges software development and operations by automating releases, building observability dashboards, and improving system reliability and recovery speed.',
    requiredSkills: ['Linux', 'Docker', 'Kubernetes Basics', 'Terraform', 'Prometheus / Grafana', 'Python / Go', 'CI/CD'],
    requiredKnowledge: [
      'SLIs, SLOs, error budgets, and incident post-mortems',
      'Container orchestration, health probes, and rolling deployments',
      'Structured logging, distributed tracing, and actionable alerting',
      'Build pipelines, artifact security scanning, and rollback strategies'
    ],
    roadmapStages: [
      { stage: '01. Linux Systems & Scripting', duration: '4 weeks', focus: 'Process management, networking tools, Bash and Python automation' },
      { stage: '02. Containers & Pipelines', duration: '5 weeks', focus: 'Docker optimization, CI testing gates, and automated deployment' },
      { stage: '03. Orchestration & Observability', duration: '6 weeks', focus: 'Kubernetes pods/services, Prometheus metrics, and Grafana dashboards' },
      { stage: '04. Reliability & Incident Drills', duration: '4 weeks', focus: 'Writing runbooks, chaos/failure drills, and blameless post-mortems' }
    ],
    suggestedProjects: [
      {
        title: 'Observability Stack for a Sample API',
        description: 'Instrument an Express or FastAPI service with latency histograms, error-rate alerts, and a clean Grafana dashboard.',
        skillsUsed: ['Prometheus', 'Grafana', 'Docker']
      },
      {
        title: 'Self-Healing Deployment Pipeline',
        description: 'Build a CI/CD workflow that runs smoke tests post-deploy and automatically rolls back on health-check failure.',
        skillsUsed: ['GitHub Actions', 'Bash', 'Docker']
      }
    ],
    preparationSteps: [
      'Understand Linux troubleshooting commands (ss, lsof, journalctl, top, dig) thoroughly.',
      'Learn how to design alerts that are actionable rather than noisy.',
      'Practice explaining what happens step-by-step when you type a URL into a browser.',
      'Document runbooks and post-mortems clearly in your GitHub repositories.'
    ]
  }
];
