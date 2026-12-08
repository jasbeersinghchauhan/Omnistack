import { AppError } from "../../utils/appError.js";

const individualValidators = {
    firstName: /^[a-zA-Z]{2,30}$/,
    lastName: /^(?=.{1,30}$)[a-zA-Z]+(?:[ '-][a-zA-Z]+)*$/,
    email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    phoneNumber: /^(?:\+91[-\s]?|0)?[6-9]\d{9}$/,
    password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,32}$/,
};

const VALIDATION_ERROR = 400;

const validateField = (value, validator, errorMessage, normalize = (v) => v.trim()) => {
    if (typeof value !== "string") {
        throw new AppError(errorMessage, VALIDATION_ERROR);
    }

    const normalizedValue = normalize(value);

    if (!validator.test(normalizedValue)) {
        throw new AppError(errorMessage, VALIDATION_ERROR);
    }

    return normalizedValue;
};

const validateFirstName = (firstName = null) => {
    return validateField(
        firstName,
        individualValidators.firstName,
        "First name must contain 2-30 alphabetic characters.",
    );
};

const validateLastName = (lastName = null) => {
    return validateField(
        lastName,
        individualValidators.lastName,
        "Last name contains invalid characters or has an invalid format.",
    );
};

const validateEmail = (email = null) => {
    const normalizedEmail = validateField(
        email,
        individualValidators.email,
        "Please provide a valid email address.",
        (value) => value.trim().toLowerCase(),
    );

    const username = normalizedEmail.split("@")[0];
    if (username.includes("..")) {
        throw new AppError("Email address cannot contain consecutive dots.", VALIDATION_ERROR);
    }

    return normalizedEmail;
};

const validatePhoneNumber = (phoneNumber = null) => {
    if (phoneNumber === null || phoneNumber === undefined || phoneNumber === "") {
        return null;
    }

    const normalized = validateField(
        phoneNumber,
        individualValidators.phoneNumber,
        "Please provide a valid Indian mobile number.",
    );

    // Normalize to 10-digit +91 format so it fits VARCHAR(16) consistently
    const digitsOnly = normalized.replace(/\D/g, "").slice(-10);
    return `+91${digitsOnly}`;
};

const validatePassword = (password = null) => {
    return validateField(
        password,
        individualValidators.password,
        "Password must contain 8-32 characters, including uppercase, lowercase, a number and a special character.",
        (value) => value,
    );
};

const validateSignUpFields = (userDetails = null) => {
    if (userDetails === null || typeof userDetails !== "object" || Array.isArray(userDetails)) {
        throw new AppError("Invalid signup payload.", VALIDATION_ERROR);
    }

    const firstName = validateFirstName(userDetails.firstName);
    const lastName = validateLastName(userDetails.lastName);
    const email = validateEmail(userDetails.email);
    const phoneNumber = validatePhoneNumber(userDetails.phoneNumber);
    const password = validatePassword(userDetails.password);

    return { firstName, lastName, email, phoneNumber, password };
};

const validateSignInFields = (userLoginCredentials = null) => {
    if (
        userLoginCredentials === null ||
        typeof userLoginCredentials !== "object" ||
        Array.isArray(userLoginCredentials)
    ) {
        throw new AppError("Invalid signin payload.", VALIDATION_ERROR);
    }

    const email = validateEmail(userLoginCredentials.email);

    if (
        typeof userLoginCredentials.password !== "string" ||
        userLoginCredentials.password.length === 0
    ) {
        throw new AppError("Password is required.", VALIDATION_ERROR);
    }

    return { email, password: userLoginCredentials.password };
};

const validateForgotPasswordFields = (email = null) => {
    return validateEmail(email);
};

const validateResetPasswordFields = (token = null, newPassword = null) => {
    if (typeof token !== "string" || token.trim().length === 0) {
        throw new AppError("Reset token is required.", VALIDATION_ERROR);
    }

    const validatedPassword = validatePassword(newPassword);
    return { token: token.trim(), newPassword: validatedPassword };
};

export {
    validateSignUpFields,
    validateSignInFields,
    validateForgotPasswordFields,
    validateResetPasswordFields,
};
