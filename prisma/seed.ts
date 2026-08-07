import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SERVICE_CATALOG: Record<string, string[]> = {
  "Web Development": [
    "Static Website",
    "Dynamic Website",
    "Business Website",
    "Portfolio Website",
    "Landing Page",
    "Blog Website",
    "E-commerce Website",
    "Custom Web Application",
    "Website Maintenance",
    "Website Redesign",
  ],
  "UI/UX & Branding": [
    "Figma UI/UX Design",
    "Website UI Design",
    "Mobile App UI Design",
    "Logo Design",
    "Brand Identity Kit",
    "Social Media Post Design",
  ],
  "AI & Automation": [
    "AI Chatbot",
    "WhatsApp Automation",
    "Email Automation",
    "Business Workflow Automation",
    "CRM Automation",
    "AI Knowledge Base (RAG)",
    "AI Customer Support",
  ],
  "Business Solutions": [
    "Custom CRM",
    "ERP Solutions",
    "HRMS",
    "School Management System",
    "Hospital Management System",
    "Inventory Management System",
    "Billing Software",
    "POS System",
  ],
  "Mobile App Development": [
    "Android App Development",
    "iOS App Development",
    "Custom Mobile Application",
    "Progressive Web App (PWA)",
  ],
  "Digital Marketing": [
    "SEO Optimization",
    "Google Business Profile Setup",
    "Social Media Marketing",
    "Meta Ads",
    "Google Ads",
    "Content Marketing",
  ],
  "Hosting & Cloud": [
    "SSL Certificate",
    "Business Email Setup",
    "Cloud Deployment",
    "Website Migration",
  ],
  "Support & Maintenance": [
    "Bug Fixes",
    "Website Speed Optimization",
    "Security Updates",
    "Backup & Restore",
    "Monthly AMC",
  ],
  "Career Services": ["ATS Resume Design", "CV Design", "Portfolio Website", "LinkedIn Optimization"],
  "Startup Services": [
    "MVP Development",
    "SaaS Development",
    "Product Consulting",
    "Technical Architecture",
    "CTO as a Service",
  ],
};

const TERRITORIES = ["Chennai", "Bangalore", "Coimbatore", "Tamil Nadu", "India"];
const LEAD_SOURCES = ["Google Maps", "Referral", "Website Contact Form", "Cold Outreach", "Instagram DM"];

// ✏️ CUSTOMIZE THESE VALUES
const DEMO_ACCOUNTS = {
  founder: {
    name: "Founder Hema",
    email: "founder@gmail.com",
    password: "hemaquix",
    role: "SUPER_ADMIN",
  },
  admin: {
    name: "Jas Lead",
    email: "jas@gmail.com",
    password: "jaslead",
    role: "LEAD_GENERATOR",
  },
  salesManager: {
    name: "Yogi Lead",
    email: "yogi@gmail.com",
    password: "yogilead",
    role: "LEAD_GENERATOR",
  },
  leadGen: {
    name: "Nandhitha Lead",
    email: "nandhitha@gmail.com",
    password: "nandhithalead",
    role: "LEAD_GENERATOR",
  },
  extraAdmin: {
    name: "Anitha Sales",
    email: "anitha@gmail.com",
    password: "anithasales",
    role: "SALES_MANAGER",
  },
};

async function main() {
  console.log("Seeding Quix CRM…");

  // Territories
  const territories = await Promise.all(
    TERRITORIES.map((name) =>
      prisma.territory.upsert({ where: { name }, update: {}, create: { name } })
    )
  );

  // Lead sources
  await Promise.all(
    LEAD_SOURCES.map((name) =>
      prisma.leadSource.upsert({ where: { name }, update: {}, create: { name } })
    )
  );

  // Services
  for (const [categoryName, services] of Object.entries(SERVICE_CATALOG)) {
    const category = await prisma.serviceCategory.upsert({
      where: { name: categoryName },
      update: {},
      create: { name: categoryName },
    });
    for (const serviceName of services) {
      await prisma.service.upsert({
        where: { categoryId_name: { categoryId: category.id, name: serviceName } },
        update: {},
        create: { name: serviceName, categoryId: category.id },
      });
    }
  }

  // Demo users with INDIVIDUAL passwords
  const founder = await prisma.user.upsert({
    where: { email: DEMO_ACCOUNTS.founder.email },
    update: { passwordHash: await bcrypt.hash(DEMO_ACCOUNTS.founder.password, 10) },
    create: {
      name: DEMO_ACCOUNTS.founder.name,
      email: DEMO_ACCOUNTS.founder.email,
      passwordHash: await bcrypt.hash(DEMO_ACCOUNTS.founder.password, 10),
      role: DEMO_ACCOUNTS.founder.role,
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: DEMO_ACCOUNTS.admin.email },
    update: { passwordHash: await bcrypt.hash(DEMO_ACCOUNTS.admin.password, 10) },
    create: {
      name: DEMO_ACCOUNTS.admin.name,
      email: DEMO_ACCOUNTS.admin.email,
      passwordHash: await bcrypt.hash(DEMO_ACCOUNTS.admin.password, 10),
      role: DEMO_ACCOUNTS.admin.role,
    },
  });

  const salesManager = await prisma.user.upsert({
    where: { email: DEMO_ACCOUNTS.salesManager.email },
    update: { passwordHash: await bcrypt.hash(DEMO_ACCOUNTS.salesManager.password, 10) },
    create: {
      name: DEMO_ACCOUNTS.salesManager.name,
      email: DEMO_ACCOUNTS.salesManager.email,
      passwordHash: await bcrypt.hash(DEMO_ACCOUNTS.salesManager.password, 10),
      role: DEMO_ACCOUNTS.salesManager.role,
    },
  });

  const leadGen = await prisma.user.upsert({
    where: { email: DEMO_ACCOUNTS.leadGen.email },
    update: { passwordHash: await bcrypt.hash(DEMO_ACCOUNTS.leadGen.password, 10) },
    create: {
      name: DEMO_ACCOUNTS.leadGen.name,
      email: DEMO_ACCOUNTS.leadGen.email,
      passwordHash: await bcrypt.hash(DEMO_ACCOUNTS.leadGen.password, 10),
      role: DEMO_ACCOUNTS.leadGen.role,
      territoryId: territories[0].id,
    },
  });

  const extraAdmin = await prisma.user.upsert({
    where: { email: DEMO_ACCOUNTS.extraAdmin.email },
    update: { passwordHash: await bcrypt.hash(DEMO_ACCOUNTS.extraAdmin.password, 10) },
    create: {
      name: DEMO_ACCOUNTS.extraAdmin.name,
      email: DEMO_ACCOUNTS.extraAdmin.email,
      passwordHash: await bcrypt.hash(DEMO_ACCOUNTS.extraAdmin.password, 10),
      role: DEMO_ACCOUNTS.extraAdmin.role,
    },
  });

  console.log("✅ Demo users created/updated:");
  console.log(`   Founder:       ${founder.email}`);
  console.log(`   Lead Gen 1:    ${admin.email}`);
  console.log(`   Lead Gen 2:    ${salesManager.email}`);
  console.log(`   Lead Gen 3:    ${leadGen.email}`);
  console.log(`   Sales Manager: ${extraAdmin.email}`);

  // Sample leads for the Lead Generator
  const webDevServices = await prisma.service.findMany({
    where: { category: { name: "Web Development" } },
    take: 2,
  });
  const source = await prisma.leadSource.findFirst({ where: { name: "Google Maps" } });

  const sampleLeads = [
    {
      leadName: "ak",
      businessName: "lottery",
      phone: "+91 8072 335 896",
      whatsapp: "+91 8072 335 896",
      email: "",
      businessType: "business",
      industry: "lottery",
      location: "",
      priority: "HOT" as const,
      status: "INTERESTED" as const,
      requirement: "lottery",
      budgetRange: "₹3,00,000 - ₹5,00,000",
    },
    {
      leadName: "zepto like",
      businessName: "ecommerce",
      phone: "",
      whatsapp: "",
      email: "",
      businessType: "ecommerce store",
      industry: "store",
      location: "kerala",
      priority: "WARM" as const,
      status: "QUALIFIED" as const,
      requirement: "ecommerce store",
      budgetRange: "₹50,000 - ₹60,000",
    },
    {
      leadName: "nishanth",
      businessName: "polaroids",
      phone: "",
      businessType: "e commerce",
      industry: "polarids business",
      location: "",
      priority: "COLD" as const,
      status: "NEW" as const,
      requirement: "polaroids business site",
      budgetRange: "Not disclosed",
    },
  ];

  for (const data of sampleLeads) {
    const existing = await prisma.lead.findFirst({ where: { phone: data.phone } });
    if (existing) continue;

    await prisma.lead.create({
      data: {
        ...data,
        score: data.priority === "HOT" ? 78 : data.priority === "WARM" ? 55 : 20,
        ownerId: leadGen.id,
        createdById: leadGen.id,
        sourceId: source?.id,
        territoryId: territories[0].id,
        services: { create: webDevServices.map((s) => ({ serviceId: s.id })) },
        activities: { create: { type: "CREATED", message: `Lead created by ${leadGen.name}` } },
        followUps: {
          create: {
            userId: leadGen.id,
            date: new Date(Date.now() + 24 * 60 * 60 * 1000),
            method: "CALL",
            notes: "Follow up on pricing discussion.",
          },
        },
        notes: {
          create: { userId: leadGen.id, content: "Initial call went well, sending proposal next." },
        },
      },
    });
  }

  console.log("✅ Sample leads seeded.");
  console.log(`\n🔐 Login Credentials:\n`);
  console.log(`   founder@gmail.com / hemaquix`);
  console.log(`   jas@gmail.com / jaslead`);
  console.log(`   yogi@gmail.com / yogilead`);
  console.log(`   nandhitha@gmail.com / nandhithalead`);
  console.log(`   anitha@gmail.com / anithasales\n`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });