import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

const colors = {
    'inverse-on-surface': '#9b9d9e',
    tertiary: '#276d64',
    outline: 'rgb(var(--ui-outline, 115 108 93) / <alpha-value>)',
    'outline-variant': 'rgb(var(--ui-outline-variant, 135 126 107) / <alpha-value>)',
    'primary-fixed-dim': '#b7dae6',
    'error-dim': '#4e0309',
    'on-secondary-fixed': '#3e4041',
    'primary-container': 'rgb(var(--ui-primary-container, 245 231 218) / <alpha-value>)',
    error: 'rgb(var(--ui-error, 155 42 32) / <alpha-value>)',
    'error-container': 'rgb(var(--ui-error-container, 254 137 131) / <alpha-value>)',
    'on-primary': 'rgb(var(--ui-on-primary, 255 250 242) / <alpha-value>)',
    'on-tertiary-fixed-variant': '#485e71',
    'on-secondary-fixed-variant': '#5a5c5d',
    'on-secondary-container': '#505253',
    'secondary-fixed': '#e2e2e3',
    'secondary-fixed-dim': '#d4d4d5',
    'inverse-primary': '#c2e6f2',
    surface: 'rgb(var(--ui-surface, 251 247 239) / <alpha-value>)',
    'on-tertiary-container': 'rgb(var(--ui-on-tertiary-container, 62 84 102) / <alpha-value>)',
    'on-tertiary-fixed': '#2b4253',
    'surface-dim': '#d1dce0',
    'secondary-dim': '#515354',
    'surface-container-highest': 'rgb(var(--ui-surface-container-highest, 237 230 216) / <alpha-value>)',
    'tertiary-fixed': '#d0e7dc',
    'primary-dim': 'rgb(var(--ui-primary-dim, 129 38 14) / <alpha-value>)',
    background: 'rgb(var(--ui-background, 251 247 239) / <alpha-value>)',
    'on-secondary': '#f9f9fa',
    'on-primary-container': 'rgb(var(--ui-on-primary-container, 129 38 14) / <alpha-value>)',
    secondary: 'rgb(var(--ui-secondary, 87 89 78) / <alpha-value>)',
    'primary-fixed': '#f5e7da',
    'surface-tint': '#a53519',
    'on-background': 'rgb(var(--ui-on-background, 32 37 31) / <alpha-value>)',
    'surface-variant': '#ede6d8',
    'on-primary-fixed-variant': '#3f606b',
    'tertiary-container': 'rgb(var(--ui-tertiary-container, 208 231 220) / <alpha-value>)',
    'on-error': 'rgb(var(--ui-on-error, 255 247 246) / <alpha-value>)',
    'tertiary-dim': '#3f5668',
    'on-error-container': 'rgb(var(--ui-on-error-container, 117 33 33) / <alpha-value>)',
    'inverse-surface': '#0c0f10',
    'on-tertiary': '#f6f9ff',
    'on-surface-variant': 'rgb(var(--ui-on-surface-variant, 87 89 78) / <alpha-value>)',
    'surface-container-high': 'rgb(var(--ui-surface-container-high, 238 233 221) / <alpha-value>)',
    'surface-container-lowest': 'rgb(var(--ui-surface-container-lowest, 255 253 248) / <alpha-value>)',
    'on-primary-fixed': '#21444e',
    'tertiary-fixed-dim': '#c0d7ed',
    primary: 'rgb(var(--ui-primary, 165 53 25) / <alpha-value>)',
    'surface-container': 'rgb(var(--ui-surface-container, 238 233 221) / <alpha-value>)',
    'secondary-container': '#e2e2e3',
    'on-surface': 'rgb(var(--ui-on-surface, 32 37 31) / <alpha-value>)',
    'surface-container-low': 'rgb(var(--ui-surface-container-low, 245 239 227) / <alpha-value>)',
    'surface-bright': '#fbf7ef',
};

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
    ],

    theme: {
        extend: {
            colors,
            fontFamily: {
                sans: ['var(--font, Manrope)', ...defaultTheme.fontFamily.sans],
                headline: ['var(--title, Fraunces)', ...defaultTheme.fontFamily.serif],
                body: ['var(--font, Manrope)', ...defaultTheme.fontFamily.sans],
                label: ['var(--font, Manrope)', ...defaultTheme.fontFamily.sans],
                mono: ['var(--meta, monospace)', ...defaultTheme.fontFamily.mono],
            },
            borderRadius: {
                DEFAULT: '6px',
                lg: '10px',
                xl: '14px',
                full: '9999px',
            },
            transitionDuration: {
                blueprint: '150ms',
            },
        },
    },

    plugins: [forms],
};
