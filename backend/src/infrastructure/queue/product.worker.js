import { Worker } from "bullmq";
import { queueConnection } from "./connection.js";
import { query } from "../../config/db.js";

const processProductCreated = async (job) => {
    const { productId } = job.data;

    const [product] = await query(
        `SELECT product_id FROM product WHERE product_id = $1`,
        [productId]
    );

    if (!product) {
        throw new Error(`Product ${productId} was not found`);
    }

    return {
        productId: product.product_id,
    };
};

export const startProductWorker = () => {
    const worker = new Worker("product-background", processProductCreated, {
        connection: queueConnection,
        concurrency: 5,
    });

    worker.on("failed", (job, error) => {
        console.error(`Product job ${job?.id ?? "unknown"} failed:`, error);
    });

    return worker;
};