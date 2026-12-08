import js from "@eslint/js";
import globals from "globals";

export default [
    {
        ignores: ["node_modules/", "coverage/", "dist/", "build/"],
    },

    js.configs.recommended,

    {
        files: ["**/*.js", "**/*.test.js"],
        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            globals: {
                ...globals.node,
                ...globals.jest
            },
        },

        rules: {
            "no-unused-vars": [
                "warn",
                {
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                },
            ],
            "no-console": "off",
        },
    },
];
