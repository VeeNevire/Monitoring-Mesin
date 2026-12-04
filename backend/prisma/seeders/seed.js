require('dotenv').config();
const { prisma } = require('../../src/config/database');
const bcrypt = require('bcryptjs');

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Seed Users (Upsert by username)
  const passwordHash = await bcrypt.hash('password123', 10);

  const usersData = [
    {
      username: 'admin',
      email: 'admin@pms.local',
      password: passwordHash,
      full_name: 'Administrator PMS',
      role: 'ADMIN',
    },
    {
      username: 'supervisor',
      email: 'supervisor@pms.local',
      password: passwordHash,
      full_name: 'Supervisor Produksi',
      role: 'SUPERVISOR',
    },
    {
      username: 'operator',
      email: 'operator@pms.local',
      password: passwordHash,
      full_name: 'Budi Santoso (Operator)',
      role: 'OPERATOR',
    },
    {
      username: 'manager',
      email: 'manager@pms.local',
      password: passwordHash,
      full_name: 'Plant Manager',
      role: 'MANAGER',
    },
  ];

  const createdUsers = {};
  for (const u of usersData) {
    const user = await prisma.user.upsert({
      where: { username: u.username },
      update: {
        email: u.email,
        full_name: u.full_name,
        role: u.role,
      },
      create: u,
    });
    createdUsers[u.username] = user;
    console.log(`👤 Seeded User: ${user.username} (${user.role})`);
  }

  // 2. Seed Machines (Upsert by code)
  const machinesData = [
    {
      code: 'MCH-001',
      name: 'Mesin Cat Stay 1',
      status: 'RUNNING',
      capacity_per_hour: 120,
    },
    {
      code: 'MCH-002',
      name: 'Mesin Oven 1',
      status: 'RUNNING',
      capacity_per_hour: 80,
    },
    {
      code: 'MCH-003',
      name: 'Mesin Cat Stay 2',
      status: 'IDLE',
      capacity_per_hour: 120,
    },
    {
      code: 'MCH-004',
      name: 'Mesin Oven 2',
      status: 'RUNNING',
      capacity_per_hour: 100,
    },
  ];

  const createdMachines = {};
  for (const m of machinesData) {
    const machine = await prisma.mesin.upsert({
      where: { code: m.code },
      update: {
        name: m.name,
        capacity_per_hour: m.capacity_per_hour,
      },
      create: m,
    });
    createdMachines[m.code] = machine;
    console.log(`⚙️ Seeded Mesin: ${machine.code} - ${machine.name}`);
  }

  // 4. Seed Products (Upsert by sku)
  const productsData = [
    { sku: 'PRD-CHASSIS-01', name: 'Chassis Frame Bracket', cycle_time: 4.5, description: 'Heavy duty steel bracket' },
    { sku: 'PRD-PANEL-02', name: 'Side Door Outer Panel', cycle_time: 6.0, description: 'Automotive door panel' },
    { sku: 'PRD-ENGINE-03', name: 'Engine Support Arm', cycle_time: 3.2, description: 'Precision forged arm' },
  ];

  const createdProducts = {};
  for (const p of productsData) {
    const product = await prisma.product.upsert({
      where: { sku: p.sku },
      update: {
        name: p.name,
        cycle_time: p.cycle_time,
        description: p.description,
      },
      create: p,
    });
    createdProducts[p.sku] = product;
    console.log(`📦 Seeded Product: ${product.name} (Cycle: ${product.cycle_time}s)`);
  }

  // 5. Seed Shifts (Upsert by name)
  const shiftsData = [
    { name: 'Shift 1 (Pagi)', start_time: '07:00', end_time: '15:00', planned_duration_minutes: 480 },
    { name: 'Shift 2 (Sore)', start_time: '15:00', end_time: '23:00', planned_duration_minutes: 480 },
    { name: 'Shift 3 (Malam)', start_time: '23:00', end_time: '07:00', planned_duration_minutes: 480 },
  ];

  const createdShifts = {};
  for (const s of shiftsData) {
    const shift = await prisma.shift.upsert({
      where: { name: s.name },
      update: {
        start_time: s.start_time,
        end_time: s.end_time,
        planned_duration_minutes: s.planned_duration_minutes,
      },
      create: s,
    });
    createdShifts[s.name] = shift;
    console.log(`⏰ Seeded Shift: ${shift.name}`);
  }

  // 6. Seed Downtime Reasons (Upsert by code)
  const reasonsData = [
    { code: 'BRK-001', category: 'Breakdown', description: 'Hydraulic pump mechanical failure' },
    { code: 'STP-001', category: 'Setup / Mold Change', description: 'Tooling setup and die changeover' },
    { code: 'MNT-001', category: 'Maintenance', description: 'Scheduled preventive lubrication & inspection' },
    { code: 'MAT-001', category: 'Material Shortage', description: 'Sheet metal coils out of stock' },
    { code: 'OPT-001', category: 'Operator Delay', description: 'Safety briefing & handover delay' },
    { code: 'QLT-001', category: 'Quality Adjustment', description: 'Calibration for dimensional tolerance defect' },
  ];

  const createdReasons = {};
  for (const r of reasonsData) {
    const reason = await prisma.downtimeReason.upsert({
      where: { code: r.code },
      update: {
        category: r.category,
        description: r.description,
      },
      create: r,
    });
    createdReasons[r.code] = reason;
    console.log(`⚠️ Seeded Downtime Reason: ${reason.code} - ${reason.category}`);
  }

  // 7. Seed Production Target (Normalized UTC date)
  const todayDateStr = new Date().toISOString().split('T')[0];
  const targetDate = new Date(`${todayDateStr}T00:00:00.000Z`);

  let target = await prisma.targetProduksi.findFirst({
    where: {
      mesin_id: createdMachines['MCH-001'].id,
      product_id: createdProducts['PRD-CHASSIS-01'].id,
      shift_id: createdShifts['Shift 1 (Pagi)'].id,
      target_date: targetDate,
    },
  });

  if (!target) {
    target = await prisma.targetProduksi.create({
      data: {
        mesin_id: createdMachines['MCH-001'].id,
        product_id: createdProducts['PRD-CHASSIS-01'].id,
        shift_id: createdShifts['Shift 1 (Pagi)'].id,
        target_date: targetDate,
        target_quantity: 1000,
        created_by: createdUsers['supervisor'].id,
      },
    });
    console.log(`🎯 Seeded Target Produksi: Target ${target.target_quantity} pcs for MCH-001`);
  } else {
    console.log(`🎯 Existing Target Produksi found: Target ${target.target_quantity} pcs for MCH-001`);
  }

  // 8. Seed Production Logs (Check existing first)
  let prodLog = await prisma.produksiLog.findFirst({
    where: {
      mesin_id: createdMachines['MCH-001'].id,
      product_id: createdProducts['PRD-CHASSIS-01'].id,
      shift_id: createdShifts['Shift 1 (Pagi)'].id,
      production_date: targetDate,
    },
  });

  if (!prodLog) {
    prodLog = await prisma.produksiLog.create({
      data: {
        mesin_id: createdMachines['MCH-001'].id,
        product_id: createdProducts['PRD-CHASSIS-01'].id,
        shift_id: createdShifts['Shift 1 (Pagi)'].id,
        user_id: createdUsers['operator'].id,
        target_id: target.id,
        production_date: targetDate,
        good_quantity: 980,
        reject_quantity: 20,
        total_quantity: 1000,
        notes: 'Produksi berjalan lancar, 20 pcs reject karena burr tajam',
        status: 'VERIFIED',
        verified_by: createdUsers['supervisor'].id,
        verified_at: new Date(),
      },
    });
    console.log(`📋 Seeded Produksi Log: ${prodLog.total_quantity} pcs recorded`);
  } else {
    console.log(`📋 Existing Produksi Log found: ${prodLog.total_quantity} pcs`);
  }

  // 9. Seed Downtime Logs (Check existing first)
  let downLog = await prisma.downtimeLog.findFirst({
    where: {
      mesin_id: createdMachines['MCH-001'].id,
      reason_id: createdReasons['STP-001'].id,
      status: 'RESOLVED',
    },
  });

  if (!downLog) {
    const startTime = new Date();
    startTime.setHours(startTime.getHours() - 1);
    const endTime = new Date();

    downLog = await prisma.downtimeLog.create({
      data: {
        mesin_id: createdMachines['MCH-001'].id,
        shift_id: createdShifts['Shift 1 (Pagi)'].id,
        reason_id: createdReasons['STP-001'].id,
        user_id: createdUsers['operator'].id,
        start_time: startTime,
        end_time: endTime,
        duration_minutes: 60,
        action_taken: 'Penggantian die stamping cetakan selesai dilakukan oleh tim maintenance',
        status: 'RESOLVED',
        resolved_by: createdUsers['supervisor'].id,
      },
    });
    console.log('⏱️ Seeded Resolved Downtime Log (60 minutes)');
  } else {
    console.log('⏱️ Existing Downtime Log found');
  }

  // 10. Seed System Notifications (Check existing first)
  const existingNotification = await prisma.notification.findFirst({
    where: {
      user_id: createdUsers['admin'].id,
      title: 'Selamat Datang di Production Monitoring System',
    },
  });

  if (!existingNotification) {
    await prisma.notification.create({
      data: {
        user_id: createdUsers['admin'].id,
        title: 'Selamat Datang di Production Monitoring System',
        message: 'Sistem monitoring produksi siap digunakan. Silakan kelola master data dan pantau dashboard.',
        type: 'INFO',
      },
    });
    console.log('🔔 Seeded Initial Notification');
  } else {
    console.log('🔔 Existing Notification found');
  }

  console.log('✅ Database seeding finished successfully!');
}

main()
  .catch((e) => {
    console.error('\n❌ Seeding error:', e.message);

    // Provide friendly Indonesian troubleshooting guides for common MySQL errors
    if (e.code === 'P1001') {
      console.error('\n💡 Solusi: Server database MySQL tidak dapat dihubungi.');
      console.error('   1. Pastikan MySQL (atau XAMPP / Laragon / Docker) sudah berjalan (RUNNING).');
      console.error('   2. Periksa DB_HOST dan DB_PORT di file .env.');
    } else if (e.code === 'P1000') {
      console.error('\n💡 Solusi: Autentikasi database MySQL gagal.');
      console.error('   Periksa apakah DB_USER dan DB_PASSWORD di file .env sudah sesuai dengan user MySQL Anda.');
    } else if (e.code === 'P1003') {
      console.error('\n💡 Solusi: Database belum dibuat di MySQL.');
      console.error('   Buat database terlebih dahulu via mysql terminal atau phpMyAdmin:');
      console.error('   CREATE DATABASE production_monitoring;');
    } else if (e.code === 'P2021' || e.message.includes("Table") || e.message.includes("doesn't exist")) {
      console.error('\n💡 Solusi: Tabel belum dibuat di database.');
      console.error('   Jalankan migrasi terlebih dahulu:');
      console.error('   npm run prisma:migrate  atau  npx prisma db push');
    }

    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
