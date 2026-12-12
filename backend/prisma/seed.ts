import { PrismaClient, UserRole, MembershipStatus, CopyStatus, LoanStatus } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding LibraCore development database...');

  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 1. Library Settings
  const defaultSettings = [
    { key: 'loanDurationDays', value: '14', description: 'Default borrowing period in days' },
    { key: 'maxActiveLoans', value: '5', description: 'Maximum concurrent active loans per member' },
    { key: 'finePerDay', value: '1.50', description: 'Overdue fine rate per day after grace period' },
    { key: 'gracePeriodDays', value: '1', description: 'Grace days before overdue fines accrue' },
    { key: 'reservationHoldHours', value: '48', description: 'Hours a ready copy is held for pickup' },
  ];

  for (const setting of defaultSettings) {
    await prisma.librarySetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value, description: setting.description },
      create: setting,
    });
  }

  // 2. Staff & Member Users
  const admin = await prisma.user.upsert({
    where: { email: 'admin@libracore.local' },
    update: {},
    create: {
      email: 'admin@libracore.local',
      passwordHash,
      fullName: 'Helena Vance',
      role: UserRole.ADMIN,
    },
  });

  const librarian = await prisma.user.upsert({
    where: { email: 'librarian@libracore.local' },
    update: {},
    create: {
      email: 'librarian@libracore.local',
      passwordHash,
      fullName: 'Samuel Bekele',
      role: UserRole.LIBRARIAN,
    },
  });

  const memberUser1 = await prisma.user.upsert({
    where: { email: 'member1@libracore.local' },
    update: {},
    create: {
      email: 'member1@libracore.local',
      passwordHash,
      fullName: 'Dawit Tadesse',
      role: UserRole.MEMBER,
      member: {
        create: {
          memberCode: 'MEM-1001',
          phone: '+251-911-000101',
          address: 'Bole Sub-City, Addis Ababa',
          membershipStatus: MembershipStatus.ACTIVE,
        },
      },
    },
    include: { member: true },
  });

  await prisma.user.upsert({
    where: { email: 'member2@libracore.local' },
    update: {},
    create: {
      email: 'member2@libracore.local',
      passwordHash,
      fullName: 'Meron Alemu',
      role: UserRole.MEMBER,
      member: {
        create: {
          memberCode: 'MEM-1002',
          phone: '+251-911-000102',
          address: 'Adama City Center',
          membershipStatus: MembershipStatus.ACTIVE,
        },
      },
    },
  });

  // 3. Categories
  const softwareEng = await prisma.category.upsert({
    where: { slug: 'software-engineering' },
    update: {},
    create: {
      name: 'Software Engineering',
      slug: 'software-engineering',
      description: 'Architecture, clean code, testing, and distributed systems.',
    },
  });

  const literature = await prisma.category.upsert({
    where: { slug: 'world-literature' },
    update: {},
    create: {
      name: 'World Literature',
      slug: 'world-literature',
      description: 'Classic and contemporary literary fiction from around the globe.',
    },
  });

  const history = await prisma.category.upsert({
    where: { slug: 'history-philosophy' },
    update: {},
    create: {
      name: 'History & Philosophy',
      slug: 'history-philosophy',
      description: 'Historical analysis, ethics, and philosophical inquiry.',
    },
  });

  // 4. Authors
  const martin = await prisma.author.create({
    data: { name: 'Robert C. Martin', bio: 'Software craftsman and author of Clean Code.' },
  });
  const kleppmann = await prisma.author.create({
    data: { name: 'Martin Kleppmann', bio: 'Distributed systems researcher and author.' },
  });
  const achebe = await prisma.author.create({
    data: { name: 'Chinua Achebe', bio: 'Renowned novelist, poet, and critic.' },
  });
  const harari = await prisma.author.create({
    data: { name: 'Yuval Noah Harari', bio: 'Historian and professor.' },
  });

  // 5. Books & Physical Copies
  const cleanCode = await prisma.book.upsert({
    where: { isbn: '9780132350884' },
    update: {},
    create: {
      title: 'Clean Code',
      subtitle: 'A Handbook of Agile Software Craftsmanship',
      isbn: '9780132350884',
      description: 'Practical principles and patterns for writing readable, maintainable software.',
      publisher: 'Prentice Hall',
      publishedYear: 2008,
      language: 'English',
      pageCount: 464,
      isFeatured: true,
      categoryId: softwareEng.id,
      authors: { create: [{ authorId: martin.id }] },
      copies: {
        create: [
          { copyCode: 'LIB-001', status: CopyStatus.AVAILABLE, conditionNotes: 'Like new' },
          { copyCode: 'LIB-002', status: CopyStatus.BORROWED, conditionNotes: 'Good condition' },
          { copyCode: 'LIB-003', status: CopyStatus.AVAILABLE, conditionNotes: 'Minor shelf wear' },
          { copyCode: 'LIB-004', status: CopyStatus.DAMAGED, conditionNotes: 'Loose spine — under repair' },
        ],
      },
    },
    include: { copies: true },
  });

  await prisma.book.upsert({
    where: { isbn: '9781449373320' },
    update: {},
    create: {
      title: 'Designing Data-Intensive Applications',
      subtitle: 'The Big Ideas Behind Reliable, Scalable, and Maintainable Systems',
      isbn: '9781449373320',
      description: 'Deep dive into storage engines, replication, partitioning, and stream processing.',
      publisher: "O'Reilly Media",
      publishedYear: 2017,
      language: 'English',
      pageCount: 616,
      isFeatured: true,
      categoryId: softwareEng.id,
      authors: { create: [{ authorId: kleppmann.id }] },
      copies: {
        create: [
          { copyCode: 'LIB-005', status: CopyStatus.AVAILABLE },
          { copyCode: 'LIB-006', status: CopyStatus.AVAILABLE },
        ],
      },
    },
  });

  await prisma.book.upsert({
    where: { isbn: '9780385474542' },
    update: {},
    create: {
      title: 'Things Fall Apart',
      isbn: '9780385474542',
      description: 'A landmark novel chronicling pre-colonial life and the arrival of colonialism in Nigeria.',
      publisher: 'Anchor Books',
      publishedYear: 1958,
      language: 'English',
      pageCount: 209,
      isFeatured: true,
      categoryId: literature.id,
      authors: { create: [{ authorId: achebe.id }] },
      copies: {
        create: [
          { copyCode: 'LIB-007', status: CopyStatus.AVAILABLE },
          { copyCode: 'LIB-008', status: CopyStatus.AVAILABLE },
        ],
      },
    },
  });

  await prisma.book.upsert({
    where: { isbn: '9780062316097' },
    update: {},
    create: {
      title: 'Sapiens: A Brief History of Humankind',
      isbn: '9780062316097',
      description: 'An exploration of the Cognitive, Agricultural, and Scientific Revolutions.',
      publisher: 'Harper',
      publishedYear: 2015,
      language: 'English',
      pageCount: 443,
      isFeatured: false,
      categoryId: history.id,
      authors: { create: [{ authorId: harari.id }] },
      copies: {
        create: [{ copyCode: 'LIB-009', status: CopyStatus.AVAILABLE }],
      },
    },
  });

  // 6. Sample Active Loan matching LIB-002 (BORROWED)
  const borrowedCopy = cleanCode.copies.find((c) => c.copyCode === 'LIB-002');
  if (borrowedCopy && memberUser1.member) {
    const existingLoan = await prisma.loan.findFirst({
      where: { bookCopyId: borrowedCopy.id, status: LoanStatus.ACTIVE },
    });
    if (!existingLoan) {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 10);
      await prisma.loan.create({
        data: {
          bookCopyId: borrowedCopy.id,
          memberId: memberUser1.member.id,
          issuedById: librarian.id,
          status: LoanStatus.ACTIVE,
          dueDate,
        },
      });
    }
  }

  // 7. Initial Audit Log
  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: 'SYSTEM_SEED_COMPLETED',
      entityType: 'System',
      entityId: 'seed-v1',
      metadata: { seededBy: admin.email },
    },
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });