// import { createClient } from "redis";
import Valkey from "iovalkey";

if (!process.env.VALKEY_URI) {
    throw new Error("VALKEY_URI is not defined");
}

// const redis = createClient({
//     url: process.env.REDIS_URL,
// });

const valkey = new Valkey(process.env.VALKEY_URL, {
    lazyConnect: true,
});

// redis.on("error", (error) => {
//     console.error("Redis Client Error:", error);
// });

// redis.on("connect", () => {
//     console.log("Redis connecting...");
// });

// redis.on("ready", () => {
//     console.log("Redis connected.");
// });

// redis.on("reconnecting", () => {
//     console.log("Redis reconnecting...");
// });

// redis.on("end", () => {
//     console.log("Redis connection closed.");
// });

valkey.on("error", (error) => {
    console.error("Valkey Client Error:", error);
});

valkey.on("connect", () => {
    console.log("Valkey connecting...");
});

valkey.on("ready", () => {
    console.log("Valkey connected.");
});

valkey.on("reconnecting", () => {
    console.log("Valkey reconnecting...");
});

valkey.on("end", () => {
    console.log("Valkey connection closed.");
});

// export const connectRedis = async () => {
//     if (!redis.isOpen) {
//         await redis.connect();
//     }
// };

// export const disconnectRedis = async () => {
//     if (redis.isOpen) {
//         await redis.quit();
//     }
// };

// export default redis;

export const connectValkey = async () => {
    if (valkey.status === "wait" || valkey.status === "end") {
        await valkey.connect();
    }
};

export const disconnectValkey = async () => {
    if (valkey.status !== "end") {
        await valkey.quit();
    }
};

export default valkey;