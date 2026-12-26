import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { env } from "./config/env";
import { FollowUpModel } from "./models/FollowUp";
import { UserModel } from "./models/User";
import { DEMO_STAFF_EMAIL, DEMO_STAFF_NAME, DEMO_STAFF_PASSWORD } from "./routes/auth";

export interface SeedFollowUp {
  patientName: string;
  care: string;
  dueDate: string;
  needsReview: boolean;
  steps: { label: string; completed: boolean }[];
  completedAt: Date | null;
}

function formatDateOffset(baseDate: Date, offsetDays: number): string {
  const date = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + offsetDays
  );
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function buildSeedFollowUps(baseDate: Date = new Date()): SeedFollowUp[] {
  const completedTimestamp = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() - 1,
    15,
    30,
    0
  );

  return [
    {
      patientName: "Avery Brooks",
      care: "New patient welcome checklist",
      dueDate: formatDateOffset(baseDate, 3),
      needsReview: false,
      steps: [
        { label: "Confirm preferred phone and email contact details", completed: false },
        { label: "Review clinic check-in hours and parking guide", completed: false },
        { label: "Bring a photo ID for front-desk registration", completed: false },
      ],
      completedAt: null,
    },
    {
      patientName: "Jordan Patel",
      care: "Annual wellness visit prep",
      dueDate: formatDateOffset(baseDate, 2),
      needsReview: false,
      steps: [
        { label: "Complete general intake questionnaire", completed: true },
        { label: "Confirm appointment date and time", completed: true },
        { label: "List any questions to discuss at check-in", completed: false },
      ],
      completedAt: null,
    },
    {
      patientName: "Maya Lin",
      care: "Same-day scheduling follow-up",
      dueDate: formatDateOffset(baseDate, 0),
      needsReview: true,
      steps: [
        { label: "Verify updated mailing address", completed: true },
        { label: "Confirm transportation for afternoon visit", completed: false },
        { label: "Acknowledge clinic arrival instructions", completed: false },
      ],
      completedAt: null,
    },
    {
      patientName: "Liam O'Connor",
      care: "Routine paperwork reminder",
      dueDate: formatDateOffset(baseDate, -2),
      needsReview: true,
      steps: [
        { label: "Sign general clinic communication consent", completed: false },
        { label: "Update emergency contact information", completed: false },
      ],
      completedAt: null,
    },
    {
      patientName: "Sofia Reyes",
      care: "Post-visit feedback & scheduling",
      dueDate: formatDateOffset(baseDate, -1),
      needsReview: false,
      steps: [
        { label: "Confirm next routine check-in window", completed: true },
        { label: "Download visit summary handout", completed: true },
        { label: "Submit optional clinic experience survey", completed: true },
      ],
      completedAt: completedTimestamp,
    },
    {
      patientName: "Noah Kim",
      care: "Dental hygiene check-in prep",
      dueDate: formatDateOffset(baseDate, 0),
      needsReview: false,
      steps: [
        { label: "Confirm morning appointment slot", completed: true },
        { label: "Update insurance card on file if changed", completed: false },
      ],
      completedAt: null,
    },
  ];
}

async function runSeed() {
  const shouldReset = process.argv.includes("--reset");
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });

  try {
    const existingDemoUser = await UserModel.findOne({ email: DEMO_STAFF_EMAIL });
    if (!existingDemoUser) {
      const passwordHash = await bcrypt.hash(DEMO_STAFF_PASSWORD, 10);
      await UserModel.create({
        name: DEMO_STAFF_NAME,
        email: DEMO_STAFF_EMAIL,
        passwordHash,
        role: "staff",
      });
      console.log(`Seeded demo staff account (${DEMO_STAFF_EMAIL}).`);
    }

    const existingCount = await FollowUpModel.countDocuments();
    if (existingCount > 0 && !shouldReset) {
      console.log(
        `Database already contains ${existingCount} follow-up(s). Run "npm run seed -- --reset" to replace with sample data.`
      );
      return;
    }

    if (shouldReset) {
      await FollowUpModel.deleteMany({});
    }

    const samplePlans = buildSeedFollowUps();
    const inserted = await FollowUpModel.insertMany(samplePlans);
    console.log(`Seeded ${inserted.length} fictional Carepath follow-up plans.`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  runSeed().catch((error: unknown) => {
    console.error("Could not seed Carepath database. Check that MongoDB is running and MONGODB_URI is set.");
    console.error(error);
    process.exitCode = 1;
  });
}
