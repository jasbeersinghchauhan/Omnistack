import passport from "passport";
import { AppError } from "../../utils/appError.js";

const authenticate = (req, res, next) => {
    passport.authenticate("jwt", { session: false }, (err, user, info) => {
        if (err) {
            return next(err);
        }

        if (!user) {
            return next(new AppError("Unauthorized", 401));
        }

        req.user = user;
        next();
    })(req, res, next);
};

export default authenticate;
