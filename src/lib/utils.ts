import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Shuffles an array in place using the Fisher-Yates (aka Knuth) Shuffle algorithm.
 * This is an efficient and unbiased way to create a random permutation.
 * @param array The array to be shuffled.
 * @returns The shuffled array.
 */
export const shuffleArray = <T,>(array: T[]): T[] => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        // Pick a random index from 0 to i
        const j = Math.floor(Math.random() * (i + 1));
        // Swap elements newArray[i] and newArray[j]
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
};
