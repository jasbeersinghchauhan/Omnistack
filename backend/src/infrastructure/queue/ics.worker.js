import { Worker } from "bullmq";
import { queueConnection } from "./connection.js";
import { ICS_QUEUE_NAME } from "./ics.queue.js";
import { recalculateAllInventoryScores } from "../../modules/ics/ics.service.js";
import valkey from "../valkey/valkey.js";

const invalidateDiscoveryCache = async () => {
    if (valkey.status !== "ready") return;
    const keys = await valkey.keys("discovery:*");
    if (keys.length > 0) {
        await valkey.del(...keys);
    }
};

const processIcsJob = async (_job) => {
    const summary = await recalculateAllInventoryScores();
    if (summary.updatedCount > 0) {
        await invalidateDiscoveryCache();
    }
    return summary;
};

export const startIcsWorker = () => {
    const worker = new Worker(ICS_QUEUE_NAME, processIcsJob, {
        connection: queueConnection,
        concurrency: 1,
    });

    worker.on("completed", (job, result) => {
        if (process.env.NODE_ENV !== "test") {
            console.log(
                `[ICS Worker] Job ${job.id} updated ${result?.updatedCount ?? 0} inventory scores`
            );
        }
    });

    worker.on("failed", (job, err) => {
        console.error(`[ICS Worker] Job ${job?.id ?? "unknown"} failed:`, err);
    });

    return worker;
};