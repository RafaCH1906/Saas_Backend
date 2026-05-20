import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create default company
  const company = await prisma.company.upsert({
    where: { ruc: '20123456789' },
    update: {},
    create: {
      name: 'Tiendas Fashion Perú',
      ruc: '20123456789',
    },
  });
  console.log('✓ Company created:', company.id);

  // Create default store
  const store = await prisma.store.upsert({
    where: {
      id: company.id + '-default-store', // Simple ID for default store
    },
    update: {},
    create: {
      id: company.id + '-default-store',
      companyId: company.id,
      name: 'Tienda Principal',
      address: 'Av. Javier Prado 123, San Isidro, Lima',
    },
  });
  console.log('✓ Store created:', store.id);

  // Create admin user
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      companyId: company.id,
      storeId: store.id,
      username: 'admin',
      passwordHash: adminPasswordHash,
      fullName: 'Administrador del Sistema',
      role: 'ADMIN',
      active: true,
    },
  });
  console.log('✓ Admin user created:', adminUser.id);

  // Create garment types
  const garmentTypes = [
    { name: 'Polo' },
    { name: 'Polera' },
    { name: 'Camisa' },
    { name: 'Pantalón' },
    { name: 'Shorts' },
  ];

  for (const garmentType of garmentTypes) {
    await prisma.garmentType.upsert({
      where: { name: garmentType.name },
      update: {},
      create: garmentType,
    });
  }
  console.log('✓ Garment types created');

  // Create fit types
  const fitTypes = [
    { name: 'Oversize' },
    { name: 'Boxyfit' },
    { name: 'Regular' },
    { name: 'Slim' },
    { name: 'Comfort' },
  ];

  for (const fitType of fitTypes) {
    await prisma.fitType.upsert({
      where: { name: fitType.name },
      update: {},
      create: fitType,
    });
  }
  console.log('✓ Fit types created');

  // Create colors
  const colors = [
    { name: 'Negro', hexCode: '#000000' },
    { name: 'Blanco', hexCode: '#FFFFFF' },
    { name: 'Rojo', hexCode: '#FF0000' },
    { name: 'Azul', hexCode: '#0000FF' },
    { name: 'Verde', hexCode: '#00FF00' },
    { name: 'Amarillo', hexCode: '#FFFF00' },
    { name: 'Gris', hexCode: '#808080' },
    { name: 'Beige', hexCode: '#F5F5DC' },
    { name: 'Marrón', hexCode: '#A52A2A' },
    { name: 'Naranja', hexCode: '#FFA500' },
  ];

  for (const color of colors) {
    await prisma.color.upsert({
      where: { hexCode: color.hexCode },
      update: {},
      create: color,
    });
  }
  console.log('✓ Colors created');

  // Create sizes
  const sizes = [
    { name: 'XS', sortOrder: 1 },
    { name: 'S', sortOrder: 2 },
    { name: 'M', sortOrder: 3 },
    { name: 'L', sortOrder: 4 },
    { name: 'XL', sortOrder: 5 },
    { name: 'XXL', sortOrder: 6 },
    { name: 'XXXL', sortOrder: 7 },
  ];

  for (const size of sizes) {
    await prisma.size.upsert({
      where: { name: size.name },
      update: {},
      create: size,
    });
  }
  console.log('✓ Sizes created');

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
