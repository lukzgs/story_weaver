# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## Visual Identity Guide

This guide provides technical specifications for the visual identity of Story Weaver to ensure consistency across all development.

### Typography

The project employs a two-font system to establish a clear visual hierarchy. Both fonts are sourced from Google Fonts.

*   **Headline Font (`font-headline`):** `Merriweather`
    *   **Usage:** Reserved for primary titles, game prompts, and major headings to give a classic, literary feel.
    *   **Configuration:** See `src/lib/fonts.ts` for implementation. Applied via the `font-headline` class in `tailwind.config.ts`.

*   **Body Font (`font-body`):** `PT Sans`
    *   **Usage:** Used for all interface elements, including buttons, body text, labels, and the scoreboard, ensuring high readability.
    *   **Configuration:** See `src/lib/fonts.ts` for implementation. Applied as the default `font-body` in `tailwind.config.ts`.

### Color Palette

The application utilizes a CSS variable-based theme system defined in `src/app/globals.css`. All colors are defined in HSL format for easy manipulation.

#### Light Mode

The light theme is designed to be soft and inviting.

*   **`--background`:** `280 8% 90%` (Soft lavender-gray)
*   **`--foreground`:** `280 5% 20%` (Dark desaturated purple)
*   **`--primary`:** `267 34% 52%` (Muted purple)
*   **`--primary-foreground`:** `0 0% 100%` (White)
*   **`--secondary`:** `240 20% 92%` (Light gray)
*   **`--accent`:** `348 100% 91%` (Soft pink)
*   **`--border`:** `267 10% 80%` (Light purple-gray)
*   **`--card`:** `240 67% 97%` (Very light blue-gray)

#### Dark Mode

The dark theme provides a cozy, high-contrast experience.

*   **`--background`:** `267 10% 15%` (Deep, dark purple)
*   **`--foreground`:** `280 8% 90%` (Off-white with a hint of lavender)
*   **`--primary`:** `267 34% 52%` (Muted purple, consistent with light theme)
*   **`--primary-foreground`:** `0 0% 100%` (White)
*   **`--secondary`:** `267 10% 25%` (Dark gray)
*   **`--accent`:** `43 74% 60%` (Vibrant gold)
*   **`--border`:** `267 10% 30%` (Dark purple-gray)
*   **`--card`:** `267 10% 20%` (Dark purple-gray, slightly lighter than background)

### Components & Styling

*   **Borders & Radius:** All primary components (cards, buttons, inputs) feature a corner radius defined by the `--radius` variable, set to `0.5rem`. This creates a consistent, soft, and modern appearance.
*   **Avatars:** Player avatars are circular and display the player's initials. The background color is programmatically assigned from a predefined palette of 12 Tailwind colors (e.g., `bg-red-400`, `bg-blue-400`) defined in `src/lib/game-service.ts`. This ensures visual distinction between players.

## Component Specifications

This section provides a technical breakdown of key components for easy replication.

### Login Card (`src/components/auth/LoginCard.tsx`)

#### Container (`<Card>`)
*   **Max Width:** `32rem` (`512px`)
*   **Padding:** `2rem` (`32px`)
*   **Background:** `hsl(var(--card))` with 80% opacity
*   **Border:** `2px solid hsl(var(--border))`
*   **Effects:** `shadow-2xl`, `backdrop-blur-sm`

#### Main Title (`<h1>`)
*   **Font:** `var(--font-headline)` (Merriweather)
*   **Font Size:** `3rem` (`48px`), increases to `3.75rem` (`60px`) on screens `>768px`
*   **Font Weight:** `700` (bold)
*   **Color:** `hsl(var(--primary))`

#### Description (`<CardDescription>`)
*   **Font Size:** `1.125rem` (`18px`)
*   **Color:** `hsl(var(--muted-foreground))`
*   **Margin Top:** `0.5rem` (`8px`)

#### Content Area (`<CardContent>`)
*   **Vertical Spacing:** `1.5rem` (`24px`) between child elements.

#### Input Label (`<Label>`)
*   **Font:** `var(--font-headline)` (Merriweather)
*   **Font Size:** `1.25rem` (`20px`)

#### Input Field (`<Input>`)
*   **Height:** `2.5rem` (`40px`)
*   **Font:** `var(--font-body)` (PT Sans)
*   **Font Size:** `1.125rem` (`18px`)
*   **Margin Top:** `0.5rem` (`8px`)

#### Hint Text (`<p>`)
*   **Font Size:** `11px`
*   **Color:** `hsl(var(--destructive))` for errors, `hsl(var(--muted-foreground))` for hints.
*   **Margin Top:** `0.5rem` (`8px`)

#### Buttons (`<Button>`)
*   **Height:** `2.5rem` (`40px`)
*   **Font Size:** `1.125rem` (`18px`)
*   **Icon Size:** `1.5rem` x `1.5rem` (`24px` x `24px`)
*   **Icon Margin:** `0.5rem` (`8px`) to the right of the icon.
*   **Join Game Input:** The "Join Game" button's associated input field shares the same specs as the main input field.

#### Divider (`<hr>`)
*   **Color:** `hsl(var(--border))`
*   **"OR" Text:** The text between the dividers uses the `hsl(var(--muted-foreground))` color.
