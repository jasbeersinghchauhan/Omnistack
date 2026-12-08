import { AppError } from "../../utils/appError.js";
import { hasPermission } from "../authorization/permissions.js";

const authorize = (...requiredpermissions) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError("Authentication required", 401));
        }

        const isAuthorized = requiredpermissions.some((permission) => {
            return hasPermission(req.user.role, permission);
        });

        if (!isAuthorized) {
            return next(new AppError("You are not authorized to perform this action", 403));
        }
        next();
    };
};

export default authorize;
