import { PrismaClient, DifficultyLevel, PromptType, GameType, Category } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';

const connectionString = process.env.DATABASE_URL;
// Use max: 1 to prevent connection exhaustion on Neon serverless databases
const pool = new Pool({ connectionString, max: 1 });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Terminating other database connections to break table locks...");
  try {
    await prisma.$executeRawUnsafe(`
      SELECT pg_terminate_backend(pid) 
      FROM pg_stat_activity 
      WHERE datname = current_database() 
        AND pid <> pg_backend_pid();
    `);
    console.log("Other sessions terminated successfully.");
  } catch (e) {
    console.log("Could not terminate other backends (non-critical):", e);
  }

  console.log("Cleaning up existing prompts...");
  await prisma.prompt.deleteMany({});
  console.log("Cleanup finished.");

  console.log("Reading prompts from sherehe.json.txt...");
  const filePath = path.join(process.cwd(), 'sherehe.json.txt');
  const fileContent = fs.readFileSync(filePath, 'utf-8');
  const rawPrompts = JSON.parse(fileContent);

  console.log(`Parsed ${rawPrompts.length} prompts from file.`);

  // Map to Prisma structure and filter for allowed levels (WILD, SAVAGE)
  const promptsToInsert = rawPrompts
    .filter((p: any) => p.level === 'WILD' || p.level === 'SAVAGE')
    .map((p: any) => ({
      type: p.type as PromptType,
      level: p.level as DifficultyLevel,
      category: null,
      text: p.text,
      gameType: GameType.TRUTH_OR_DARE,
    }));

  // Add a few wildcards
  const wildcards = [
    {
      type: PromptType.WILDCARD,
      level: null,
      category: null,
      text: "Everyone Drinks! (Piga sherehe!)",
      gameType: GameType.TRUTH_OR_DARE,
    },
    {
      type: PromptType.WILDCARD,
      level: null,
      category: null,
      text: "The person to your left takes a double shot!",
      gameType: GameType.TRUTH_OR_DARE,
    },
    {
      type: PromptType.WILDCARD,
      level: null,
      category: null,
      text: "Bartender's choice: Pick anyone in the room to take a shot.",
      gameType: GameType.TRUTH_OR_DARE,
    },
  ];

  // Load Never Have I Ever prompts
  console.log("Reading Never Have I Ever prompts from never_have_i_ever.json...");
  const nhiePath = path.join(process.cwd(), 'never_have_i_ever.json');
  let nhiePrompts: any[] = [];
  if (fs.existsSync(nhiePath)) {
    const nhieContent = fs.readFileSync(nhiePath, 'utf-8');
    nhiePrompts = JSON.parse(nhieContent);
    console.log(`Parsed ${nhiePrompts.length} NHIE prompts.`);
  }

  const nhieToInsert = nhiePrompts.map((p: any) => ({
    type: PromptType.NEVER_HAVE_I_EVER,
    level: p.level as DifficultyLevel,
    category: null,
    text: p.text,
    gameType: GameType.NEVER_HAVE_I_EVER,
  }));

  // Load Charades prompts
  console.log("Reading Charades prompts from charades.json...");
  const charadesPath = path.join(process.cwd(), 'charades.json');
  let charadesPromptsList: any[] = [];
  if (fs.existsSync(charadesPath)) {
    const charadesContent = fs.readFileSync(charadesPath, 'utf-8');
    charadesPromptsList = JSON.parse(charadesContent);
    console.log(`Parsed ${charadesPromptsList.length} Charades prompts.`);
  }

  const charadesToInsert = charadesPromptsList.map((p: any) => ({
    type: null,
    level: null,
    category: p.category as Category,
    text: p.text,
    gameType: GameType.CHARADES,
  }));

  const finalPool = [...promptsToInsert, ...wildcards, ...nhieToInsert, ...charadesToInsert];

  console.log(`Inserting ${finalPool.length} prompts sequentially to prevent transaction timeouts...`);
  
  // Insert in chunks of 50 to ensure Neon stability
  const chunkSize = 50;
  for (let i = 0; i < finalPool.length; i += chunkSize) {
    const chunk = finalPool.slice(i, i + chunkSize);
    console.log(`Inserting chunk ${i / chunkSize + 1} (${chunk.length} prompts)...`);
    await prisma.prompt.createMany({
      data: chunk,
    });
  }

  console.log("Successfully seeded database from all JSON files!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
