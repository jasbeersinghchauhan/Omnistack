import { pool } from "../config/db.js";

export const withAuditTransaction = async (actorUserId, work) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        if (actorUserId) {
            await client.query("SELECT set_config('app.user_id', $1, true)", [actorUserId]);
        }
        const result = await work(client);
        await client.query("COMMIT");
        return result;
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
};