// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const prettier = require('eslint-config-prettier');
const classMemberGroups = require('./eslint/class-member-groups');

const controlStatements = ['if', 'for', 'while', 'do', 'switch', 'try'];

module.exports = defineConfig([
    {
        ignores: ['dist/', 'coverage/', '.angular/', 'playwright-report/', 'test-results/'],
    },
    {
        files: ['**/*.ts'],
        extends: [
            eslint.configs.recommended,
            tseslint.configs.strict,
            tseslint.configs.stylistic,
            angular.configs.tsRecommended,
            prettier,
        ],
        processor: angular.processInlineTemplates,
        plugins: {
            local: { rules: { 'class-member-groups': classMemberGroups } },
        },
        rules: {
            'padding-line-between-statements': [
                'error',
                { blankLine: 'always', prev: '*', next: controlStatements },
                { blankLine: 'always', prev: controlStatements, next: '*' },
                { blankLine: 'always', prev: '*', next: 'return' },
            ],
            'local/class-member-groups': 'error',
            '@angular-eslint/directive-selector': [
                'error',
                { type: 'attribute', prefix: 'app', style: 'camelCase' },
            ],
            '@angular-eslint/component-selector': [
                'error',
                { type: 'element', prefix: 'app', style: 'kebab-case' },
            ],
            '@angular-eslint/prefer-on-push-component-change-detection': 'error',
            '@angular-eslint/prefer-signals': 'error',
            '@angular-eslint/no-async-lifecycle-method': 'error',
            '@typescript-eslint/no-explicit-any': 'error',
            '@typescript-eslint/consistent-type-imports': [
                'error',
                { fixStyle: 'inline-type-imports' },
            ],
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
            '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
            eqeqeq: ['error', 'smart'],
            'no-console': ['error', { allow: ['error', 'warn'] }],
        },
    },
    {
        files: ['**/*.spec.ts', 'src/app/core/testing/**/*.ts', 'e2e/**/*.ts'],
        rules: {
            '@typescript-eslint/no-non-null-assertion': 'off',
        },
    },
    {
        files: ['**/*.html'],
        extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
        rules: {
            '@angular-eslint/template/prefer-control-flow': 'error',
            '@angular-eslint/template/prefer-self-closing-tags': 'error',
        },
    },
]);
