/**
 * Seeds MongoDB with the site content copied from the live WordPress site, and creates the first
 * admin account.
 *
 *   pnpm --filter @jp/api seed            # adds what is missing; never touches edited content
 *   pnpm --filter @jp/api seed --force    # overwrites pages, navigation and collections (asks no questions!)
 *
 * First admin: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (12+ characters) for this run only;
 * it is created only if there are no users yet.
 */
import {
  caseStudySchema,
  clientLogoSchema,
  navigationSchema,
  pageSchema,
  type CaseStudy,
  type ClientLogo,
} from "@jp/schemas";
import { seedCaseStudies, seedClientLogos, seedNavigation, seedPages } from "@jp/content";
import type { Model } from "mongoose";
import { connectDb, disconnectDb } from "../db";
import { LOGIN_ID, hashPassword } from "../lib/password";
import { CaseStudyModel, ClientLogoModel } from "../models/collections";
import { PageModel, PageVersion } from "../models/page";
import { Setting } from "../models/setting";
import { User } from "../models/user";
import { AuditLog } from "../models/audit";
import { CareerApplication, Lead } from "../models/lead";
import { Media } from "../models/media";
import { RedirectModel } from "../models/redirect";
import { Session } from "../models/session";

const force = process.argv.includes("--force");
const log = (msg: string) => console.log(`  ${msg}`);

/** Admin labels for the pages. */
const TITLES: Record<string, string> = {
  "": "Home",
  services: "Services",
  "services/software-development": "Service Category Page - Software Development",
  "services/product-platform-development":
    "Individual Service Page - Product & Platform Development",
  "our-company": "Our Company",
  "clients-and-partners": "Clients & Partners",
  "contact-us": "Contact Us",
  "products/biometric-suite": "Biometric Suite",
  "products/pool-management-system": "Pool Management System",
  "products/idc-adaptor": "IDC Adaptor",
};

async function seedPagesStep() {
  for (const raw of seedPages) {
    const { slug, ...content } = pageSchema.parse(raw);
    const exists = await PageModel.exists({ slug });
    if (exists && !force) {
      log(`page "${slug || "/"}" exists, kept`);
      continue;
    }
    const now = new Date();
    if (exists) {
      const page = await PageModel.findOne({ slug }).orFail();
      const version = page.version + 1;
      await PageVersion.create({ slug, version, content, publishedAt: now });
      Object.assign(page, {
        published: content,
        version,
        publishedAt: now,
        draft: null,
        draftUpdatedAt: null,
      });
      await page.save();
      log(`page "${slug || "/"}" overwritten (v${version})`);
    } else {
      await PageModel.create({
        slug,
        title: TITLES[slug] ?? slug,
        published: content,
        version: 1,
        publishedAt: now,
      });
      await PageVersion.create({ slug, version: 1, content, publishedAt: now });
      log(`page "${slug || "/"}" created`);
    }
  }
}

async function seedNavigationStep() {
  const value = navigationSchema.parse(seedNavigation);
  const exists = await Setting.exists({ key: "navigation" });
  if (exists && !force) return log("navigation exists, kept");
  await Setting.findOneAndUpdate({ key: "navigation" }, { value }, { upsert: true });
  log(`navigation ${exists ? "overwritten" : "created"}`);
}

async function seedCollection<T extends CaseStudy | ClientLogo>(
  name: string,
  model: Model<any>, // eslint-disable-line @typescript-eslint/no-explicit-any -- either collection
  items: T[],
  validate: (item: T) => T,
) {
  const count = await model.countDocuments();
  if (count > 0 && !force) return log(`${name}: ${count} exist, kept`);
  await model.deleteMany({});
  await model.insertMany(
    items.map((item, i) => {
      const { id, ...rest } = validate(item);
      return { ...rest, key: id, order: i + 1 };
    }),
  );
  log(`${name}: ${items.length} ${count > 0 ? "replaced" : "created"}`);
}

async function seedAdminStep() {
  if ((await User.countDocuments()) > 0) return log("users exist, no admin created");
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    return log("no users yet: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD and run seed again");
  }
  // A short starter password is allowed: the account is flagged and the panel keeps asking
  // for a new one (which must meet PASSWORD_MIN) until it is changed.
  if (password.length < 8) throw new Error("SEED_ADMIN_PASSWORD must be 8+ characters");
  if (!LOGIN_ID.test(email)) throw new Error("SEED_ADMIN_EMAIL must be an email or a username");
  await User.create({
    email,
    name: "Administrator",
    role: "admin",
    passwordHash: await hashPassword(password),
    mustChangePassword: true,
  });
  log(`admin ${email} created`);
}

async function main() {
  await connectDb();
  console.log(
    force ? "Seeding (force: overwriting content)..." : "Seeding (keeping existing content)...",
  );
  await seedPagesStep();
  await seedNavigationStep();
  await seedCollection("case studies", CaseStudyModel, seedCaseStudies, (c) =>
    caseStudySchema.parse(c),
  );
  await seedCollection("client logos", ClientLogoModel, seedClientLogos, (c) =>
    clientLogoSchema.parse(c),
  );
  await seedAdminStep();
  // Build indexes now (unique slugs, TTLs) instead of on first use.
  await Promise.all(
    [
      PageModel,
      PageVersion,
      Setting,
      CaseStudyModel,
      ClientLogoModel,
      User,
      Session,
      AuditLog,
      Media,
      Lead,
      CareerApplication,
      RedirectModel,
    ].map((m) => (m as Model<unknown>).syncIndexes()),
  );
  console.log("Done.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDb());
