import passport from "passport";
import { Strategy as JwtStrategy, ExtractJwt } from "passport-jwt";
import { query } from "./db.js";

const options = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: process.env.JWT_SECRET,
};

passport.use(
    new JwtStrategy(options, async (payload, done) => {
        try {
            const rows = await query(
                `SELECT user_id, first_name, last_name, email,  role, is_active, is_email_verified
                 FROM users
                 WHERE user_id = $1`,
                [payload.userId],
            );

            const user = rows[0];
            if (!user || !user.is_active) {
                return done(null, false);
            }

            return done(null, user);
        } catch (error) {
            return done(error, false);
        }
    }),
);

export default passport;
