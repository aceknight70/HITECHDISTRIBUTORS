import editorialLaptopImg from "../assets/images/hitech_editorial_guide_1797769446584.jpg";
import solarGuideImg from "../assets/images/hitech_cat_solar_1797769443141.jpg";
import printerGuideImg from "../assets/images/hitech_cat_printers_1797769445806.jpg";

export type ArticleCategory =
  | "Buying Guides"
  | "Solar Education"
  | "Electronics Education"
  | "Product Comparisons"
  | "Technology Tips"
  | "Technology News"
  | "Reviews"
  | "Customer Stories";

export interface ArticleSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface EditorialArticle {
  id: string;
  slug: string;
  title: string;
  category: ArticleCategory;
  summary: string;
  author: string;
  authorRole: string;
  publishedDate: string;
  readTime: string;
  image?: string;
  relatedCatalogueCategory: string; // matches CATEGORIES id or "solar"
  sections: ArticleSection[];
}

export const ARTICLE_CATEGORIES: ArticleCategory[] = [
  "Buying Guides",
  "Solar Education",
  "Electronics Education",
  "Product Comparisons",
  "Technology Tips",
  "Technology News",
  "Reviews",
  "Customer Stories",
];

export const EDITORIAL_ARTICLES: EditorialArticle[] = [
  {
    id: "art-business-laptop-guide",
    slug: "how-to-choose-a-business-laptop-in-nigeria",
    title: "How to Choose a Reliable Business Laptop Without Overpaying",
    category: "Buying Guides",
    summary:
      "A practical breakdown of processors, RAM, SSD storage, battery longevity, and local repairability for offices, students, and remote professionals in Nigeria.",
    author: "HiTech Editorial Desk",
    authorRole: "Hardware Advisory Team · Warri",
    publishedDate: "December 2026",
    readTime: "6 min read",
    image: editorialLaptopImg,
    relatedCatalogueCategory: "laptops",
    sections: [
      {
        id: "workload-first",
        heading: "1. Match the hardware to real daily work",
        paragraphs: [
          "Buying more performance than your work demands drains budget that could go toward backup power, a proper external monitor, or genuine security software. Start by grouping how the machine will actually be used each day.",
          "For invoicing, word processing, spreadsheets, point-of-sale software, and browser-based tools, an entry Intel Core i3 or modern Celeron system paired with an SSD provides responsive boot times and low heat output. Teams handling large financial workbooks, coding, or heavy multitasking should aim for Core i5/i7 or Core Ultra processors with at least 16GB of memory.",
        ],
        bullets: [
          "Everyday office & student work: 8GB RAM + 256GB or 512GB NVMe SSD.",
          "Accounting, management & hybrid multitasking: 16GB RAM + 512GB SSD.",
          "Creative media & engineering suites: Dedicated graphics or modern Core Ultra / i7 line.",
        ],
      },
      {
        id: "ssd-over-hdd",
        heading: "2. Always prioritise SSD speed over raw spinning disk size",
        paragraphs: [
          "The single biggest perceived speed jump on modern laptops is moving from a mechanical hard drive (HDD) to a solid-state drive (SSD). An SSD opens Windows, documents, and web tabs in seconds and resists vibration damage when moving between sites.",
          "If you archive large volumes of video or office backups, pair a 512GB SSD laptop with an external USB backup drive rather than sacrificing everyday responsiveness.",
        ],
      },
      {
        id: "power-and-service",
        heading: "3. Battery life, build quality, and local spare parts",
        paragraphs: [
          "Where grid power fluctuates, a machine that comfortably runs 6 to 9 hours on battery reduces reliance on generators and protects unsaved work. Business-series chassis such as HP ProBook lines also tend to have stronger hinges, better keyboards, and wider availability of replacement chargers and batteries.",
          "Before completing any purchase, confirm keyboard layout, warranty terms, and whether a licensed operating system is pre-installed or FreeDOS. Our team confirms current specifications and stock availability directly over WhatsApp before payment.",
        ],
      },
    ],
  },
  {
    id: "art-solar-sizing-basics",
    slug: "understanding-inverter-battery-and-solar-sizing",
    title: "Understanding Inverter, Battery, and Solar Panel Sizing for Homes and Offices",
    category: "Solar Education",
    summary:
      "Learn how daily energy demand (Wh), inverter capacity (kVA), lithium vs tubular batteries, and sunlight hours work together before ordering a backup system.",
    author: "HiTech Solar Desk",
    authorRole: "Power Systems Advisory",
    publishedDate: "December 2026",
    readTime: "7 min read",
    image: solarGuideImg,
    relatedCatalogueCategory: "solar",
    sections: [
      {
        id: "watts-vs-wh",
        heading: "1. Separating peak load (Watts) from daily consumption (Wh)",
        paragraphs: [
          "Inverters are sized primarily for peak simultaneous load — the total wattage of appliances switched on at the exact same moment. Batteries and solar panels are sized for energy over time, measured in watt-hours (Wh).",
          "For example, running three 50W fans and four 15W LED lights draws 210W instantaneously, which a modest inverter handles easily. Running them for 10 hours overnight requires 2,100Wh of usable battery energy before factoring in inverter conversion losses.",
        ],
      },
      {
        id: "lithium-vs-tubular",
        heading: "2. Lithium (LiFePO4) compared with tubular lead-acid batteries",
        paragraphs: [
          "Tubular lead-acid batteries keep upfront cost lower and remain serviceable for many small backup installations, provided they are topped up with distilled water and kept above 50% depth of discharge.",
          "Lithium iron phosphate (LiFePO4) batteries cost more initially but offer deeper usable discharge (typically 80–90%), faster charging during limited peak sun hours, compact wall-mounted form factors, and significantly longer cycle life.",
        ],
      },
      {
        id: "run-audit-first",
        heading: "3. Use our interactive Solar Sizing Engine as a starting point",
        paragraphs: [
          "You can add your fans, laptops, printers, lighting, and television inside the HiTech Solar Sizing Engine to generate a preliminary estimate of inverter, battery, and panel needs.",
          "Because cable runs, roof shading, surge loads from refrigerators, and exact equipment specs vary per building, always share the estimate with our team for a formal engineering review before purchasing.",
        ],
      },
    ],
  },
  {
    id: "art-ink-tank-vs-laser",
    slug: "ink-tank-vs-laser-printers-cost-per-page",
    title: "Ink-Tank vs Monochrome Laser Printers: Which Costs Less for Your Office?",
    category: "Product Comparisons",
    summary:
      "Compare refillable color ink-tank printers like HP Smart Tank against fast monochrome laser tank printers for schools, clinics, and high-volume offices.",
    author: "HiTech Editorial Desk",
    authorRole: "Office Equipment Advisory",
    publishedDate: "November 2026",
    readTime: "5 min read",
    image: printerGuideImg,
    relatedCatalogueCategory: "printers",
    sections: [
      {
        id: "monthly-volume",
        heading: "1. Start with monthly page volume and color needs",
        paragraphs: [
          "If your office prints mainly receipts, legal forms, exam sheets, or invoices in black and white, monochrome laser printers deliver crisp text at high speed and never suffer from dried ink nozzles after sitting idle for a week.",
          "If you regularly print color charts, flyers, student handouts, or branded brochures, refillable ink-tank systems dramatically lower color cost per page compared with disposable cartridge printers.",
        ],
      },
      {
        id: "consumables-check",
        heading: "2. Always verify refill cost and local availability",
        paragraphs: [
          "A low printer purchase price can disguise expensive proprietary cartridges. Refillable toner tanks and bottled ink tanks keep long-term running expenses predictable while simplifying stockkeeping for busy teams.",
        ],
      },
    ],
  },
  {
    id: "art-surge-and-ups",
    slug: "protecting-computers-and-cctv-from-power-surges",
    title: "Protecting Desktops, Printers, and CCTV Systems from Power Surges",
    category: "Electronics Education",
    summary:
      "Practical wiring, UPS sizing, and stabilizer habits that prevent motherboard damage, corrupted CCTV drives, and premature printer power-supply failure.",
    author: "HiTech Repair Desk",
    authorRole: "Diagnostics & Maintenance",
    publishedDate: "November 2026",
    readTime: "4 min read",
    relatedCatalogueCategory: "cctv",
    sections: [
      {
        id: "why-ups-matters",
        heading: "Why sudden outages corrupt equipment",
        paragraphs: [
          "Voltage spikes during grid restoration do more damage to electronics than outages themselves. Connecting desktops, NVR recorders, and routers through properly rated surge protection and a line-interactive UPS gives systems clean shutdown time and preserves storage drives.",
        ],
      },
      {
        id: "printer-warning",
        heading: "Keep laser printers off small office UPS units",
        paragraphs: [
          "Laser printers briefly draw heavy heating current during warmup that can overload compact 650VA–1200VA desktop UPS units. Route laser printers to dedicated surge-protected voltage stabilizers instead.",
        ],
      },
    ],
  },
  {
    id: "art-laptop-maintenance-tips",
    slug: "five-habits-that-extend-laptop-life",
    title: "Five Practical Habits That Extend Your Laptop's Lifespan",
    category: "Technology Tips",
    summary:
      "Simple dust control, hinge handling, charging discipline, and software hygiene steps that keep office laptops dependable for years.",
    author: "HiTech Repair Desk",
    authorRole: "Diagnostics & Maintenance",
    publishedDate: "October 2026",
    readTime: "4 min read",
    relatedCatalogueCategory: "accessories",
    sections: [
      {
        id: "core-habits",
        heading: "Everyday care that prevents costly repairs",
        paragraphs: [
          "Most preventable laptop repairs brought into our workshop come from blocked cooling vents, liquid spills, loose charging ports, and opening lids from one corner rather than the center.",
        ],
        bullets: [
          "Keep vents clear by working on flat, hard surfaces instead of cushions or beds.",
          "Open the screen lid gently from the top center to distribute hinge tension evenly.",
          "Use original-spec chargers and avoid bending the power cable tip sharply.",
          "Schedule periodic dust cleaning if the computer runs in a busy retail environment.",
          "Maintain licensed antivirus software and keep regular backups of critical business files.",
        ],
      },
    ],
  },
];
