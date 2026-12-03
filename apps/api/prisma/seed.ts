import { PrismaClient, Role, UnitOfMeasure } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash('Admin123!', 10);
  const managerPasswordHash = await bcrypt.hash('Manager123!', 10);
  const cashierPasswordHash = await bcrypt.hash('Cashier123!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@grocery.test' },
    update: {},
    create: {
      email: 'admin@grocery.test',
      passwordHash: adminPasswordHash,
      firstName: 'Ada',
      lastName: 'Admin',
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: 'manager@grocery.test' },
    update: {},
    create: {
      email: 'manager@grocery.test',
      passwordHash: managerPasswordHash,
      firstName: 'Max',
      lastName: 'Manager',
      role: Role.MANAGER,
    },
  });

  await prisma.user.upsert({
    where: { email: 'cashier@grocery.test' },
    update: {},
    create: {
      email: 'cashier@grocery.test',
      passwordHash: cashierPasswordHash,
      firstName: 'Cara',
      lastName: 'Cashier',
      role: Role.CASHIER,
    },
  });

  const produce = await prisma.category.upsert({
    where: { name: 'Produce' },
    update: {},
    create: { name: 'Produce' },
  });
  const dairy = await prisma.category.upsert({
    where: { name: 'Dairy' },
    update: {},
    create: { name: 'Dairy' },
  });
  const bakery = await prisma.category.upsert({
    where: { name: 'Bakery' },
    update: {},
    create: { name: 'Bakery' },
  });
  const poultry = await prisma.category.upsert({
    where: { name: 'Poultry' },
    update: {},
    create: { name: 'Poultry' },
  });
  const snacksAndBeverages = await prisma.category.upsert({
    where: { name: 'Snacks & Beverages' },
    update: {},
    create: { name: 'Snacks & Beverages' },
  });

  let supplier = await prisma.supplier.findFirst({
    where: { name: 'Fresh Farms Distribution' },
  });
  if (!supplier) {
    supplier = await prisma.supplier.create({
      data: {
        name: 'Fresh Farms Distribution',
        contactPerson: 'Priya Shah',
        email: 'orders@freshfarms.test',
        phone: '555-0100',
        address: '100 Market St',
      },
    });
  }

  const daysFromNow = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d;
  };

  // Bananas gets two batches (different expiry) so the seeded data can
  // demonstrate FEFO deduction across batches: selling more than the first
  // batch's 50 units must draw the remainder from the second, later-expiring
  // batch, in that order.
  const products = [
    {
      sku: 'PRD-0001',
      barcode: '8901000000011',
      hsnCode: '0803',
      name: 'Bananas (per kg)',
      categoryId: produce.id,
      unitOfMeasure: UnitOfMeasure.KG,
      costPrice: '30.00',
      sellingPrice: '60.00',
      taxRate: '0',
      batches: [
        { batchNumber: 'BATCH-BAN-01', quantity: 50, expiryDate: daysFromNow(4) },
        { batchNumber: 'BATCH-BAN-02', quantity: 100, expiryDate: daysFromNow(12) },
      ],
    },
    {
      sku: 'PRD-0002',
      barcode: '8901000000028',
      hsnCode: '0401',
      name: 'Whole Milk 1L',
      categoryId: dairy.id,
      unitOfMeasure: UnitOfMeasure.LITRE,
      costPrice: '42.00',
      sellingPrice: '65.00',
      taxRate: '0',
      batches: [{ batchNumber: 'BATCH-MLK-01', quantity: 80, expiryDate: daysFromNow(3) }],
    },
    {
      sku: 'PRD-0003',
      barcode: '8901000000035',
      hsnCode: '1905',
      name: 'Sourdough Loaf',
      categoryId: bakery.id,
      unitOfMeasure: UnitOfMeasure.EACH,
      costPrice: '70.00',
      sellingPrice: '120.00',
      taxRate: '5',
      batches: [{ batchNumber: 'BATCH-SRD-01', quantity: 40, expiryDate: daysFromNow(2) }],
    },
    {
      sku: 'PRD-0004',
      barcode: '8901000000042',
      hsnCode: '0406',
      name: 'Cheddar Cheese Block 250g',
      categoryId: dairy.id,
      unitOfMeasure: UnitOfMeasure.PACK,
      costPrice: '120.00',
      sellingPrice: '180.00',
      taxRate: '5',
      batches: [{ batchNumber: 'BATCH-CHD-01', quantity: 5, expiryDate: daysFromNow(20) }],
    },
    {
      sku: 'PRD-0005',
      barcode: '8901000000059',
      hsnCode: '0702',
      name: 'Roma Tomatoes (per kg)',
      categoryId: produce.id,
      unitOfMeasure: UnitOfMeasure.KG,
      costPrice: '25.00',
      sellingPrice: '40.00',
      taxRate: '0',
      batches: [{ batchNumber: 'BATCH-TOM-01', quantity: 8, expiryDate: daysFromNow(5) }],
    },
    {
      sku: 'PRD-0006',
      barcode: '8901000000066',
      hsnCode: '0407',
      name: 'Farm Eggs (dozen)',
      categoryId: poultry.id,
      unitOfMeasure: UnitOfMeasure.DOZEN,
      costPrice: '55.00',
      sellingPrice: '80.00',
      taxRate: '0',
      batches: [{ batchNumber: 'BATCH-EGG-01', quantity: 30, expiryDate: daysFromNow(15) }],
    },
    {
      sku: 'PRD-0007',
      barcode: '8901000000073',
      hsnCode: '0808',
      name: 'Green Apples (dozen)',
      categoryId: produce.id,
      unitOfMeasure: UnitOfMeasure.DOZEN,
      costPrice: '70.00',
      sellingPrice: '110.00',
      taxRate: '0',
      batches: [{ batchNumber: 'BATCH-APL-01', quantity: 20, expiryDate: daysFromNow(10) }],
    },
    {
      sku: 'PRD-0008',
      barcode: '8901000000080',
      hsnCode: '1806',
      name: 'Premium Chocolate Box',
      categoryId: snacksAndBeverages.id,
      unitOfMeasure: UnitOfMeasure.PACK,
      costPrice: '180.00',
      sellingPrice: '299.00',
      taxRate: '18',
      batches: [{ batchNumber: 'BATCH-CHOC-01', quantity: 25, expiryDate: daysFromNow(90) }],
    },
    {
      sku: 'PRD-0009',
      barcode: '8901000000097',
      hsnCode: '2202',
      name: 'Cola Can 300ml',
      categoryId: snacksAndBeverages.id,
      unitOfMeasure: UnitOfMeasure.EACH,
      costPrice: '25.00',
      sellingPrice: '45.00',
      taxRate: '40',
      batches: [{ batchNumber: 'BATCH-COLA-01', quantity: 60, expiryDate: daysFromNow(180) }],
    },
  ];

  for (const p of products) {
    const product = await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: {
        sku: p.sku,
        barcode: p.barcode,
        hsnCode: p.hsnCode,
        name: p.name,
        categoryId: p.categoryId,
        unitOfMeasure: p.unitOfMeasure,
        costPrice: p.costPrice,
        sellingPrice: p.sellingPrice,
        taxRate: p.taxRate,
        defaultSupplierId: supplier.id,
      },
    });

    const totalQty = p.batches.reduce((sum, b) => sum + b.quantity, 0);

    await prisma.inventory.upsert({
      where: { productId: product.id },
      update: {},
      create: {
        productId: product.id,
        quantityOnHand: totalQty,
        reorderThreshold: 10,
        reorderQuantity: 50,
      },
    });

    const existingBatches = await prisma.productBatch.count({ where: { productId: product.id } });
    if (existingBatches === 0) {
      for (const batch of p.batches) {
        await prisma.productBatch.create({
          data: {
            productId: product.id,
            batchNumber: batch.batchNumber,
            expiryDate: batch.expiryDate,
            quantityOnHand: batch.quantity,
          },
        });
      }
    }
  }

  console.log('Seed complete.');
  console.log('Login with: admin@grocery.test / Admin123!');
  console.log('           manager@grocery.test / Manager123!');
  console.log('           cashier@grocery.test / Cashier123!');
  console.log(`Admin user id: ${admin.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
