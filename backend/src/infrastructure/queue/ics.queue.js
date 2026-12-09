import { Queue } from "bullmq";
import { queueConnection } from "./connection.js";

export const ICS_QUEUE_NAME = "ics-decay";

export const icsQueue = new Queue(ICS_QUEUE_NAME, {
    connection: queueConnection,
});

export const schedulePeriodicIcsDecay = async (intervalMs = 15 * 60 * 1000) => {
    return icsQueue.add(
        "ics.recalculate_all",
        {},
        {
            jobId: "ics-periodic-decay",
            repeat: { every: intervalMs },
            removeOnComplete: 50,
            removeOnFail: 50,
        }
    );
};

export const enqueueImmediateIcsSync = async () => {
    return icsQueue.add(
        "ics.recalculate_all",
        { manual: true },
        {
            attempts: 2,
            removeOnComplete: 50,
            removeOnFail: 50,
        }
    );
};