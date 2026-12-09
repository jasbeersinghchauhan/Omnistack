import IORedis from "ioredis";

const rawUrl = process.env.VALKEY_URI || process.env.REDIS_URL;

if (!rawUrl) {
    throw new Error("VALKEY_URL or REDIS_URL is not defined");
}

export const queueConnection = new IORedis(rawUrl, {
    maxRetriesPerRequest: null,
});
