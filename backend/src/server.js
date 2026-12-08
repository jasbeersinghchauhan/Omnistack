import app from "./app.js";
import { connectValkey, disconnectValkey } from "./infrastructure/valkey/valkey.js";
import { pool } from "./config/db.js";

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        await connectValkey();

        const server = app.listen(PORT, () => {
            console.log(`Server running on ${PORT}`);
        });

        const shutdown = async (signal) => {
            console.log(`${signal} received. Shutting down...`);

            server.close(async () => {
                await disconnectValkey();
                await pool.end();
                process.exit(0);
            });
        };

        process.on("SIGINT", () => shutdown("SIGINT"));
        process.on("SIGTERM", () => shutdown("SIGTERM"));
    } catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
};

startServer();
