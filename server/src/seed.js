import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import Incident from './models/Incident.js';
import Runbook from './models/Runbook.js';
import User from './models/User.js';

dotenv.config();

const seedDatabase = async () => {
  try {
    await connectDB();

    await Incident.deleteMany({});
    await Runbook.deleteMany({});
    await User.deleteMany({});

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    const demoUser = await User.create({
      name: 'Alex Morgan',
      email: 'admin@incidenttracker.dev',
      password: hashedPassword,
      role: 'admin',
    });

    const runbooks = await Runbook.insertMany([
      {
        title: 'PostgreSQL Connection Pool Exhaustion',
        service: 'payments-db',
        category: 'Database',
        tags: ['postgres', 'connections', 'latency'],
        createdBy: demoUser._id,
        content: `## Symptoms
- Spike in \`500\` errors on checkout and billing endpoints.
- Logs report \`remaining connection slots are reserved for non-replication superuser connections\`.

## Immediate Mitigation
1. Check active connections:
   \`\`\`sql
   SELECT state, count(*) FROM pg_stat_activity GROUP BY state;
   \`\`\`
2. Terminate idle-in-transaction sessions older than 5 minutes.
3. Temporarily scale PgBouncer pool limit or restart the highest-churn worker pod.

## Verification
- Confirm active connections stay below **75%** of \`max_connections\`.
- Monitor p95 API latency for 10 minutes before resolving.`,
      },
      {
        title: 'Redis Cache Eviction Spike',
        service: 'session-store',
        category: 'Caching',
        tags: ['redis', 'memory', 'auth'],
        createdBy: demoUser._id,
        content: `## Symptoms
- Unexpected user logouts and elevated read load against primary database.
- Redis \`evicted_keys\` metric rising rapidly.

## Immediate Mitigation
1. Inspect memory usage and top key prefixes with \`redis-cli --bigkeys\`.
2. Verify TTL policies are applied to newly deployed cache namespaces.
3. Scale the Redis cluster shard size if working set genuinely grew.

## Verification
- \`evicted_keys\` drops to \`0/sec\`.
- Cache hit ratio recovers above **92%**.`,
      },
      {
        title: 'High Error Rate on Webhook Dispatcher',
        service: 'notifications-worker',
        category: 'Messaging',
        tags: ['webhooks', 'retries', 'queue'],
        createdBy: demoUser._id,
        content: `## Symptoms
- Dead-letter queue depth grows beyond 1,000 messages.
- Outbound webhook delivery latency exceeds SLA.

## Immediate Mitigation
1. Identify whether failures originate from a single downstream tenant or globally.
2. Enable circuit breaker for failing endpoint hosts to prevent retry storms.
3. Replay DLQ messages in controlled batches once downstream recovers.

## Verification
- Queue consumer lag returns below **50 messages**.
- Successful delivery rate returns above **99%**.`,
      },
    ]);

    const now = Date.now();
    const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);

    await Incident.insertMany([
      {
        title: 'Checkout API returning 504 timeouts',
        description:
          'Elevated 504 gateway timeouts affecting ~12% of checkout requests in us-east-1 after peak traffic surge.',
        service: 'payments-db',
        severity: 'critical',
        status: 'investigating',
        runbook: runbooks[0]._id,
        resolutionNotes: 'PgBouncer pool saturated at 100%. Investigating long-running reporting query.',
        createdBy: demoUser._id,
        createdAt: hoursAgo(2),
        updatedAt: hoursAgo(0.5),
      },
      {
        title: 'Intermittent session resets across web app',
        description:
          'Users report being logged out after idle periods under 10 minutes following cache config deploy.',
        service: 'session-store',
        severity: 'high',
        status: 'open',
        runbook: runbooks[1]._id,
        resolutionNotes: '',
        createdBy: demoUser._id,
        createdAt: hoursAgo(5),
        updatedAt: hoursAgo(4),
      },
      {
        title: 'Webhook delivery retries backing up queue',
        description:
          'One enterprise customer endpoint started timing out, causing retry workers to lag across shared queues.',
        service: 'notifications-worker',
        severity: 'medium',
        status: 'mitigated',
        runbook: runbooks[2]._id,
        resolutionNotes: 'Circuit breaker enabled for affected tenant webhook URL. Backlog draining.',
        createdBy: demoUser._id,
        createdAt: hoursAgo(14),
        updatedAt: hoursAgo(6),
      },
      {
        title: 'Billing PDF export latency spike',
        description:
          'Monthly invoice PDF generation took >15s due to missing index on archived_invoices.account_id.',
        service: 'payments-db',
        severity: 'low',
        status: 'resolved',
        runbook: runbooks[0]._id,
        resolutionNotes: 'Added concurrent composite index on (account_id, billed_at). Latency returned to ~320ms.',
        resolvedAt: hoursAgo(22),
        createdBy: demoUser._id,
        createdAt: hoursAgo(24),
        updatedAt: hoursAgo(22),
      },
    ]);

    console.log('Seed complete!');
    console.log(`Demo login -> email: admin@incidenttracker.dev | password: password123`);
    console.log(`Seeded ${runbooks.length} runbooks and 4 incidents.`);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();
