export const PROFILE = {
  name: 'Vignesh R',
  initials: 'VR',
  role: 'Senior Angular & .NET Full-Stack Developer',
  experience: '5+ Years Experience',
  location: 'Remote / Hybrid · Worldwide',
  availability: 'Available for Senior & Lead Roles',
  email: 'vignesh.r@example.com',
  phone: '+1 (555) 234-8910',
  github: 'https://github.com',
  linkedin: 'https://www.linkedin.com/in/vignesh-r-2a09802b4/',
  summary:
    'Results-driven Full-Stack Software Engineer with 5+ years of experience designing, developing, and scaling enterprise web applications using Angular (15–19), TypeScript, ASP.NET Core (.NET 8/9), C#, SQL Server, and Microsoft Azure. Proven track record leading frontend modernization, reducing API latency, and delivering compliant SaaS products on time.',
  stats: [
    { value: '5+', label: 'Years Experience' },
    { value: '18+', label: 'Enterprise Apps' },
    { value: '99.95%', label: 'Production SLA' },
    { value: '42%', label: 'Avg Load Speedup' }
  ],
  timeline: [
    {
      period: '2024 — Present',
      role: 'Senior Full-Stack Software Engineer',
      company: 'NovaCloud Systems · Full-Time',
      accent: 'angular',
      summary:
        'Lead engineer for a 6-person agile squad building multi-tenant observability and incident management SaaS platforms serving 50,000+ daily active users.',
      highlights: [
        'Migrated legacy Angular 13 SPA to standalone components & Signals, shrinking bundle size by 48%',
        'Architected .NET 8 CQRS microservices with Redis backplane handling 12,000+ req/sec',
        'Mentored 4 mid-level developers, standardized PR reviews, and enforced CI/CD quality gates'
      ]
    },
    {
      period: '2022 — 2024',
      role: 'Full-Stack Developer (.NET / Angular)',
      company: 'FinCore Technologies · Full-Time',
      accent: 'dotnet',
      summary:
        'Engineered high-compliance FinTech billing, automated reconciliation, and role-based access control (RBAC) portals for 400+ B2B enterprise clients.',
      highlights: [
        'Built shared Angular Material component library adopted across 5 production web apps',
        'Optimized SQL Server indexing & stored procedures, cutting batch jobs from 40 min to 3 min',
        'Implemented OAuth2/OIDC SSO and Azure Service Bus outbox pattern with zero duplicate charges'
      ]
    },
    {
      period: '2021 — 2022',
      role: 'Software Engineer',
      company: 'Apex Digital Labs · Full-Time',
      accent: 'cyan',
      summary:
        'Delivered full-lifecycle REST APIs in ASP.NET Core, Entity Framework Core data models, and responsive Angular UIs for healthcare and logistics clients.',
      highlights: [
        'Shipped 6 end-to-end client portals on schedule with 95+ Lighthouse accessibility scores',
        'Introduced automated xUnit integration tests and Cypress E2E regression suites in GitHub Actions',
        'Reduced production bug turnaround time by 35% through structured Serilog telemetry'
      ]
    }
  ],
  education: [
    {
      title: 'B.S. in Computer Science',
      institution: 'State University of Technology',
      year: '2017 — 2021',
      detail: 'Graduated with Honors · GPA 3.8 / 4.0'
    },
    {
      title: 'Microsoft Certified: Azure Developer Associate (AZ-204)',
      institution: 'Microsoft',
      year: '2024',
      detail: 'Cloud-native .NET APIs, Functions, Service Bus & AKS'
    },
    {
      title: 'Enterprise Angular Architecture Specialist',
      institution: 'Professional Certification',
      year: '2023',
      detail: 'Signals, NgRx, Nx Monorepos & Performance Tuning'
    }
  ],
  skills: [
    { name: 'Angular 15–19', category: 'frontend', level: 96, detail: 'Standalone, Signals, SSR, Change Detection' },
    { name: 'TypeScript', category: 'frontend', level: 95, detail: 'Strict typing, generics, utility patterns' },
    { name: 'RxJS & NgRx', category: 'frontend', level: 92, detail: 'Reactive streams, state stores, selectors' },
    { name: 'HTML5 / SCSS / Tailwind', category: 'frontend', level: 93, detail: 'Responsive grids, design tokens, WCAG AA' },
    { name: 'Angular Material & CDK', category: 'frontend', level: 90, detail: 'Virtual scroll, overlays, custom themes' },
    { name: 'Micro-Frontends', category: 'frontend', level: 82, detail: 'Module Federation, Nx monorepos' },
    { name: 'C# 12 / .NET 8–9', category: 'backend', level: 96, detail: 'Minimal APIs, async/await, LINQ, records' },
    { name: 'ASP.NET Core Web API', category: 'backend', level: 95, detail: 'JWT/OAuth2, middleware, rate limiting' },
    { name: 'Entity Framework Core', category: 'backend', level: 92, detail: 'Migrations, compiled queries, optimization' },
    { name: 'CQRS & Clean Architecture', category: 'backend', level: 90, detail: 'MediatR, FluentValidation, DDD patterns' },
    { name: 'SignalR & gRPC', category: 'backend', level: 86, detail: 'Bi-directional streaming & live dashboards' },
    { name: 'xUnit / Moq / Cypress', category: 'backend', level: 85, detail: 'Unit, integration & E2E test automation' },
    { name: 'SQL Server & PostgreSQL', category: 'cloud', level: 91, detail: 'Indexing, execution plans, stored procs' },
    { name: 'Redis Caching', category: 'cloud', level: 87, detail: 'Distributed cache, pub/sub, sessions' },
    { name: 'Microsoft Azure', category: 'cloud', level: 88, detail: 'App Service, Functions, Service Bus, AKS' },
    { name: 'Docker & Kubernetes', category: 'cloud', level: 84, detail: 'Multi-stage builds, Helm, container CI' },
    { name: 'GitHub Actions / DevOps', category: 'cloud', level: 86, detail: 'Blue-green deploys, automated pipelines' },
    { name: 'REST & OpenAPI', category: 'cloud', level: 94, detail: 'Swagger docs, versioning, contract tests' }
  ],
  projects: [
    {
      id: 'pulseops',
      index: '01',
      title: 'PulseOps Cloud',
      subtitle: 'Real-Time Telemetry & Incident Platform',
      accent: '#ff2e63',
      tags: ['Angular 18', '.NET 8', 'SignalR', 'TimescaleDB', 'Azure'],
      metric: '12k events/sec · <120ms latency',
      summary:
        'Enterprise observability cockpit monitoring distributed services with real-time metric streams, anomaly alerts, and automated escalation workflows.',
      architecture:
        'Angular 18 standalone SPA using Signals consumes multiplexed SignalR hubs hosted on horizontally scaled .NET 8 containers backed by Redis backplane and TimescaleDB.',
      outcomes: [
        'Reduced mean-time-to-detect (MTTD) outages by 63% across 40+ microservices',
        'Cut initial dashboard load time from 3.4s to 0.9s via lazy routes and defer blocks',
        'Sustained peak bursts of 12,000+ telemetry events per second with zero dropped frames'
      ],
      year: '2025'
    },
    {
      id: 'ledgerflow',
      index: '02',
      title: 'LedgerFlow Enterprise',
      subtitle: 'Multi-Tenant FinTech Billing & Reconciliation',
      accent: '#7b61ff',
      tags: ['Angular 17', 'NgRx', 'ASP.NET Core', 'SQL Server', 'Service Bus'],
      metric: '$180M+ annual volume processed',
      summary:
        'Subscription billing, automated ledger reconciliation, and role-based approval workflow suite engineered for high-compliance B2B finance teams.',
      architecture:
        'Modular Nx Angular monorepo communicating with event-driven ASP.NET Core services via Azure Service Bus. Idempotent outbox pattern guarantees strict financial consistency.',
      outcomes: [
        'Accelerated nightly reconciliation jobs from 40 minutes to under 3 minutes',
        'Achieved 99.98% uptime and zero duplicate charge incidents across 400+ tenants',
        'Shared UI design library decreased new feature delivery cycles by 35%'
      ],
      year: '2024'
    },
    {
      id: 'medsync',
      index: '03',
      title: 'MedSync Portal',
      subtitle: 'HIPAA-Ready Diagnostics & Scheduling Hub',
      accent: '#00e5ff',
      tags: ['Angular SSR', '.NET 8 Minimal API', 'EF Core', 'Redis', 'Docker'],
      metric: '85k+ active monthly patients',
      summary:
        'Accessible patient and clinician portal featuring instant slot booking, encrypted lab result delivery, and automated appointment reminders.',
      architecture:
        'Angular SSR for fast mobile LCP paired with .NET 8 Minimal APIs, row-level encrypted SQL storage, Redis session caching, and automated audit logging.',
      outcomes: [
        'Improved mobile Lighthouse performance score from 61 to 96',
        'Reduced clinic call-center scheduling volume by 44% within 3 months',
        'Passed independent security and accessibility (WCAG 2.1 AA) audits'
      ],
      year: '2023'
    },
    {
      id: 'gridforge',
      index: '04',
      title: 'GridForge Commerce',
      subtitle: 'B2B Inventory & Order Fulfillment Engine',
      accent: '#ff8a3d',
      tags: ['Angular Material', 'CQRS', 'MediatR', 'PostgreSQL', 'Kubernetes'],
      metric: '4.2× faster warehouse throughput',
      summary:
        'High-density enterprise order workbench with bulk CSV ingestion, live stock reservation across 14 warehouses, and carrier webhook automation.',
      architecture:
        'Clean Architecture .NET backend using CQRS + MediatR separating high-volume read projections from transactional write handlers, deployed on Kubernetes.',
      outcomes: [
        'Eliminated overselling race conditions with optimistic concurrency tokens',
        'Enabled sub-second search over 600k+ SKUs using virtualized Angular tables',
        'Automated 90% of manual warehouse dispatch confirmations'
      ],
      year: '2022'
    }
  ]
};
