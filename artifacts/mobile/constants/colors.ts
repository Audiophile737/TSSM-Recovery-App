/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    // Legacy aliases (kept for backward compatibility)
    text: '#193F55',
    tint: '#2E8B8B',

    // Core surfaces
    background: '#F5F1EA',
    foreground: '#193F55',

    // Cards / elevated surfaces
    card: '#FFFFFF',
    cardForeground: '#193F55',
    companion: '#DCEFEC',

    // Primary action color (buttons, links, active states)
    primary: '#1F4E6B',
    primaryForeground: '#ffffff',
    teal: '#2E8B8B',
    gentleGreen: '#6F9B7E',

    // Secondary / less-emphasis interactive surfaces
    secondary: '#E8E3DA',
    secondaryForeground: '#193F55',

    // Muted / subdued elements (dividers, timestamps, placeholders)
    muted: '#EAE6DF',
    mutedForeground: '#4E6571',

    // Accent highlights (badges, selected items, focus rings)
    accent: '#DCEFEC',
    accentForeground: '#193F55',

    // Destructive actions (delete, error states)
    destructive: '#ef4444',
    destructiveForeground: '#ffffff',

    // Borders and input outlines
    border: '#D8D8D0',
    input: '#D8D8D0',
  },

  dark: {
    text: '#F3F5F1',
    tint: '#77C3BC',
    background: '#142D3A',
    foreground: '#F3F5F1',
    card: '#1E3A48',
    cardForeground: '#F3F5F1',
    companion: '#234C50',
    primary: '#78B8C0',
    primaryForeground: '#102A36',
    teal: '#77C3BC',
    gentleGreen: '#9AC39D',
    secondary: '#294554',
    secondaryForeground: '#F3F5F1',
    muted: '#294554',
    mutedForeground: '#C0CFD0',
    accent: '#234C50',
    accentForeground: '#F3F5F1',
    destructive: '#F07979',
    destructiveForeground: '#172D37',
    border: '#3B5963',
    input: '#3B5963',
  },

  // Border radius (in px). Sync from the sibling web artifact's --radius
  // CSS variable. This value applies to cards, buttons, inputs, and modals.
  radius: 22,
};

export default colors;
