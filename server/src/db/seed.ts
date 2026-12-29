import bcrypt from "bcryptjs";
import { env } from "../config/env";
import { initializeSchema } from "./init";
import { pool } from "./pool";
import { EnquiryStatus } from "../utils/validation";

interface SampleEnquiry {
  name: string;
  phone: string;
  email: string | null;
  service: string;
  message: string;
  status: EnquiryStatus;
  hoursAgo: number;
  notes?: string[];
}

const SAMPLE_ENQUIRIES: SampleEnquiry[] = [
  {
    name: "Aarav Shrestha",
    phone: "9841234567",
    email: "aarav.shrestha@example.com",
    service: "Web Development",
    message:
      "We need a fast company website with a service catalog and online enquiry form. Please share timeline and pricing.",
    status: "New",
    hoursAgo: 2,
  },
  {
    name: "Sita Gurung",
    phone: "9745678901",
    email: null,
    service: "Digital Marketing",
    message:
      "Looking for social media and SEO support for our boutique hotel in Pokhara before peak tourist season.",
    status: "New",
    hoursAgo: 5,
  },
  {
    name: "Rohan Tamang",
    phone: "9801122334",
    email: "rohan.tamang@example.com",
    service: "Mobile App",
    message:
      "Interested in building an Android and iOS app for local grocery delivery with cash on delivery support.",
    status: "New",
    hoursAgo: 11,
  },
  {
    name: "Priya Adhikari",
    phone: "9851098765",
    email: "priya.a@example.com",
    service: "UI/UX Design",
    message:
      "Our existing SaaS dashboard feels cluttered. We would like a full redesign of the main workflows and mobile views.",
    status: "New",
    hoursAgo: 18,
  },
  {
    name: "Bikash Karki",
    phone: "9812345678",
    email: "bikash.karki@example.com",
    service: "Web Development",
    message:
      "Need an e-commerce site for handmade Pashmina products with international shipping info and order tracking.",
    status: "Contacted",
    hoursAgo: 28,
    notes: [
      "Called customer on phone; requested product count and payment gateway preference.",
      "Sent initial proposal PDF via email. Follow up scheduled for Friday morning.",
    ],
  },
  {
    name: "Nisha Maharjan",
    phone: "9761239876",
    email: "nisha.m@example.com",
    service: "Consulting",
    message:
      "We want help auditing our current inventory workflow and moving spreadsheets into a single web system.",
    status: "Contacted",
    hoursAgo: 42,
    notes: [
      "Booked a 30-minute discovery call to map out their current Excel process.",
    ],
  },
  {
    name: "Suresh Poudel",
    phone: "9849001122",
    email: null,
    service: "Web Development",
    message:
      "Simple landing page and appointment booking enquiry form for a dental clinic in Lalitpur.",
    status: "Contacted",
    hoursAgo: 60,
    notes: [
      "Left voicemail and sent SMS introducing our web packages.",
    ],
  },
  {
    name: "Anjali Rai",
    phone: "9860456789",
    email: "anjali.rai@example.com",
    service: "Digital Marketing",
    message:
      "Need help running Google Ads campaigns for our IELTS preparation classes next quarter.",
    status: "Contacted",
    hoursAgo: 78,
  },
  {
    name: "Dipak Thapa",
    phone: "9808765432",
    email: "dipak.thapa@example.com",
    service: "Web Development",
    message:
      "Rebuilding our trekking agency website with itinerary pages, photo galleries, and trip booking enquiries.",
    status: "Won",
    hoursAgo: 110,
    notes: [
      "Approved quote and signed agreement. Kickoff call completed.",
      "Initial deposit received; design phase starts Monday.",
    ],
  },
  {
    name: "Kavita Joshi",
    phone: "9741122339",
    email: "kavita.joshi@example.com",
    service: "UI/UX Design",
    message:
      "Looking for brand guidelines and high-fidelity Figma prototypes for our fintech MVP.",
    status: "Won",
    hoursAgo: 150,
    notes: [
      "Project won after prototype walkthrough with founders.",
    ],
  },
  {
    name: "Manish Basnet",
    phone: "9851231234",
    email: "manish.b@example.com",
    service: "Consulting",
    message:
      "Need technical advice on migrating our legacy PHP portal to PostgreSQL and TypeScript.",
    status: "Won",
    hoursAgo: 190,
  },
  {
    name: "Sabina Lama",
    phone: "9818761234",
    email: null,
    service: "Mobile App",
    message:
      "Want a fitness coaching app with workout plans and monthly subscription payments.",
    status: "Lost",
    hoursAgo: 220,
    notes: [
      "Customer decided to postpone mobile app launch until next year due to budget.",
    ],
  },
  {
    name: "Nabin Bhandari",
    phone: "9841987654",
    email: "nabin.bhandari@example.com",
    service: "Digital Marketing",
    message:
      "Interested in monthly content writing and LinkedIn management for our B2B logistics startup.",
    status: "Lost",
    hoursAgo: 260,
    notes: [
      "Chose an in-house marketing hire instead of an external agency.",
    ],
  },
  {
    name: "Pooja Sharma",
    phone: "9765432109",
    email: "pooja.sharma@example.com",
    service: "Other",
    message:
      "Looking for a custom event registration microsite and QR check-in sheet for an annual conference.",
    status: "Lost",
    hoursAgo: 310,
  },
];

async function seed() {
  await initializeSchema();

  const passwordHash = await bcrypt.hash(env.adminPassword, 12);
  const adminResult = await pool.query<{ id: number; name: string; email: string }>(
    `INSERT INTO admins (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email)
     DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
     RETURNING id, name, email`,
    [env.adminName, env.adminEmail.toLowerCase(), passwordHash]
  );

  const admin = adminResult.rows[0];
  console.log(`Seeded admin account: ${admin.email}`);

  const countResult = await pool.query<{ count: string }>(
    "SELECT COUNT(*) AS count FROM enquiries"
  );
  const existingCount = Number(countResult.rows[0].count);

  if (existingCount > 0) {
    console.log(
      `Enquiries table already contains ${existingCount} record(s); skipping sample enquiry seed.`
    );
    return;
  }

  let insertedEnquiries = 0;
  let insertedNotes = 0;

  for (const item of SAMPLE_ENQUIRIES) {
    const createdAt = new Date(Date.now() - item.hoursAgo * 60 * 60 * 1000);
    const enquiryResult = await pool.query<{ id: number }>(
      `INSERT INTO enquiries (name, phone, email, service, message, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $7)
       RETURNING id`,
      [
        item.name,
        item.phone,
        item.email,
        item.service,
        item.message,
        item.status,
        createdAt,
      ]
    );
    insertedEnquiries += 1;

    if (item.notes && item.notes.length > 0) {
      const enquiryId = enquiryResult.rows[0].id;
      for (let i = 0; i < item.notes.length; i += 1) {
        const noteTime = new Date(createdAt.getTime() + (i + 1) * 3 * 60 * 60 * 1000);
        await pool.query(
          `INSERT INTO enquiry_notes (enquiry_id, admin_id, author_name, note, created_at)
           VALUES ($1, $2, $3, $4, $5)`,
          [enquiryId, admin.id, admin.name, item.notes[i], noteTime]
        );
        insertedNotes += 1;
      }
    }
  }

  console.log(
    `Seeded ${insertedEnquiries} sample enquiries and ${insertedNotes} follow-up notes.`
  );
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
