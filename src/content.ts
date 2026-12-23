// Every word and link on the page lives here.

export const ME = {
  name: "ritik",
  full: "Ritik Raghav",
  line: "Full-stack developer in Gurugram. Lately: a marketplace, a wellness-voyage app and an AI video studio.",
  sign: "Full-stack developer, open to full-time roles and freelance projects.",
  email: "ritikrghv313@gmail.com",
  resume: "/ritik-raghav-resume.pdf",
  github: "https://github.com/Ritik-Raghav",
  linkedin: "https://www.linkedin.com/in/ritik-kumar-raghav/",
  site: "https://ritik-raghav.vercel.app",
};

export const NAV = [
  { href: "#projects", label: "projects" },
  { href: "#order", label: "order line" },
  { href: "#experience", label: "experience" },
  { href: "#about", label: "about" },
];

export const SHOPINGER = {
  name: "shopinger",
  link: "https://www.shopinger.co.in/",
  about: "A marketplace where many sellers share one store. I designed and built the APIs behind its products, orders, stock and seller tools.",
  role: "Software developer, SDE1",
  when: "Nov 2025 to Jun 2026",
  stack: "Node.js, Express, Prisma, MySQL, Redis, AWS\u00a0S3",
  numbers: [
    { value: "10k+", label: "product variants in the catalogue" },
    { value: "~40%", label: "less storage cost and bandwidth" },
    { value: "~60%", label: "less manual work to list a product" },
  ],
  did: [
    { head: "Payments", text: "Cashfree, Razorpay and Shiprocket, with signed webhooks, KYC checks, reconciliation and shipping labels." },
    { head: "Checkout", text: "Idempotent, with stock reserved for each order and Redis in front of the database." },
    { head: "Selling", text: "Gemini writes product titles, descriptions and SEO data for sellers." },
    { head: "Catalogue", text: "Dynamic pricing, nested categories and translations." },
  ],
};

export const JOBS = [
  {
    name: "shopinger",
    role: "Software developer, SDE1",
    when: "Nov 2025 to Jun 2026",
    about: "Backend for the marketplace above, from the seller's first listing to the courier picking up the parcel.",
    did: [],
  },
  {
    name: "vgi sooprs",
    role: "Full-stack developer",
    when: "Apr 2025 to Aug 2025",
    about: "I built the backend of Spotser, a marketplace for booking local services, and worked on its React screens.",
    did: [
      "Search by distance with Google Maps, so people see providers who are actually near them.",
      "APIs for sign-in, booking, scheduling and provider onboarding.",
      "An AI code generator that writes a frontend project and runs it live, on cloud or local models.",
    ],
  },
];

export const SCHOOL = [
  { name: "mca", text: "Master of Computer Applications", at: "Gurugram University", when: "2023 to 2025" },
  { name: "bca", text: "Bachelor of Computer Applications", at: "Gurugram University", when: "2019 to 2023" },
];

export const ANIMATRIX = {
  name: "animatrix",
  link: "https://github.com/Ritik-Raghav/animatrix",
  demo: "https://lnkd.in/p/gvkvJvRq",
  role: "Personal project",
  about: "Give it a topic and it makes a narrated, animated explainer video in 4K. It researches, writes, voices, animates and adds sound, and you approve each stage.",
  did: [
    { head: "Any model", text: "One layer for Claude, OpenAI, Gemini and local models. Answers are checked against a schema, repaired, or sent to a fallback." },
    { head: "Long jobs", text: "BullMQ and Redis run the pipeline in the background, and progress streams to the browser as it happens." },
    { head: "Tested", text: "Vitest, Testcontainers and Playwright run in GitHub Actions. Everything ships in Docker." },
  ],
  stack: "TypeScript, Node.js, React, PostgreSQL, BullMQ, Redis",
};

export const HELIXA = {
  name: "helixa",
  link: "https://app.helixacruises.com/",
  code: "https://github.com/Ritik-Raghav/helix-backend",
  role: "Client work, sole developer",
  about: "A platform for a company that runs wellness voyages. I built all of it for the client: the guest app, the staff console and an Android app, on one backend.",
  numbers: [
    { value: "160+", label: "REST endpoints" },
    { value: "80", label: "PostgreSQL models" },
  ],
  did: [
    { head: "Payments", text: "PayPal payments, subscriptions and refunds, and blood tests ordered through a lab's API." },
    { head: "Consultations", text: "Booked across time zones without double bookings, then held as video calls in the app." },
    { head: "Health data", text: "Encrypted with AES-256-GCM, with two-step sign-in for staff and an audit log." },
  ],
  stack: "Node.js, Express, PostgreSQL, Prisma, React, React Native, AWS",
};

export const SMALLER = [
  { name: "spotser backend", text: "The service marketplace API from VGI Sooprs", stack: "Express, MySQL", href: "https://github.com/Ritik-Raghav/Spotser_backend" },
  { name: "group chat", text: "Real-time rooms with saved history", stack: "Socket.io, MySQL", href: "https://github.com/Ritik-Raghav/Groupchat-App" },
  { name: "lsp backend", text: "Find service providers nearby and rate them", stack: "Express, MongoDB", href: "https://github.com/Ritik-Raghav/LSP-Backend" },
  { name: "job tracker", text: "Applications, filters and charts", stack: "Express, MySQL", href: "https://github.com/Ritik-Raghav/Job-Tracker" },
];

export const ABOUT = {
  lead: "I'm Ritik, a full-stack developer from Gurugram. I started working as a developer while finishing my master's here.",
  more: "I like the parts of a product that have to be right: money, stock, bookings, other people's data. I also build the screens in front of them, on the web and in React Native.",
  now: ["Building Animatrix, my AI video studio", "Looking for a full-time developer role", "Open to freelance projects"],
  tools: [
    { head: "Languages", text: "TypeScript, JavaScript, Java, SQL" },
    { head: "Frontend", text: "React, React Native, Tailwind CSS, shadcn/ui" },
    { head: "Backend", text: "Node.js, Express, Prisma, REST, WebSockets, Server-Sent Events" },
    { head: "Data", text: "PostgreSQL, MySQL, MongoDB, Redis, BullMQ" },
    { head: "Cloud", text: "AWS (EC2, S3, ECS, CloudFront, CloudWatch), Docker, GitHub Actions" },
    { head: "Testing", text: "Vitest, Playwright, Postman" },
  ],
};
