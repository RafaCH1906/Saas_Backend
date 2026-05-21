import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const LEGACY_DEMO_ADMIN_USERNAME = 'admin';

function getAdminConfigFromEnv():
  | { username: string; password: string; fullName: string }
  | null {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const fullName =
    process.env.ADMIN_FULL_NAME?.trim() || 'Administrador del Sistema';

  if (!username || !password) {
    return null;
  }

  if (password.length < 8) {
    throw new Error(
      'ADMIN_PASSWORD debe tener al menos 8 caracteres. Configúralo solo en .env (nunca en el repo).',
    );
  }

  return { username, password, fullName };
}

async function seedCatalogs(companyId: string) {
  const garmentTypes = ['Polo', 'Polera', 'Camisa', 'Pantalón', 'Shorts'];
  for (const name of garmentTypes) {
    await prisma.garmentType.upsert({
      where: { companyId_name: { companyId, name } },
      update: {},
      create: { companyId, name },
    });
  }

  const fitTypes = ['Oversize', 'Boxyfit', 'Regular', 'Slim', 'Comfort'];
  for (const name of fitTypes) {
    await prisma.fitType.upsert({
      where: { companyId_name: { companyId, name } },
      update: {},
      create: { companyId, name },
    });
  }

  const colors = [
    { name: 'Negro', hexCode: '#000000' },
    { name: 'Blanco', hexCode: '#FFFFFF' },
    { name: 'Rojo', hexCode: '#FF0000' },
    { name: 'Azul', hexCode: '#0000FF' },
    { name: 'Verde', hexCode: '#00FF00' },
    { name: 'Gris', hexCode: '#808080' },
  ];

  for (const color of colors) {
    await prisma.color.upsert({
      where: { companyId_hexCode: { companyId, hexCode: color.hexCode } },
      update: {},
      create: { companyId, ...color },
    });
  }

  const sizes = [
    { name: 'XS', sortOrder: 1 },
    { name: 'S', sortOrder: 2 },
    { name: 'M', sortOrder: 3 },
    { name: 'L', sortOrder: 4 },
    { name: 'XL', sortOrder: 5 },
    { name: 'XXL', sortOrder: 6 },
  ];

  for (const size of sizes) {
    await prisma.size.upsert({
      where: { companyId_name: { companyId, name: size.name } },
      update: {},
      create: { companyId, ...size },
    });
  }
}

async function seedAdminUser(companyId: string) {
  const adminConfig = getAdminConfigFromEnv();

  if (!adminConfig) {
    console.warn(
      '⚠ Admin omitido: define ADMIN_USERNAME y ADMIN_PASSWORD en tu archivo .env',
    );
    return;
  }

  const { username, password, fullName } = adminConfig;
  const passwordHash = await bcrypt.hash(password, 10);

  // Quitar usuario demo legado (username/password que estaban en el repo)
  if (username !== LEGACY_DEMO_ADMIN_USERNAME) {
    await prisma.user.deleteMany({
      where: {
        companyId,
        username: LEGACY_DEMO_ADMIN_USERNAME,
      },
    });
    console.log(`✓ Usuario demo legado "${LEGACY_DEMO_ADMIN_USERNAME}" eliminado`);
  }

  const adminUser = await prisma.user.upsert({
    where: {
      companyId_username: { companyId, username },
    },
    update: {
      passwordHash,
      fullName,
      role: UserRole.ADMIN,
      storeId: null,
      active: true,
    },
    create: {
      companyId,
      username,
      passwordHash,
      fullName,
      role: UserRole.ADMIN,
      active: true,
    },
  });

  console.log(`✓ Admin user (${username}):`, adminUser.id);
  console.log(
    `   Login: ruc=${process.env.SEED_COMPANY_RUC}, username=${username}, password=<ADMIN_PASSWORD en .env>`,
  );
}

async function main() {
  console.log('🌱 Starting seed...');

  const seedRuc = process.env.SEED_COMPANY_RUC?.trim() || '20123456789';

  const company = await prisma.company.upsert({
    where: { ruc: seedRuc },
    update: {},
    create: {
      ruc: seedRuc,
      legalName: 'Tiendas Fashion Perú S.A.C.',
      tradeName: 'Fashion Perú',
      fiscalAddress: 'Av. Javier Prado 123, San Isidro, Lima',
      ubigeo: '150131',
    },
  });
  console.log('✓ Company:', company.id, `(RUC ${seedRuc})`);

  const store = await prisma.store.upsert({
    where: {
      companyId_code: { companyId: company.id, code: 'LOC-01' },
    },
    update: {},
    create: {
      companyId: company.id,
      code: 'LOC-01',
      name: 'Tienda Principal',
      address: 'Av. Javier Prado 123, San Isidro, Lima',
      ubigeo: '150131',
    },
  });
  console.log('✓ Store:', store.id);

  await seedAdminUser(company.id);
  await seedCatalogs(company.id);
  console.log('✓ Catalogs seeded for company');

  console.log('✅ Seed completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
