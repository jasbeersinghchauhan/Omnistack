import Valkey from "iovalkey";

if (!process.env.VALKEY_STR) {
    throw new Error("VALKEY_STR is not defined");
}

const valkey = new Valkey(process.env.VALKEY_STR, {
    lazyConnect: true,
});

if (process.env.NODE_ENV !== "test") {
    valkey.on("connect", () => console.log("Valkey connecting..."));
    valkey.on("ready", () => console.log("Valkey connected."));
    valkey.on("reconnecting", () => console.log("Valkey reconnecting..."));
    valkey.on("end", () => console.log("Valkey connection closed."));
}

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
