import valkey from "./valkey.js";

export const getCache = async (key) => {
    try {
        const data = await valkey.get(key);

        if (!data) {
            return null;
        }

        return JSON.parse(data);
    } catch (error) {
        console.error("Redis GET error:", error);
        return null;
    }
};

export const setCache = async (key, data, ttl = 300) => {
    try {
        await valkey.set(key, JSON.stringify(data), "EX", ttl);
    } catch (error) {
        console.error("Redis SET error:", error);
    }
};

export const deleteCache = async (key) => {
    try {
        await valkey.del(key);
    } catch (error) {
        console.error("Redis DELETE error:", error);
    }
};
