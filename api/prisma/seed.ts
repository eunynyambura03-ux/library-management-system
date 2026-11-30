import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Library Management System database...');

  // Clean existing records in reverse dependency order
  await prisma.booking.deleteMany();
  await prisma.borrowRequest.deleteMany();
  await prisma.review.deleteMany();
  await prisma.book.deleteMany();
  await prisma.genre.deleteMany();
  await prisma.space.deleteMany();
  await prisma.user.deleteMany();

  const defaultPassword = process.env.SEED_DEFAULT_PASSWORD || 'Library123!';
  const hashedPassword = await bcrypt.hash(defaultPassword, 10);

  // 1. Seed Users (Patrons and Librarian)
  await prisma.user.create({
    data: {
      email: 'librarian@libraryhub.org',
      name: 'Eleanor Vance',
      password: hashedPassword,
      role: Role.LIBRARIAN,
    },
  });

  const patron1 = await prisma.user.create({
    data: {
      email: 'marcus.aurelius@reader.org',
      name: 'Marcus Aurelius',
      password: hashedPassword,
      role: Role.PATRON,
    },
  });

  const patron2 = await prisma.user.create({
    data: {
      email: 'ada.lovelace@reader.org',
      name: 'Ada Lovelace',
      password: hashedPassword,
      role: Role.PATRON,
    },
  });

  console.log('Seeded users: 1 Librarian, 2 Patrons');

  // 2. Seed at least 4 Genres (We seed 5 distinct genres)
  const genresData = [
    {
      name: 'Science & Technology',
      description: 'Foundations of computer science, engineering, physics, and future innovations.',
    },
    {
      name: 'Philosophy & Ethics',
      description: 'Classical logic, moral philosophy, epistemological inquiries, and mindful living.',
    },
    {
      name: 'Literary Fiction',
      description: 'Acclaimed contemporary and classic prose exploring the human condition.',
    },
    {
      name: 'Mystery & Thriller',
      description: 'Suspenseful detective stories, forensic mysteries, and psychological puzzles.',
    },
    {
      name: 'Science Fiction & Fantasy',
      description: 'Speculative worlds, cosmic exploration, epic sagas, and cybernetic futures.',
    },
  ];

  const genres = await Promise.all(
    genresData.map((g) =>
      prisma.genre.create({
        data: g,
      }),
    ),
  );

  console.log(`Seeded ${genres.length} Genres.`);

  const [sciTech, philosophy, litFiction, mystery, sciFi] = genres;

  // 3. Seed at least 15 Books distributed across those genres (16 total books)
  const booksData = [
    // Science & Technology (4 books)
    {
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      isbn: '978-1449373320',
      publishedYear: 2017,
      totalCopies: 4,
      availableCopies: 3,
      genreId: sciTech.id,
    },
    {
      title: 'Structure and Interpretation of Computer Programs',
      author: 'Harold Abelson & Gerald Jay Sussman',
      isbn: '978-0262510875',
      publishedYear: 1996,
      totalCopies: 3,
      availableCopies: 2,
      genreId: sciTech.id,
    },
    {
      title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
      author: 'Robert C. Martin',
      isbn: '978-0132350884',
      publishedYear: 2008,
      totalCopies: 5,
      availableCopies: 5,
      genreId: sciTech.id,
    },
    {
      title: 'The Pragmatic Programmer',
      author: 'David Thomas & Andrew Hunt',
      isbn: '978-0135957059',
      publishedYear: 2019,
      totalCopies: 4,
      availableCopies: 4,
      genreId: sciTech.id,
    },

    // Philosophy & Ethics (3 books)
    {
      title: 'Meditations',
      author: 'Marcus Aurelius',
      isbn: '978-0140449334',
      publishedYear: 2006,
      totalCopies: 6,
      availableCopies: 4,
      genreId: philosophy.id,
    },
    {
      title: 'Nicomachean Ethics',
      author: 'Aristotle',
      isbn: '978-0199213610',
      publishedYear: 2009,
      totalCopies: 3,
      availableCopies: 3,
      genreId: philosophy.id,
    },
    {
      title: 'Justice: What is the Right Thing to Do?',
      author: 'Michael J. Sandel',
      isbn: '978-0374532505',
      publishedYear: 2010,
      totalCopies: 3,
      availableCopies: 2,
      genreId: philosophy.id,
    },

    // Literary Fiction (3 books)
    {
      title: 'One Hundred Years of Solitude',
      author: 'Gabriel García Márquez',
      isbn: '978-0060883287',
      publishedYear: 1967,
      totalCopies: 4,
      availableCopies: 3,
      genreId: litFiction.id,
    },
    {
      title: 'The Remains of the Day',
      author: 'Kazuo Ishiguro',
      isbn: '978-0679731726',
      publishedYear: 1989,
      totalCopies: 3,
      availableCopies: 3,
      genreId: litFiction.id,
    },
    {
      title: 'Crime and Punishment',
      author: 'Fyodor Dostoevsky',
      isbn: '978-0140449136',
      publishedYear: 1866,
      totalCopies: 4,
      availableCopies: 2,
      genreId: litFiction.id,
    },

    // Mystery & Thriller (3 books)
    {
      title: 'The Hound of the Baskervilles',
      author: 'Arthur Conan Doyle',
      isbn: '978-0141439242',
      publishedYear: 1902,
      totalCopies: 4,
      availableCopies: 4,
      genreId: mystery.id,
    },
    {
      title: 'And Then There Were None',
      author: 'Agatha Christie',
      isbn: '978-0062073488',
      publishedYear: 1939,
      totalCopies: 5,
      availableCopies: 3,
      genreId: mystery.id,
    },
    {
      title: 'The Girl with the Dragon Tattoo',
      author: 'Stieg Larsson',
      isbn: '978-0307949486',
      publishedYear: 2005,
      totalCopies: 3,
      availableCopies: 2,
      genreId: mystery.id,
    },

    // Science Fiction & Fantasy (3 books)
    {
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '978-0441172719',
      publishedYear: 1965,
      totalCopies: 6,
      availableCopies: 5,
      genreId: sciFi.id,
    },
    {
      title: 'Neuromancer',
      author: 'William Gibson',
      isbn: '978-0441569595',
      publishedYear: 1984,
      totalCopies: 4,
      availableCopies: 4,
      genreId: sciFi.id,
    },
    {
      title: 'Snow Crash',
      author: 'Neal Stephenson',
      isbn: '978-0553380958',
      publishedYear: 1992,
      totalCopies: 3,
      availableCopies: 3,
      genreId: sciFi.id,
    },
  ];

  const books = await Promise.all(
    booksData.map((book) =>
      prisma.book.create({
        data: book,
      }),
    ),
  );

  console.log(`Seeded ${books.length} Books across 5 Genres.`);

  // 4. Seed Reviews
  await prisma.review.createMany({
    data: [
      {
        bookId: books[0].id,
        userId: patron2.id,
        rating: 5,
        comment: 'The definitive masterclass on distributed systems and storage architectures!',
      },
      {
        bookId: books[4].id,
        userId: patron1.id,
        rating: 5,
        comment: 'Personal reflections on stoicism and steadfast reason.',
      },
      {
        bookId: books[13].id,
        userId: patron2.id,
        rating: 5,
        comment: 'Immense ecological world-building and political intrigue.',
      },
      {
        bookId: books[7].id,
        userId: patron1.id,
        rating: 4,
        comment: 'Spellbinding magical realism and generational tapestry.',
      },
    ],
  });

  console.log('Seeded initial reviews.');

  // 5. Seed Study Spaces
  const spacesData = [
    {
      name: 'Quiet Reading Room A',
      capacity: 12,
      location: '2nd Floor, North Wing',
      description: 'Silent individual study desks with natural daylight and power outlets.',
    },
    {
      name: 'Collaborative Study Pod 1',
      capacity: 4,
      location: '1st Floor, Commons',
      description: 'Glass-walled group room with whiteboard and display screen.',
    },
    {
      name: 'Collaborative Study Pod 2',
      capacity: 6,
      location: '1st Floor, Commons',
      description: 'Medium team room suited for project reviews and study groups.',
    },
    {
      name: 'Multimedia & Archive Lab',
      capacity: 8,
      location: 'Lower Level, Suite B',
      description: 'Workstations for digital media, microfilm, and archive research.',
    },
    {
      name: 'Faculty Seminar Room',
      capacity: 16,
      location: '3rd Floor, East Wing',
      description: 'Conference table and projection setup for workshops and seminars.',
    },
  ];

  const spaces = await Promise.all(
    spacesData.map((space) =>
      prisma.space.upsert({
        where: { name: space.name },
        update: space,
        create: space,
      }),
    ),
  );

  console.log(`Seeded ${spaces.length} Study Spaces.`);

  // 6. Seed Sample Borrow Requests
  const now = new Date();
  const inFourteenDays = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

  await prisma.borrowRequest.createMany({
    data: [
      {
        userId: patron1.id,
        bookId: books[4].id,
        status: 'APPROVED',
        dueDate: threeDaysAgo,
        notes: 'Stoic philosophy seminar reference',
      },
      {
        userId: patron2.id,
        bookId: books[0].id,
        status: 'PENDING',
        dueDate: inFourteenDays,
        notes: 'Requested from reading list',
      },
    ],
  });

  // 7. Seed Sample Space Booking
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const bookingDate = new Date(Date.UTC(tomorrow.getUTCFullYear(), tomorrow.getUTCMonth(), tomorrow.getUTCDate()));
  const startTime = new Date(Date.UTC(tomorrow.getUTCFullYear(), tomorrow.getUTCMonth(), tomorrow.getUTCDate(), 10, 0, 0));
  const endTime = new Date(Date.UTC(tomorrow.getUTCFullYear(), tomorrow.getUTCMonth(), tomorrow.getUTCDate(), 12, 0, 0));

  await prisma.booking.create({
    data: {
      userId: patron2.id,
      spaceId: spaces[1].id,
      date: bookingDate,
      startTime,
      endTime,
      status: 'CONFIRMED',
      notes: 'Algorithm design review session',
    },
  });

  console.log('Seeded initial borrow requests and space booking.');
  console.log('Database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
