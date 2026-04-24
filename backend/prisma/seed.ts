import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/password';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Starting database seed...');

    // Create categories
    const categories = await Promise.all([
        prisma.category.upsert({
            where: { slug: 'electronics' },
            update: {},
            create: {
                name: 'Electronics',
                slug: 'electronics',
                description: 'Cameras, drones, audio equipment, and more',
                icon: '📱',
            },
        }),
        prisma.category.upsert({
            where: { slug: 'outdoor-gear' },
            update: {},
            create: {
                name: 'Outdoor Gear',
                slug: 'outdoor-gear',
                description: 'Camping, hiking, and outdoor equipment',
                icon: '⛺',
            },
        }),
        prisma.category.upsert({
            where: { slug: 'sports-equipment' },
            update: {},
            create: {
                name: 'Sports Equipment',
                slug: 'sports-equipment',
                description: 'Bikes, surfboards, skis, and more',
                icon: '🚴',
            },
        }),
        prisma.category.upsert({
            where: { slug: 'tools' },
            update: {},
            create: {
                name: 'Tools',
                slug: 'tools',
                description: 'Power tools, hand tools, and equipment',
                icon: '🔧',
            },
        }),
        prisma.category.upsert({
            where: { slug: 'party-events' },
            update: {},
            create: {
                name: 'Party & Events',
                slug: 'party-events',
                description: 'Tables, chairs, decorations, and party supplies',
                icon: '🎉',
            },
        }),
        prisma.category.upsert({
            where: { slug: 'vehicles' },
            update: {},
            create: {
                name: 'Vehicles',
                slug: 'vehicles',
                description: 'Cars, motorcycles, boats, and trailers',
                icon: '🚗',
            },
        }),
        prisma.category.upsert({
            where: { slug: 'music-instruments' },
            update: {},
            create: {
                name: 'Music Instruments',
                slug: 'music-instruments',
                description: 'Guitars, keyboards, drums, and more',
                icon: '🎸',
            },
        }),
        prisma.category.upsert({
            where: { slug: 'clothing-costumes' },
            update: {},
            create: {
                name: 'Clothing & Costumes',
                slug: 'clothing-costumes',
                description: 'Designer clothes, costumes, and accessories',
                icon: '👗',
            },
        }),
    ]);

    console.log(`✅ Created ${categories.length} categories`);

    // Create test users
    const passwordHash = await hashPassword('password123');

    const users = await Promise.all([
        prisma.user.upsert({
            where: { email: 'alice@example.com' },
            update: {},
            create: {
                email: 'alice@example.com',
                passwordHash,
                firstName: 'Alice',
                lastName: 'Johnson',
                phone: '+1234567890',
                bio: 'Outdoor enthusiast with lots of gear to share!',
                city: 'San Francisco',
                state: 'CA',
                averageRating: 4.8,
                totalRatings: 12,
            },
        }),
        prisma.user.upsert({
            where: { email: 'bob@example.com' },
            update: {},
            create: {
                email: 'bob@example.com',
                passwordHash,
                firstName: 'Bob',
                lastName: 'Smith',
                phone: '+1234567891',
                bio: 'Professional photographer with camera equipment for rent',
                city: 'Los Angeles',
                state: 'CA',
                averageRating: 4.9,
                totalRatings: 25,
            },
        }),
        prisma.user.upsert({
            where: { email: 'carol@example.com' },
            update: {},
            create: {
                email: 'carol@example.com',
                passwordHash,
                firstName: 'Carol',
                lastName: 'Williams',
                phone: '+1234567892',
                bio: 'DIY enthusiast with all the tools you need',
                city: 'Seattle',
                state: 'WA',
                averageRating: 4.7,
                totalRatings: 8,
            },
        }),
    ]);

    console.log(`✅ Created ${users.length} test users`);

    // Create sample listings
    const electronicsCategory = categories.find((c) => c.slug === 'electronics')!;
    const outdoorCategory = categories.find((c) => c.slug === 'outdoor-gear')!;
    const toolsCategory = categories.find((c) => c.slug === 'tools')!;

    const listings = await Promise.all([
        prisma.listing.create({
            data: {
                title: 'Sony A7 IV Mirrorless Camera',
                description: 'Professional-grade mirrorless camera with 33MP full-frame sensor. Comes with 28-70mm kit lens, extra battery, and carrying case. Perfect for photography or video production.',
                categoryId: electronicsCategory.id,
                ownerId: users[1].id,
                pricePerDay: 75,
                pricePerWeek: 400,
                securityDeposit: 500,
                condition: 'EXCELLENT',
                brand: 'Sony',
                modelNumber: 'A7 IV',
                city: 'Los Angeles',
                state: 'CA',
                latitude: 34.0522,
                longitude: -118.2437,
                status: 'ACTIVE',
                images: {
                    create: [
                        { url: 'https://example.com/camera1.jpg', order: 0, isPrimary: true },
                        { url: 'https://example.com/camera2.jpg', order: 1 },
                    ],
                },
            },
        }),
        prisma.listing.create({
            data: {
                title: '4-Person Camping Tent',
                description: 'Spacious 4-person tent, easy to set up. Waterproof with rainfly. Great for weekend camping trips. Includes stakes and carrying bag.',
                categoryId: outdoorCategory.id,
                ownerId: users[0].id,
                pricePerDay: 25,
                pricePerWeek: 120,
                securityDeposit: 50,
                condition: 'GOOD',
                brand: 'REI',
                city: 'San Francisco',
                state: 'CA',
                latitude: 37.7749,
                longitude: -122.4194,
                status: 'ACTIVE',
                images: {
                    create: [
                        { url: 'https://example.com/tent1.jpg', order: 0, isPrimary: true },
                    ],
                },
            },
        }),
        prisma.listing.create({
            data: {
                title: 'DeWalt Power Drill Set',
                description: 'Complete 20V MAX cordless drill set with impact driver, 2 batteries, charger, and 50-piece accessory kit. Perfect for home projects.',
                categoryId: toolsCategory.id,
                ownerId: users[2].id,
                pricePerDay: 20,
                pricePerWeek: 80,
                securityDeposit: 100,
                condition: 'LIKE_NEW',
                brand: 'DeWalt',
                modelNumber: 'DCK240C2',
                city: 'Seattle',
                state: 'WA',
                latitude: 47.6062,
                longitude: -122.3321,
                status: 'ACTIVE',
                images: {
                    create: [
                        { url: 'https://example.com/drill1.jpg', order: 0, isPrimary: true },
                    ],
                },
            },
        }),
    ]);

    console.log(`✅ Created ${listings.length} sample listings`);

    console.log('🎉 Database seed completed!');
}

main()
    .catch((e) => {
        console.error('❌ Seed failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
