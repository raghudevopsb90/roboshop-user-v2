const { MongoClient } = require('mongodb');

const url = process.env.MONGO_URL;
if (!url) {
    console.error('MONGO_URL is required');
    process.exit(1);
}

async function main() {
    const client = new MongoClient(url);
    await client.connect();
    const users = client.db().collection('users');

    await users.createIndex({ username: 1 }, { unique: true });
    await users.createIndex({ email: 1 }, { unique: true });
    await users.updateOne(
        { username: 'admin' },
        {
            $setOnInsert: {
                username: 'admin',
                email: 'admin@roboshop.com',
                password: '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
                firstName: 'Admin',
                lastName: 'User',
                phone: '555-0100',
                createdAt: new Date()
            }
        },
        { upsert: true }
    );

    await client.close();
    console.log('Users seed data loaded successfully');
}

main().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
